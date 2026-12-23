# 周罗盘 · 设计令牌（Design Tokens）

> **入口文档**：[design-system.md](../design-system.md) — 品牌原则、铁律、App 共用 class、开发比对清单。本文只讲令牌目录与生成。

一套令牌，三种落地方式：**Figma 插件一键执行**、**DTCG 文件导入**、**CSS 变量给代码**。
本目录是 v0.3 设计的唯一样式事实源 —— 页面里出现的颜色、字号、圆角、间距、阴影、动效时长，都必须来自这里，不允许手填。

---

## 1 文件说明

```
docs/design/tokens/
├─ tokens.source.json       ← 唯一事实源（改这里）
├─ build.mjs                ← 生成器（Node ≥ 18，零依赖）
├─ figma-runtime.js         ← Figma 插件运行时（被 build 注入令牌后输出）
└─ dist/                    ← 生成物，勿手改
   ├─ tokens.dtcg.json          W3C DTCG 格式（Figma / Tokens Studio / Style Dictionary）
   ├─ tokens.resolved.json      解析后的值 + 别名来源
   ├─ tokens.css                CSS 变量 --wc-*
   ├─ tokens.md                 令牌总表（交付文档）
   ├─ tokens-preview.html       可视化自检页（浏览器打开）
   └─ figma-plugin/
      ├─ manifest.json
      └─ code.js
```

重新生成：

```bash
cd docs/design/tokens
node build.mjs
```

---

## 2 在 Figma 里执行（推荐路径，90 秒）

1. 打开任意 Figma 文件（建议新建一个 Design System 文件）。
2. 菜单 **Plugins → Development → Import plugin from manifest…**
3. 选中 `docs/design/tokens/dist/figma-plugin/manifest.json`。
4. **Plugins → Development → 周罗盘 Tokens · Weekly Compass**。
5. 插件跑完会提示数量，并自动新建一页 **🎨 Token Reference**（色板 / 字阶 / 圆角 / 阴影 / 角色洗底全部可视化）。

插件做的事：

| 产出 | 内容 |
|---|---|
| 变量集合 `Color / Primitives` | 原始色（cream / ink / olive / moss / clay） |
| 变量集合 `Color / Semantic` | 30 个语义色，**以别名指向原始色**（改一处，全局跟着变） |
| 变量集合 `Color / Roles` | 5 个角色 ×（主色 / 洗底起点 / 洗底终点 / 可读文字色） |
| 变量集合 `Metrics` | 间距、圆角、组件尺寸、描边、透明度（FLOAT，带 scope 限制） |
| 变量集合 `Motion` | 11 个动效时长（ms） |
| 文字样式 | `Type/display-l` … `Type/button`，共 12 个 |
| 效果样式 | `Shadow/Card`、`Shadow/Overlay`、`Shadow/Drag` |
| 绘制样式 | `Role/Wash 0–4`（165° 洗底渐变） |

重复运行是安全的：同名变量与样式会**复用**，不会重复创建。改了 `tokens.source.json` 后重跑一次即可同步（语义色是别名，颜色值会自动更新）。

> 插件建好的变量在以**团队库**发布前只存在于当前文件。要跨文件用，请把该文件发布为 Library。

---

## 3 其他导入方式

### 3.1 Tokens Studio（Figma Tokens 插件）

直接导入 `dist/tokens.dtcg.json`（DTCG 格式）。若你的 Tokens Studio 版本较老、不认 `$value/$type`，改用插件路径（§2）。

### 3.2 代码

**CSS 变量**（含 `--md-*` 迁移桥，App 通过 `app/src/styles/tokens.css` 引用）：

```css
@import './tokens/dist/tokens.css';

.role-card {
  background: var(--wc-role-0-wash);
  border: var(--wc-border-hairline) solid var(--wc-border-hairline);
  border-radius: var(--wc-radius-xl);
  box-shadow: var(--wc-shadow-card);
  padding: var(--wc-space-20);
}
```

**JSON**：`tokens.resolved.json` 是扁平可用的结构，适合写脚本 / Style Dictionary / Tailwind 主题。

### 3.3 设计交付

`dist/tokens.md` 是完整令牌表；`dist/tokens-preview.html` 用浏览器打开即可肉眼校对色阶与字阶。

---

## 4 令牌结构（三层）

```
Primitive（原始值）        Semantic（语义）           Component（组件取值）
color.cream.50      ←──  bg.app            ←── 页面底色
color.olive.500     ←──  accent.primary    ←── 主按钮
color.clay.500      ←──  accent.danger     ←── 删除
role.0.fill         ──   role/0/fill       ←── 角色色点 / 色轨
metric.space.20     ──   --wc-space-20     ←── 卡片内边距
```

**规则**

1. 界面里**只能用语义层和角色层**；原始色板只在 Figma 里被别名引用，不直接刷到图层上。
2. 新增颜色先进 `color.*`（原始），再在 `semantic` 建别名。禁止在页面里写十六进制。
3. 角色色只允许出现在：色点、3px 色轨、进度条填充、洗底背景。**正文永不用角色色**（双编码铁律）。
4. 阴影只有三级；需要第四级说明设计错了，先回来加令牌。

---

## 5 命名规则

| 层 | Figma 变量名 | CSS 变量 | 说明 |
|---|---|---|---|
| 原始色 | `cream/50`、`ink/900` | `--wc-color-cream-50` | 色族 / 步进 |
| 语义色 | `bg/app`、`text/meta`、`accent/danger` | `--wc-bg-app` | 用途 / 角色 |
| 角色色 | `role/0/fill`、`role/0/wash-start` | `--wc-role-0` | 槽位 / 面 |
| 间距 | `space/20` | `--wc-space-20` | 数值即 px |
| 圆角 | `radius/xl` | `--wc-radius-xl` | — |
| 尺寸 | `size/task/row-height` | `--wc-size-task-row-height` | 组件 / 属性 |
| 字阶 | 文字样式 `Type/body-l` | `--wc-text-body-l-size` | — |
| 动效 | `duration/base`、`easing/standard` | `--wc-duration-base` | — |
| 阴影 | 效果样式 `Shadow/Card` | `--wc-shadow-card` | — |

---

## 6 与现有 App 的关系（重要）

- App 颜色只改 `tokens.source.json`，然后在本目录运行 `node build.mjs`。生成结果会写到 `dist/tokens.css` 和 `app/src/styles/tokens.css`。
- `app/src/styles/theme.css` 只负责 uni-app 的 rpx 尺寸、字体和共享组件样式，不再单独维护色值。
- 间距/尺寸仍是当前 App 的 rpx，与设计稿 px 不是一一对应。

---

## 7 已知限制

| 限制 | 处理 |
|---|---|
| Figma 变量不支持渐变 | 角色洗底用 **Paint Style**（`Role/Wash 0–4`），插件已生成 |
| Figma 变量不支持阴影 | 用 **Effect Style**（`Shadow/*`） |
| Figma 文字样式无法开启 tabular figures | 时间/数字列放进等宽容器（如 52px 宽）右对齐；代码侧用 `font-variant-numeric: tabular-nums` |
| 字体内网/未安装 | 插件按 `HarmonyOS Sans SC → Noto Sans SC → PingFang SC → Inter` 顺序回退，并在提示里报缺失 |
| 单一模式（Light） | 产品不做深色模式；`Light` 模式名已占位，未来加 `Dark` 不需要改结构 |
| 令牌改名的破坏性 | 变量名即契约。改名请在 `tokens.source.json` 改，并同步 `tokens.md` 的迁移说明 |
| 插件未经真机 Figma 实测 | 本机无 Figma，脚本按当前 Plugin API 编写；每一步都包了 try/catch，失败项会打到 **Plugins → Development → Open console**，变量与样式仍会尽量创建。若 Figma 版本报某 API 不存在，用 §3.1 的 DTCG 导入兜底 |

---

## 8 自检清单（改完令牌必看）

- [ ] `node build.mjs` 无报错，令牌数量与上次相比变化符合预期
- [ ] 打开 `dist/tokens-preview.html`：角色卡是洗底渐变而不是纯色块
- [ ] 文字对比度：`text/meta` 在 `bg/app` 上 ≥ 4.5:1
- [ ] Figma 里跑插件后，`Color / Semantic` 的变量图标显示为**别名**（不是色块）
- [ ] 页面图层没有脱离变量的裸十六进制（用 Figma 的 "Select all with same fill" 抽查）
