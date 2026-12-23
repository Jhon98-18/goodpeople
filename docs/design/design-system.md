# 周罗盘 Design System（UI 设计事实源）

| 项 | 值 |
|---|---|
| 版本 | 1.0（与令牌 `tokens.source.json` v0.3.0 对齐） |
| 日期 | 2026-12-23 |
| 状态 | **现行**：设计、Figma、uni-app 本仓库内 UI 均以此比对 |
| 画布 | 390 × 844（1x），导出 2x |

本文把 **设计令牌（Token）** 与 **视觉/组件规范** 收拢成一份入口。改样式只改令牌事实源；改页面结构或交互仍看 [prototype.md](prototype.md)。

---

## 0 你要解决的问题（需求复述）

> 把 Token 和现行设计文档重新整理成一份 **Design System 文档**，专门保存 UI 设计相关信息；**以后所有项目都按它执行**；**开发实现时要对照它做比对**。

本文即该文档。下文说明：文件在哪、规则多严、设计稿与代码如何对应、上线前如何自检。

---

## 1 文档地图（读哪一份）

| 优先级 | 文件 | 用途 |
|:---:|---|---|
| **1** | **本文 `design-system.md`** | 原则、铁律、设计↔代码对照、开发比对清单 |
| **2** | [tokens/tokens.source.json](tokens/tokens.source.json) | 颜色 / 字阶 / 间距 / 圆角 / 阴影 / 动效 **唯一可改源** |
| **3** | [tokens/README.md](tokens/README.md) | 生成 Figma 插件、DTCG、CSS；插件步骤 |
| **4** | [prototype.md](prototype.md) | 三页结构、交互、文案（产品行为事实源） |
| **5** | [prototype.html](prototype.html) | 可点选 HTML 原型 |
| **6** | [animal-icons-spec.md](animal-icons-spec.md) | 角色小动物图标 |
| 索引 | [README.md](README.md) | 本目录文件一览 |
| 生成物 | [tokens/dist/tokens.md](tokens/dist/tokens.md) | 完整令牌表（build 生成，勿手改） |
| 生成物 | [tokens/dist/tokens-preview.html](tokens/dist/tokens-preview.html) | 浏览器色板 / 字阶自检 |

**跨项目约定**：在本仓库内做周罗盘相关 UI（`app/`），默认 **遵守本 Design System**。若新开无关产品，应复制 `tokens/` 目录并重命名品牌，仍保持「单一 JSON 事实源 + 本文结构」；不要在同一页面混用两套语义色。

---

## 2 品牌与视觉原则

**一句话审美**：米白手账底 + 橄榄绿强调，安静、可长期每日打开。

| 原则 | 说明 |
|---|---|
| 色数收敛 | 品牌强调以橄榄绿为主；角色色仅作识别，不做第三强调色 |
| 无渐变主按钮 | 主 CTA 纯色 `accent/primary` |
| 无玻璃 / 发光 / 彩阴影 | 阴影仅三级（Card / Overlay / Drag） |
| 双编码 | 角色信息 = **色点/色轨 + 角色名**；正文不用角色色 |
| 完成态 | 降透明 + 删除线，不用绿色整行铺底 |
| 深色模式 | 不做（令牌仅 Light） |

页眉手写眉标（Caveat）：本周 `Weekly Focus` · 今日 `A little, every day` · 角色 `All the sides of me`。

---

## 3 Token 体系

### 3.1 流水线

```
tokens.source.json  →  node build.mjs  →  dist/*  +  app/src/styles/tokens.css
                              ↓
                    Figma 插件 / DTCG / tokens-preview.html
```

```bash
cd docs/design/tokens
node build.mjs
```

### 3.2 三层结构

```
Primitive（原始色）  →  Semantic（语义）  →  界面 / 组件
cream / ink / olive / moss / clay     bg.* text.* accent.* border.*
role.0 … role.4                       色点、3px 轨、洗底、角色进度
metric.* / text.* / shadow.* / motion.*
```

### 3.3 严格程度（必须遵守）

| 场景 | 要求 |
|---|---|
| **Figma 页面图层** | 禁止裸十六进制；填充/描边用变量 `bg/*`、`text/*`、`accent/*`、`role/*` |
| **应用代码（目标态）** | 禁止页面内 `#RRGGBB`；用 `var(--wc-*)` 或 `var(--md-*)`（迁移桥，见 §4） |
| **新增颜色** | 只加在 `tokens.source.json` 的 primitive → 再建 semantic 别名 |
| **字重** | 仅 400 / 500 / 600 |
| **角色色** | 仅：色点、3px 色轨、进度填充、洗底背景 |
| **橄榄绿文字** | 只用 `accent/brand-text`（`#506747`），不用 `#A7C08F` 写正文 |
| **阴影** | 仅 Card / Overlay / Drag；要第四级先改设计、加令牌 |

**用色铁律（摘要）**：角色色仅用于色点/色轨/进度/洗底；正文不用角色色；主按钮纯色无渐变；阴影仅三级；禁止页面裸 hex；新色只进 `tokens.source.json`。

### 3.4 核心语义色（速查）

| 语义令牌 | CSS | 典型用途 |
|---|---|---|
| `bg/app` | `--wc-bg-app` | 页面底 `#FCF9F4` |
| `bg/elevated` | `--wc-bg-elevated` | 白卡片 |
| `bg/sunken` | `--wc-bg-sunken` | 日期格底、输入槽 |
| `text/primary` | `--wc-text-primary` | 标题、任务名 |
| `text/secondary` | `--wc-text-secondary` | 说明、副题 |
| `text/meta` | `--wc-text-decorative`（App 映射见 tokens.css） | 元信息、未选中周几 |
| `accent/primary` | `--wc-accent-primary` | 主按钮、FAB |
| `accent/brand-text` | `--wc-accent-brand-text` | 眉标、链接、撤销 |
| `accent/success-soft` + `accent/success` | `--wc-accent-success-soft` / `--wc-accent-success` | 进度条底 / 填充 |
| `accent/danger` | `--wc-accent-danger` | 删除、数据丢失 |
| 选中日 | `--md-color-day-selected` → olive-200 | 七日日期条选中格 |

角色 5 槽：`--wc-role-0` … `--wc-role-4` 及 wash。完整列表见 `dist/tokens.md` 或 preview 页。

### 3.5 字阶（设计稿 px）

Figma / 令牌名 `Type/*`：

| 样式 | 字号/行高 | 字重 | 用途 |
|---|---|---|---|
| `display-l` | 30/36 | 600 | 页面标题 |
| `title-l` | 26/32 | 600 | 大区块标题 |
| `title-m` | 20/26 | 600 | 卡片名、Sheet 标题 |
| `body-l` | 16/24 | 400 | 任务标题 |
| `body-m` | 14/20 | 400 | 说明 |
| `label-m` | 13/18 | 500 | 标签、菜单 |
| `label-s` | 11/15 | 500 | 小眉标 |
| `caption` | 11/15 | 400 | 辅助 |
| `num-m` / `num-s` | Inter | 600/500 | 时间列、统计数字 |
| `button` | 15/20 | 500 | 按钮 |

**数字**：时间/进度优先 Inter + `tabular-nums`；**日期条数字**在现行 App 中用 **Caveat**（产品选择，与 `num-m` 的 Inter 不同——实现以 §4.2 为准）。

### 3.6 间距、圆角、关键尺寸

- **间距**：8pt 基准（4–48），区块间 24，卡片内 20。令牌 `space/*` → `--wc-space-*`（px）。
- **圆角**：`radius/*`；胶囊 999；任务/输入 16；Sheet 顶 28 等（见 v0.3 §8.4）。
- **关键高度**：任务行 56、按钮 48、TabBar 64+安全区、七日格设计高 66px（App 见 §4.2）。

### 3.7 阴影与动效

| 令牌 | CSS | 用途 |
|---|---|---|
| `Shadow/Card` | `--wc-shadow-card` | 角色卡 |
| `Shadow/Overlay` | `--wc-shadow-overlay` | Sheet、Toast |
| `Shadow/Drag` | `--wc-shadow-drag` | 拖拽浮层 |

动效时长 `duration/*`、`easing/*` → `--wc-duration-*`、`--wc-easing-*`。撤销 Toast **3500ms** 为产品常量。

---

## 4 代码落地（uni-app 为主）

### 4.1 文件职责

| 文件 | 职责 |
|---|---|
| `app/src/styles/tokens.css` | **生成物**：`--wc-*` + `--md-*` 迁移桥（勿手改色值） |
| `app/src/styles/theme.css` | rpx 字阶、`--md-spacing-*`、**三页共用 class**、M3 组件样式 |
| `app/src/components/*` | 可复用 UI；优先用 theme 中的 class / 变量 |

### 4.2 App 共用模块（比对时用）

以下在 `theme.css` 定义，三页应一致：

| 模块 | class / 组件 | 关键变量 |
|---|---|---|
| 页边距 | `.wc-page-inset` | `--md-page-inset` 46rpx，`--md-page-pad-bottom` 112rpx + safe-area |
| 页头 | `.wc-script` / `.wc-page-title` / `.wc-page-hint` | 眉标 44rpx Caveat；标题 58rpx/600；副题 25rpx |
| 分区标题 | `.wc-section-title` | 32rpx / 600 |
| 角色名 | `.wc-role-name` | 32rpx / 600 |
| 七日条 | `WeekNav` + `.wc-date-weekday` / `.wc-date-num` | 周几 22rpx；日期 48rpx Caveat；格高 144rpx；圆角 32rpx；gap 10rpx |
| Sheet 标题 | `.wc-sheet-title` | 40rpx / 600 |

**说明**：设计令牌字阶是 **px**（如标题 30）；uni-app 在 `theme.css` 用 **rpx** 适配 390 宽，与 [tokens/README.md §6](tokens/README.md) 一致，属刻意分层，不是两套品牌色。

### 4.3 推荐写法

```css
/* 优先语义色 */
.card {
  background: var(--wc-bg-elevated);
  color: var(--wc-text-primary);
  border: 1rpx solid var(--wc-border-hairline);
}

/* 或迁移桥（与 wc 等价） */
.hint {
  color: var(--text-secondary); /* → --wc-text-secondary */
}
```

```vue
<text class="wc-page-title">今日要务</text>
<WeekNav mode="day" class="day-nav" ... />
```

---

## 5 页面与组件（UI 结构）

产品交互与文案以 [prototype.md](prototype.md) 为准；视觉挂载点：

| 区域 | 规范要点 |
|---|---|
| TabBar | 三色：未选 meta、选中 olive-600；顺序：本周 · 今日 · 角色 |
| 本周页 | 页头 + `WeekNav`（与今日同组件）→ 激励卡 → 角色组 |
| 今日页 | 页头 + `WeekNav` → 日进度 + FAB「记一件」→ 收集箱 → 8–20 时段 |
| 角色页 | 页头 + 摘要 + 角色卡（洗底、色点、动物头像） |
| 任务行 | 左 3px 色轨、勾选、标题 body-l；完成降透明 + 删除线 |
| 主按钮 / FAB | `accent/primary` 实心，字 `button` |
| 空态 | 插画 + 标题 + 一句 hint + 单 CTA |

可复用组件见 `app/src/components/`（`TaskCard`、`WeekNav`、`EmptyState` 等）。

---

## 6 开发比对清单（每次改 UI 必跑）

实现或 Review 时，对照本表打勾：

### 6.1 Token 合规

- [ ] 页面 / 组件 `*.vue` 样式中**无新增**裸 `#hex`（进度条等应改为 `--wc-accent-success-soft` / `--wc-accent-success` / `--wc-accent-success-text`）
- [ ] 无新增裸 `rgba(...)`（边框/蒙层用 `--wc-overlay-*`、`--wc-border-*`）
- [ ] 字号优先 `var(--md-type-*)` 或共用 class（`.wc-*`），避免孤立 `22rpx` 散落
- [ ] 若改了颜色：只改 `tokens.source.json` 并已 `node build.mjs`

### 6.2 三页一致

- [ ] 页头使用 `.wc-script` / `.wc-page-title` / `.wc-page-hint`
- [ ] 本周与今日共用 `WeekNav` `mode="day"` 与 `.wc-date-*`
- [ ] 左右边距 `.wc-page-inset` 一致

### 6.3 设计铁律

- [ ] 正文未用角色色
- [ ] 主按钮非渐变
- [ ] 阴影未超三级
- [ ] 字重 ∈ {400, 500, 600}

### 6.4 工具自检

- [ ] 浏览器打开 `tokens/dist/tokens-preview.html`
- [ ] `cd app && npm run type-check`
- [ ] H5 预览 390 宽对比 [prototype.html](prototype.html) 或 Figma

### 6.5 仍须留意

图标 SVG 内 `#000` 蒙版、部分插画组件色为资产内嵌值；新增 UI 仍禁止在页面样式里写 hex。

---

## 7 变更流程

1. **视觉变更**：编辑 `tokens.source.json` → `node build.mjs` → 更新 Figma 插件（可选）→ 改 `theme.css` 仅当 rpx/共用 class 需调。
2. **交互 / 文案变更**：只改 `prototype.md`（+ 必要时 `prototype.html`）。
3. **大版式 / 新组件**：先更 v0.3 或本文 §5，再实现。
4. **记录**：在 PR / 提交说明中写「对照 design-system.md §6」。

---

## 8 相关资源

- 动物头像：[animal-icons-spec.md](animal-icons-spec.md)
- 工作区总览：`CLAUDE.md`（构建命令）

---

*维护者：改令牌 → build；改原则或对照表 → 改本文；改页面行为 → 改 prototype.md。*