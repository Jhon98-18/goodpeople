#!/usr/bin/env node
/**
 * 周罗盘设计令牌生成器（零依赖，Node ≥ 18）
 *
 *   node build.mjs
 *
 * 输入：tokens.source.json（唯一事实源）
 * 输出：dist/
 *   tokens.dtcg.json            W3C DTCG 格式（Figma Variables / Tokens Studio 可导入）
 *   tokens.resolved.json        解析后的扁平值（给代码 / 脚本用）
 *   tokens.css                  CSS 自定义属性（--wc-*）+ --md-* 迁移桥
 *   tokens.md                   令牌表（交付文档）
 *   tokens-preview.html         可视化自检页
 *   figma-plugin/manifest.json  Figma 插件清单
 *   figma-plugin/code.js        一键创建变量 / 文字样式 / 效果样式 / 渐变样式 + 令牌参考页
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIST = join(ROOT, 'dist');
const PLUGIN = join(DIST, 'figma-plugin');
const SRC = JSON.parse(readFileSync(join(ROOT, 'tokens.source.json'), 'utf8'));

const VERSION = '0.3.0';
const GENERATED = new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------------ *
 * 1. 展平
 * ------------------------------------------------------------------ */

/** @type {{path: string[], type: string, value: any, description?: string}[]} */
const flat = [];

function walk(node, path, inheritedType) {
  for (const [key, val] of Object.entries(node)) {
    if (key.startsWith('$') || key === '$description') continue;
    const nextPath = [...path, key];
    const type = val.$type || inheritedType;
    if (val && typeof val === 'object' && '$value' in val) {
      flat.push({ path: nextPath, type, value: val.$value, description: val.$description });
      // 继续收子节点（role.0 既有 $type 又可能有子项？当前结构不存在，保险处理）
    } else if (val && typeof val === 'object') {
      walk(val, nextPath, type);
    }
  }
}
walk(SRC, [], undefined);

const byPath = new Map(flat.map((t) => [t.path.join('.'), t]));

function aliasOf(t) {
  if (typeof t.value === 'string') {
    const m = t.value.match(/^\{(.+)\}$/);
    if (m) return m[1];
  }
  return null;
}

function resolveValue(t, depth = 0) {
  if (depth > 10) throw new Error(`循环引用: ${t.path.join('.')}`);
  const target = aliasOf(t);
  if (target) {
    const next = byPath.get(target);
    if (!next) throw new Error(`未找到别名目标 {${target}} ← ${t.path.join('.')}`);
    return resolveValue(next, depth + 1);
  }
  return t.value;
}

/* ------------------------------------------------------------------ *
 * 2. 颜色工具
 * ------------------------------------------------------------------ */

function hexToRgba(hex) {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const a = h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { r: +r.toFixed(4), g: +g.toFixed(4), b: +b.toFixed(4), a: +a.toFixed(4) };
}

function hexToRgb255(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length >= 8 ? +(parseInt(h.slice(6, 8), 16) / 255).toFixed(3) : 1,
  };
}

function pxNumber(value) {
  if (typeof value === 'number') return value;
  const n = parseFloat(String(value));
  return Number.isFinite(n) ? n : 0;
}

/* ------------------------------------------------------------------ *
 * 3. 组织成插件数据
 * ------------------------------------------------------------------ */

const colorTokens = flat.filter((t) => t.type === 'color');
const primitives = colorTokens.filter((t) => t.path[0] === 'color');
const semantic = colorTokens.filter((t) => t.path[0] === 'semantic');
const roles = colorTokens.filter((t) => t.path[0] === 'role');

const metricTokens = flat.filter(
  (t) => t.path[0] === 'metric' && (t.type === 'dimension' || t.type === 'number'),
);
const durationTokens = flat.filter((t) => t.path[0] === 'motion' && t.type === 'duration');

const typographyTokens = flat.filter((t) => t.type === 'typography');
const shadowTokens = flat.filter((t) => t.type === 'shadow');

const roleWash = [];
for (let i = 0; i < 5; i++) {
  const fill = byPath.get(`role.${i}.fill`);
  const name = byPath.get(`role.${i}.name`);
  const start = byPath.get(`role.${i}.wash-start`);
  const end = byPath.get(`role.${i}.wash-end`);
  roleWash.push({
    index: i,
    name: name ? resolveValue(name) : `Role ${i}`,
    fill: resolveValue(fill),
    from: resolveValue(start),
    to: resolveValue(end),
    angle: pxNumber(resolveValue(byPath.get('role.wash-angle'))),
  });
}

const pluginData = {
  meta: { name: '周罗盘 Weekly Compass', version: VERSION, generated: GENERATED },
  primitives: primitives.map((t) => ({
    name: t.path.slice(1).join('/'),
    hex: t.value,
    desc: t.description || '',
  })),
  semantic: semantic.map((t) => ({
    name: t.path.slice(1).join('/'),
    hex: resolveValue(t),
    alias: aliasOf(t),
    desc: t.description || '',
  })),
  roles: roles.map((t) => ({
    name: t.path.slice(1).join('/'),
    hex: resolveValue(t),
    desc: t.description || '',
  })),
  gradients: roleWash,
  metrics: metricTokens.map((t) => ({
    name: t.path.slice(1).join('/'),
    value: pxNumber(t.value),
    desc: t.description || '',
  })),
  motion: durationTokens.map((t) => ({
    name: t.path.slice(1).join('/'),
    value: pxNumber(t.value),
    desc: 'ms · ' + (t.description || ''),
  })),
  text: typographyTokens.map((t) => ({
    name: t.path.slice(1).join('/'),
    fontFamily: t.value.fontFamily,
    fontWeight: t.value.fontWeight,
    fontSize: pxNumber(t.value.fontSize),
    lineHeight: pxNumber(t.value.lineHeight),
    letterSpacing: pxNumber(t.value.letterSpacing),
    desc: t.description || '',
  })),
  shadows: shadowTokens.map((t) => ({
    name: t.path.slice(1).join('/'),
    ...t.value,
  })),
  fonts: {
    sans: resolveValue(byPath.get('font.family.sans')),
    num: resolveValue(byPath.get('font.family.num')),
  },
};

/* ------------------------------------------------------------------ *
 * 4. 写 DTCG / resolved
 * ------------------------------------------------------------------ */

mkdirSync(DIST, { recursive: true });
mkdirSync(PLUGIN, { recursive: true });

writeFileSync(join(DIST, 'tokens.dtcg.json'), JSON.stringify(SRC, null, 2) + '\n');

const resolvedObject = {};
for (const t of flat) {
  let cursor = resolvedObject;
  for (let i = 0; i < t.path.length - 1; i++) {
    cursor = cursor[t.path[i]] ||= {};
  }
  const key = t.path[t.path.length - 1];
  cursor[key] = { $type: t.type, $value: resolveValue(t), $alias: aliasOf(t) || undefined };
}
writeFileSync(
  join(DIST, 'tokens.resolved.json'),
  JSON.stringify({ meta: pluginData.meta, tokens: resolvedObject }, null, 2) + '\n',
);

/* ------------------------------------------------------------------ *
 * 5. CSS
 * ------------------------------------------------------------------ */

function cssName(t) {
  let path = [...t.path];
  if (path[0] === 'semantic') path = path.slice(1);
  else if (path[0] === 'metric') path = path.slice(1);
  else if (path[0] === 'motion') path = path.slice(1);
  else if (path[0] === 'font') path = path.slice(1);
  else if (path[0] === 'effect') path = path.slice(1);
  return '--wc-' + path.join('-').replace(/\./g, '-');
}

const cssLines = [];
cssLines.push('/* 周罗盘 Weekly Compass · design tokens — 由 tokens.source.json 生成，勿手改 */');
cssLines.push(`/* version ${VERSION} · generated ${GENERATED} */`);
cssLines.push(':root, page {');

cssLines.push('  /* ---- 原始色板 ---- */');
for (const t of primitives) {
  cssLines.push(`  ${cssName(t)}: ${resolveValue(t)};`);
}
cssLines.push('');
cssLines.push('  /* ---- 语义色 ---- */');
for (const t of semantic) {
  cssLines.push(`  ${cssName(t)}: ${resolveValue(t)};`);
}
cssLines.push('');
cssLines.push('  /* ---- 角色色板 ---- */');
for (const r of roleWash) {
  cssLines.push(`  --wc-role-${r.index}: ${r.fill};`);
  cssLines.push(`  --wc-role-${r.index}-wash-start: ${r.from};`);
  cssLines.push(`  --wc-role-${r.index}-wash-end: ${r.to};`);
  cssLines.push(
    `  --wc-role-${r.index}-wash: linear-gradient(${r.angle}deg, ${r.from} 0%, ${r.to} 100%);`,
  );
}
cssLines.push('');
cssLines.push('  /* ---- 间距 / 圆角 / 尺寸 / 描边 / 透明度 ---- */');
for (const t of metricTokens) {
  cssLines.push(`  ${cssName(t)}: ${resolveValue(t)};`);
}
cssLines.push('');
cssLines.push('  /* ---- 字体 ---- */');
cssLines.push(`  --wc-font-sans: "${pluginData.fonts.sans}", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;`);
cssLines.push(`  --wc-font-num: "${pluginData.fonts.num}", "HarmonyOS Sans SC", "Roboto", sans-serif;`);
cssLines.push('');
cssLines.push('  /* ---- 字阶（复合） ---- */');
for (const t of typographyTokens) {
  const n = t.path.slice(1).join('-');
  const v = t.value;
  cssLines.push(`  --wc-text-${n}-family: "${v.fontFamily}", var(--wc-font-sans);`);
  cssLines.push(`  --wc-text-${n}-size: ${v.fontSize};`);
  cssLines.push(`  --wc-text-${n}-weight: ${v.fontWeight};`);
  cssLines.push(`  --wc-text-${n}-line: ${v.lineHeight};`);
  cssLines.push(`  --wc-text-${n}-tracking: ${v.letterSpacing};`);
}
cssLines.push('');
cssLines.push('  /* ---- 动效 ---- */');
for (const t of flat.filter((x) => x.path[0] === 'motion')) {
  const v = resolveValue(t);
  cssLines.push(`  ${cssName(t)}: ${Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : v};`);
}
cssLines.push('');
cssLines.push('  /* ---- 阴影 ---- */');
for (const t of shadowTokens) {
  const v = t.value;
  cssLines.push(`  ${cssName(t)}: ${v.offsetX} ${v.offsetY} ${v.blur} ${v.spread} ${v.color};`);
}
cssLines.push('}');
cssLines.push('');
cssLines.push('/* ---- 迁移桥：App 组件仍使用 --md-* 名称，取值来自本文件令牌 ---- */');
cssLines.push(':root, page {');
const bridge = [
  ['--md-color-primary', '--wc-accent-primary'],
  ['--md-color-on-primary', '--wc-accent-primary-ink'],
  ['--md-color-primary-container', '--wc-accent-primary-soft'],
  ['--md-color-on-primary-container', '--wc-accent-primary-soft-ink'],
  ['--md-color-tertiary', '--wc-accent-success'],
  ['--md-color-tertiary-container', '--wc-accent-success-soft'],
  ['--md-color-surface', '--wc-bg-app'],
  ['--md-color-surface-container', '--wc-bg-elevated'],
  ['--md-color-surface-container-low', '--wc-bg-sunken'],
  ['--md-color-surface-container-high', '--wc-bg-high'],
  ['--md-color-on-surface', '--wc-text-primary'],
  ['--md-color-on-surface-variant', '--wc-text-secondary'],
  ['--md-color-muted', '--wc-text-decorative'],
  ['--md-color-outline-variant', '--wc-border-hairline'],
  ['--md-color-error', '--wc-accent-danger'],
  ['--md-color-error-container', '--wc-accent-danger-soft'],
  ['--md-role-0', '--wc-role-0'],
  ['--md-role-1', '--wc-role-1'],
  ['--md-role-2', '--wc-role-2'],
  ['--md-role-3', '--wc-role-3'],
  ['--md-role-4', '--wc-role-4'],
  ['--md-role-wash-0', '--wc-role-0-wash'],
  ['--md-role-wash-1', '--wc-role-1-wash'],
  ['--md-role-wash-2', '--wc-role-2-wash'],
  ['--md-role-wash-3', '--wc-role-3-wash'],
  ['--md-role-wash-4', '--wc-role-4-wash'],
  ['--md-color-day-selected', '--wc-color-olive-200'],
  ['--md-color-secondary', '--wc-accent-success'],
  ['--md-color-secondary-container', '--wc-color-olive-50'],
  ['--md-color-script', '--wc-accent-brand-text'],
  ['--md-color-outline', '--wc-border-dashed'],
  ['--md-color-drop-tint', '--wc-overlay-drop-tint'],
  ['--md-color-drop-tint-strong', '--wc-overlay-drop-tint-strong'],
  ['--md-color-drop-stroke', '--wc-accent-primary'],
  ['--bg-canvas', '--wc-bg-app'],
  ['--bg-surface', '--wc-bg-elevated'],
  ['--bg-sage', '--wc-color-olive-50'],
  ['--text-primary', '--wc-text-primary'],
  ['--text-secondary', '--wc-text-secondary'],
  ['--text-muted', '--wc-text-meta'],
  ['--border-hairline', '--wc-border-hairline'],
];
for (const [md, wc] of bridge) cssLines.push(`  ${md}: var(${wc});`);
cssLines.push('}');
cssLines.push('');

writeFileSync(join(DIST, 'tokens.css'), cssLines.join('\n'));
writeFileSync(join(ROOT, '../../../app/src/styles/tokens.css'), cssLines.join('\n'));

/* ------------------------------------------------------------------ *
 * 6. Markdown 手册
 * ------------------------------------------------------------------ */

const md = [];
md.push(`# 周罗盘设计令牌 · v${VERSION}`);
md.push('');
md.push(`> 由 \`tokens.source.json\` 生成于 ${GENERATED}，勿手改本文件。`);
md.push('');
md.push(`共 ${flat.length} 个令牌：颜色 ${colorTokens.length} · 度量 ${metricTokens.length} · 字阶 ${typographyTokens.length} · 动效 ${flat.filter((t) => t.path[0] === 'motion').length} · 阴影 ${shadowTokens.length}。`);
md.push('');

md.push('## 1 原始色板（Primitives）');
md.push('');
md.push('| 令牌 | 值 | 用途 |');
md.push('|---|---|---|');
for (const t of primitives) md.push(`| \`${t.path.join('.')}\` | \`${t.value}\` | ${t.description || ''} |`);
md.push('');

md.push('## 2 语义色（Semantic）');
md.push('');
md.push('| 令牌 | 别名 | 解析值 | 用途 |');
md.push('|---|---|---|---|');
for (const t of semantic) {
  md.push(
    `| \`${t.path.join('.')}\` | ${aliasOf(t) ? '`{' + aliasOf(t) + '}`' : '—'} | \`${resolveValue(t)}\` | ${t.description || ''} |`,
  );
}
md.push('');

md.push('## 3 角色色板（Roles）');
md.push('');
md.push('| 槽位 | 名 | 主色 | 洗底 | 可读文字色 |');
md.push('|---|---|---|---|---|');
for (const r of roleWash) {
  md.push(
    `| role-${r.index} | ${r.name} | \`${r.fill}\` | \`${r.from} → ${r.to}\` (${r.angle}deg) | \`${resolveValue(byPath.get(`role.${r.index}.ink`))}\` |`,
  );
}
md.push('');

for (const [title, group] of [
  ['4 间距（Space）', 'space'],
  ['5 圆角（Radius）', 'radius'],
  ['6 描边（Border）', 'border'],
  ['7 透明度（Opacity）', 'opacity'],
]) {
  md.push(`## ${title}`);
  md.push('');
  md.push('| 令牌 | 值 |');
  md.push('|---|---|');
  for (const t of metricTokens.filter((x) => x.path[1] === group)) {
    const label = t.path.slice(2).join('.');
    md.push(`| \`${label}\` | \`${resolveValue(t)}\` |`);
  }
  md.push('');
}

md.push('## 8 组件尺寸（Size）');
md.push('');
md.push('| 令牌 | 值 |');
md.push('|---|---|');
for (const t of metricTokens.filter((x) => x.path[1] === 'size')) {
  md.push(`| \`${t.path.slice(2).join('.')}\` | \`${resolveValue(t)}\` |`);
}
md.push('');

md.push('## 9 字阶（Typography）');
md.push('');
md.push('| 样式 | 字体 | 字号/行高 | 字重 | 字距 | 用途 |');
md.push('|---|---|---|---|---|---|');
for (const t of typographyTokens) {
  const v = t.value;
  md.push(
    `| \`Type/${t.path.join('/')}\` | ${v.fontFamily} | ${v.fontSize} / ${v.lineHeight} | ${v.fontWeight} | ${v.letterSpacing} | ${t.description || ''} |`,
  );
}
md.push('');

md.push('## 10 动效（Motion）');
md.push('');
md.push('| 令牌 | 值 |');
md.push('|---|---|');
for (const t of flat.filter((x) => x.path[0] === 'motion')) {
  const v = resolveValue(t);
  md.push(`| \`${t.path.join('.')}\` | ${Array.isArray(v) ? 'cubic-bezier(' + v.join(', ') + ')' : v} |`);
}
md.push('');

md.push('## 11 阴影（Effects）');
md.push('');
md.push('| 样式 | 值 |');
md.push('|---|---|');
for (const t of shadowTokens) {
  const v = t.value;
  md.push(`| \`${t.path.join('/')}\` | ${v.offsetX} ${v.offsetY} ${v.blur} ${v.spread} ${v.color} |`);
}
md.push('');

writeFileSync(join(DIST, 'tokens.md'), md.join('\n'));

/* ------------------------------------------------------------------ *
 * 7. Figma 插件
 * ------------------------------------------------------------------ */

const runtime = readFileSync(join(ROOT, 'figma-runtime.js'), 'utf8');
const code = runtime.replace('/*__TOKENS__*/ null', JSON.stringify(pluginData, null, 2));
if (code.includes('/*__TOKENS__*/')) throw new Error('插件模板未替换：检查 figma-runtime.js 的 DATA 占位符');
writeFileSync(join(PLUGIN, 'code.js'), code);

const manifest = {
  name: '周罗盘 Tokens · Weekly Compass',
  id: 'weekly-compass-design-tokens',
  api: '1.0.0',
  main: 'code.js',
  editorType: ['figma'],
  documentAccess: 'dynamic-page',
  capabilities: [],
  networkAccess: { allowedDomains: ['none'] },
};
writeFileSync(join(PLUGIN, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

/* ------------------------------------------------------------------ *
 * 8. 预览页
 * ------------------------------------------------------------------ */

const swatch = (hex, name, meta) => `
      <div class="sw">
        <div class="chip" style="background:${hex}"></div>
        <div class="sw-name">${name}</div>
        <div class="sw-meta">${hex}${meta ? ' · ' + meta : ''}</div>
      </div>`;

const typeRow = (t) => {
  const v = t.value;
  const name = String(t.path[1]);
  const sample = name === 'display-number' || name.startsWith('num') ? '08:30 · 13:24 · 3/4 天' : '按角色浇灌这一周';
  return `
      <div class="type-row">
        <div class="type-meta"><b>${t.path.join('/')}</b><span>${v.fontSize} / ${v.lineHeight} · ${v.fontWeight}</span></div>
        <div class="type-sample" style="font-family:'${v.fontFamily}',var(--wc-font-sans);font-size:${v.fontSize};font-weight:${v.fontWeight};line-height:${v.lineHeight};letter-spacing:${v.letterSpacing}">${sample}</div>
      </div>`;
};

const roleCard = (r) => `
      <div class="role-card" style="background:linear-gradient(${r.angle}deg, ${r.from} 0%, ${r.to} 100%)">
        <div class="role-head"><span class="dot" style="background:${r.fill}"></span><b>${r.name}</b><span class="badge">抽枝 3/4 天</span></div>
        <div class="bar"><i style="width:75%;background:${r.fill}"></i></div>
        <div class="role-goal">每周至少 3 天的锻炼时间</div>
      </div>`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>周罗盘 · 设计令牌预览 v${VERSION}</title>
<style>
${cssLines.join('\n')}
  * { box-sizing: border-box; }
  body { margin: 0; padding: 48px; background: var(--wc-bg-app); color: var(--wc-text-primary);
         font-family: var(--wc-font-sans); -webkit-font-smoothing: antialiased; }
  .wrap { max-width: 1120px; margin: 0 auto; }
  h1 { font-size: 30px; line-height: 36px; font-weight: 600; margin: 0 0 8px; }
  .sub { color: var(--wc-text-meta); font-size: 13px; line-height: 18px; margin-bottom: 40px; }
  h2 { font-size: 20px; line-height: 26px; font-weight: 600; margin: 48px 0 16px; }
  .hint { font-size: 13px; line-height: 18px; color: var(--wc-text-meta); margin: 0 0 16px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
  .sw { background: var(--wc-bg-elevated); border: 1px solid var(--wc-border-hairline); border-radius: 16px; padding: 12px; }
  .chip { height: 56px; border-radius: 10px; border: 1px solid rgba(44,42,38,.08); }
  .sw-name { font-size: 11px; line-height: 15px; margin-top: 8px; color: var(--wc-text-primary); word-break: break-all; }
  .sw-meta { font-size: 11px; line-height: 15px; color: var(--wc-text-meta); font-family: var(--wc-font-num); }
  .types { border: 1px solid var(--wc-border-hairline); border-radius: 24px; background: var(--wc-bg-elevated); overflow: hidden; }
  .type-row { display: flex; align-items: baseline; gap: 24px; padding: 16px 20px; border-bottom: 1px solid var(--wc-border-hairline); }
  .type-row:last-child { border-bottom: 0; }
  .type-meta { width: 200px; flex: none; font-size: 11px; color: var(--wc-text-meta); }
  .type-meta b { display: block; font-size: 13px; color: var(--wc-text-primary); font-weight: 500; }
  .type-sample { flex: 1; }
  .roles { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
  .role-card { border-radius: 24px; border: 1px solid var(--wc-border-hairline); padding: 20px; box-shadow: var(--wc-shadow-card); }
  .role-head { display: flex; align-items: center; gap: 8px; font-size: 20px; }
  .role-head b { font-size: 20px; font-weight: 600; }
  .dot { width: 10px; height: 10px; border-radius: 999px; }
  .badge { margin-left: auto; font-size: 11px; color: var(--wc-text-meta); }
  .bar { height: 6px; border-radius: 999px; background: rgba(255,255,255,.7); margin: 16px 0 12px; overflow: hidden; }
  .bar i { display: block; height: 100%; border-radius: 999px; }
  .role-goal { font-size: 14px; line-height: 20px; color: var(--wc-text-secondary); }
  .row { display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start; }
  .box { background: var(--wc-bg-elevated); border: 1px solid var(--wc-border-hairline); border-radius: 24px; padding: 24px; }
  .radius-demo { display: flex; gap: 12px; flex-wrap: wrap; }
  .radius-demo > div { width: 96px; height: 96px; background: var(--wc-bg-subtle); display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; font-size: 11px; color: var(--wc-text-meta); }
  .shadow-demo { display: flex; gap: 32px; flex-wrap: wrap; }
  .shadow-card { width: 200px; height: 120px; border-radius: 24px; background: var(--wc-bg-elevated); display: flex; align-items: center; justify-content: center; font-size: 13px; color: var(--wc-text-meta); }
  .ui-row { display: flex; align-items: center; gap: 12px; background: var(--wc-bg-elevated); border: 1px solid var(--wc-border-hairline); border-radius: 16px; padding: 0 16px; height: 56px; margin-bottom: 8px; }
  .rail { width: 3px; align-self: stretch; border-radius: 999px; }
  .cb { width: 22px; height: 22px; border-radius: 7px; border: 2px solid var(--wc-border-strong); }
  .cb.done { background: var(--wc-accent-primary); border-color: var(--wc-accent-primary); }
  .ui-title { font-size: 16px; line-height: 24px; flex: 1; }
  .pill { font-size: 11px; line-height: 20px; height: 20px; padding: 0 8px; border-radius: 999px; background: var(--wc-bg-high); color: var(--wc-text-meta); }
  .btn { height: 48px; border-radius: 999px; background: var(--wc-accent-primary); color: var(--wc-accent-primary-ink); border: 0; font-size: 15px; font-weight: 500; padding: 0 32px; font-family: inherit; }
  .btn-text { height: 48px; background: none; border: 0; color: var(--wc-accent-brand-text); font-size: 15px; font-weight: 500; font-family: inherit; }
  .toast { display: flex; align-items: center; justify-content: space-between; height: 48px; border-radius: 16px; background: var(--wc-inverse-surface); color: var(--wc-inverse-on-surface); padding: 0 16px; font-size: 14px; box-shadow: var(--wc-shadow-overlay); max-width: 342px; }
  .toast b { color: var(--wc-accent-primary); font-weight: 500; }
  .mono { font-family: var(--wc-font-num); font-variant-numeric: tabular-nums; }
  footer { margin-top: 64px; font-size: 11px; color: var(--wc-text-decorative); }
</style>
</head>
<body>
<div class="wrap">
  <h1>周罗盘 · 设计令牌 v${VERSION}</h1>
  <div class="sub">${flat.length} tokens · generated ${GENERATED} · 从 tokens.source.json 生成</div>

  <h2>角色卡（洗底 + 细描边 + 单层阴影）</h2>
  <p class="hint">角色色只出现在色点、色轨、进度条和洗底上，永远不写正文。</p>
  <div class="roles">${roleWash.map(roleCard).join('')}
  </div>

  <h2>语义色</h2>
  <div class="grid">${semantic.map((t) => swatch(resolveValue(t), t.path.slice(1).join('.'), '')).join('')}
  </div>

  <h2>原始色板</h2>
  <div class="grid">${primitives.map((t) => swatch(t.value, t.path.slice(1).join('.'), '')).join('')}
  </div>

  <h2>字阶</h2>
  <div class="types">${typographyTokens.map(typeRow).join('')}
  </div>

  <h2>圆角</h2>
  <div class="box"><div class="radius-demo">
    ${metricTokens
      .filter((t) => t.path[1] === 'radius')
      .map(
        (t) =>
          `<div style="border-radius:${resolveValue(t)}">${t.path.slice(2).join('.')} ${resolveValue(t)}</div>`,
      )
      .join('')}
  </div></div>

  <h2>阴影（仅三级）</h2>
  <div class="row">
    ${shadowTokens
      .map((t) => {
        const v = t.value;
        return `<div class="shadow-card" style="box-shadow:${v.offsetX} ${v.offsetY} ${v.blur} ${v.spread} ${v.color}">${t.path[1]}</div>`;
      })
      .join('')}
  </div>

  <h2>控件组合</h2>
  <div class="box" style="max-width:560px">
    <div class="ui-row"><span class="rail" style="background:${roleWash[0].fill}"></span><span class="cb"></span><span class="ui-title">晨跑 5km</span><span class="pill">周三</span></div>
    <div class="ui-row" style="opacity:${pluginData.metrics.find((m) => m.name === 'opacity/done')?.value ?? 0.55}"><span class="rail" style="background:${roleWash[2].fill}"></span><span class="cb done"></span><span class="ui-title" style="text-decoration:line-through">写周报</span><span class="pill">周五</span></div>
    <div style="display:flex;gap:12px;align-items:center;margin-top:24px">
      <button class="btn">开始这一周</button>
      <button class="btn-text">跳过</button>
    </div>
    <div style="margin-top:24px"><div class="toast"><span>已安排 · 周三</span><b>撤销</b></div></div>
    <div style="margin-top:16px" class="mono">08:30 · 13:24 · 20:30</div>
  </div>

  <footer>Weekly Compass design tokens · 修改 tokens.source.json 后运行 node build.mjs</footer>
</div>
</body>
</html>
`;
writeFileSync(join(DIST, 'tokens-preview.html'), html);

/* ------------------------------------------------------------------ *
 * 9. 小结
 * ------------------------------------------------------------------ */

console.log('周罗盘 tokens 生成完成');
console.log(`  颜色 ${colorTokens.length} · 度量 ${metricTokens.length} · 字阶 ${typographyTokens.length} · 动效 ${flat.filter((t) => t.path[0] === 'motion').length} · 阴影 ${shadowTokens.length} · 总计 ${flat.length}`);
console.log('  dist/tokens.dtcg.json');
console.log('  dist/tokens.resolved.json');
console.log('  dist/tokens.css');
console.log('  dist/tokens.md');
console.log('  dist/tokens-preview.html');
console.log('  dist/figma-plugin/manifest.json');
console.log('  dist/figma-plugin/code.js');
