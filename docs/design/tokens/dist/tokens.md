# 周罗盘设计令牌 · v0.3.0

> 由 `tokens.source.json` 生成于 2026-12-24，勿手改本文件。

共 185 个令牌：颜色 76 · 度量 68 · 字阶 12 · 动效 15 · 阴影 3。

## 1 原始色板（Primitives）

| 令牌 | 值 | 用途 |
|---|---|---|
| `color.cream.0` | `#FFFFFF` | 卡片/输入框/任务行底 |
| `color.cream.25` | `#F6F4EE` | 次级底、下沉区 |
| `color.cream.50` | `#FCF9F4` | 页面底色（米白） |
| `color.cream.100` | `#F6F4EE` | 高阶容器 / 图标按钮底 |
| `color.cream.150` | `#E4E0D6` | 次要块、计数徽标、滑出删除面 |
| `color.cream.200` | `#E4E0D6` | 1px 分隔线、卡片描边 |
| `color.cream.250` | `#D9DED2` | 虚线框、空槽 +、把手 |
| `color.ink.400` | `#D9DED2` | 描边、禁用 |
| `color.ink.500` | `#5F5A52` | 次要说明、未选中 Tab |
| `color.ink.550` | `#5F5A52` | 11–13px 元信息 |
| `color.ink.600` | `#5C584F` | 次级正文 |
| `color.ink.800` | `#333333` | 橄榄绿底上的文字 |
| `color.ink.900` | `#2F2C28` | 主文字 / 深底（Toast） |
| `color.olive.50` | `#DCE6D4` | 鼠尾草浅底 |
| `color.olive.100` | `#D3DFBA` | 主色浅底、选中 chip、角色洗底 |
| `color.olive.200` | `#CADCAB` | 选中日 |
| `color.olive.500` | `#A7C08F` | 品牌橄榄绿：主按钮、完成勾选 |
| `color.olive.600` | `#506747` | Tab 选中，对比度 ≥ 4.5:1 |
| `color.olive.700` | `#506747` | 橄榄绿文字、眉标、焦点环 |
| `color.moss.50` | `#F6F4EE` | 苔绿最浅 |
| `color.moss.100` | `#C7D5BE` | 正向底 |
| `color.moss.500` | `#667E5C` | 成长 / 完成的辅助色（少量） |
| `color.moss.700` | `#3E4B40` | 苔绿文字 |
| `color.clay.100` | `#F3E8E1` | 危险底 / 现在指示 pill |
| `color.clay.500` | `#8F6A58` | 删除、危险、现在指示线 |
| `color.clay.900` | `#5A4034` | 危险底上的文字 |

## 2 语义色（Semantic）

| 令牌 | 别名 | 解析值 | 用途 |
|---|---|---|---|
| `semantic.bg.app` | `{color.cream.50}` | `#FCF9F4` | 页面底 |
| `semantic.bg.elevated` | `{color.cream.0}` | `#FFFFFF` | 卡片 / Sheet 内元素 |
| `semantic.bg.sunken` | `{color.cream.25}` | `#F6F4EE` | TabBar / 下沉区 |
| `semantic.bg.subtle` | `{color.cream.150}` | `#E4E0D6` | 次要容器 |
| `semantic.bg.high` | `{color.cream.100}` | `#F6F4EE` | 图标按钮底 / 计数底 |
| `semantic.text.primary` | `{color.ink.900}` | `#2F2C28` | 标题 / 正文（13.4:1） |
| `semantic.text.secondary` | `{color.ink.600}` | `#5C584F` | 目标 / 说明（5.3:1） |
| `semantic.text.meta` | `{color.ink.550}` | `#5F5A52` | 11–13px 元信息（4.6:1） |
| `semantic.text.decorative` | `{color.ink.500}` | `#5F5A52` | 仅装饰与未选中图标 |
| `semantic.text.inverse` | `{color.cream.50}` | `#FCF9F4` | 深底上的文字 |
| `semantic.border.hairline` | `{color.cream.200}` | `#E4E0D6` | 1px 描边 / 分隔 |
| `semantic.border.dashed` | `{color.cream.250}` | `#D9DED2` | 虚线（收集箱、空槽） |
| `semantic.border.strong` | `{color.ink.400}` | `#D9DED2` | 输入框悬停 / 强描边 |
| `semantic.accent.primary` | `{color.olive.500}` | `#A7C08F` | 品牌橄榄绿 |
| `semantic.accent.primary-ink` | `{color.ink.800}` | `#333333` | 橄榄绿底上的文字 |
| `semantic.accent.primary-soft` | `{color.olive.100}` | `#D3DFBA` | 橄榄绿浅底 |
| `semantic.accent.primary-soft-ink` | `{color.olive.700}` | `#506747` | 橄榄绿浅底上的文字 |
| `semantic.accent.brand-text` | `{color.olive.700}` | `#506747` | 橄榄绿文字链接 / 操作 |
| `semantic.accent.success` | `{color.moss.500}` | `#667E5C` | 完成、成长 |
| `semantic.accent.success-soft` | `{color.moss.100}` | `#C7D5BE` | 完成底 |
| `semantic.accent.success-text` | `{color.moss.700}` | `#3E4B40` | 苔绿文字（6.5:1） |
| `semantic.accent.danger` | `{color.clay.500}` | `#8F6A58` | 删除 / 危险 |
| `semantic.accent.danger-soft` | `{color.clay.100}` | `#F3E8E1` | 危险底 |
| `semantic.accent.danger-text` | `{color.clay.900}` | `#5A4034` | 危险底上的文字 |
| `semantic.inverse.surface` | `{color.ink.900}` | `#2F2C28` | Toast / 反色面 |
| `semantic.inverse.on-surface` | `{color.cream.50}` | `#FCF9F4` | Toast 文字 |
| `semantic.overlay.scrim` | — | `#2F2C2852` | Sheet 遮罩（32%） |
| `semantic.overlay.drop-tint` | — | `#A7C08F2E` | 投放区底色（18%） |
| `semantic.overlay.drop-tint-strong` | — | `#A7C08F52` | 投放区高亮底色（32%） |
| `semantic.focus.ring` | `{color.olive.700}` | `#506747` | 键盘焦点环 |

## 3 角色色板（Roles）

| 槽位 | 名 | 主色 | 洗底 | 可读文字色 |
|---|---|---|---|---|
| role-0 | 杏 | `#E8A87C` | `#F6E4D8 → #F3D8C8` (165deg) | `#8A5A38` |
| role-1 | 沙 | `#D4B56A` | `#F4EBD4 → #EBDFC0` (165deg) | `#7A6730` |
| role-2 | 青 | `#7A9E8E` | `#DCE8E2 → #D0DFD7` (165deg) | `#3E6247` |
| role-3 | 蓝 | `#6B8FA3` | `#D9E4EB → #CDDBE4` (165deg) | `#3B5D68` |
| role-4 | 紫 | `#C5B4E3` | `#EBE4F5 → #E0D6F0` (165deg) | `#5B4C86` |

## 4 间距（Space）

| 令牌 | 值 |
|---|---|
| `0` | `0px` |
| `2` | `2px` |
| `4` | `4px` |
| `6` | `6px` |
| `8` | `8px` |
| `12` | `12px` |
| `16` | `16px` |
| `20` | `20px` |
| `24` | `24px` |
| `32` | `32px` |
| `40` | `40px` |
| `48` | `48px` |
| `56` | `56px` |
| `64` | `64px` |
| `80` | `80px` |
| `96` | `96px` |

## 5 圆角（Radius）

| 令牌 | 值 |
|---|---|
| `xs` | `7px` |
| `sm` | `12px` |
| `md` | `16px` |
| `lg` | `20px` |
| `xl` | `24px` |
| `sheet` | `28px` |
| `full` | `999px` |

## 6 描边（Border）

| 令牌 | 值 |
|---|---|
| `hairline` | `1px` |
| `dashed` | `1.5px` |
| `focus` | `2px` |
| `rail` | `3px` |

## 7 透明度（Opacity）

| 令牌 | 值 |
|---|---|
| `disabled` | `0.38` |
| `done` | `0.55` |
| `scrim` | `0.32` |
| `drop` | `0.08` |
| `drop-strong` | `0.12` |

## 8 组件尺寸（Size）

| 令牌 | 值 |
|---|---|
| `layout.page-width` | `390px` |
| `layout.page-margin` | `24px` |
| `layout.content-width` | `342px` |
| `layout.header-height` | `90px` |
| `layout.weekstrip-height` | `66px` |
| `layout.tabbar-height` | `64px` |
| `layout.statusbar-height` | `44px` |
| `layout.safearea-bottom` | `34px` |
| `layout.dock-height` | `56px` |
| `task.row-height` | `56px` |
| `task.row-height-two-line` | `68px` |
| `task.add-row-height` | `48px` |
| `task.rail-width` | `3px` |
| `control.checkbox` | `22px` |
| `control.switch-width` | `44px` |
| `control.switch-height` | `26px` |
| `control.button-height` | `48px` |
| `control.button-height-sm` | `36px` |
| `control.input-height` | `48px` |
| `control.textarea-height` | `96px` |
| `control.segment-height` | `36px` |
| `control.color-dot` | `32px` |
| `control.touch-min` | `44px` |
| `control.icon` | `24px` |
| `control.icon-sm` | `16px` |
| `data.progress-height` | `4px` |
| `data.progress-height-lg` | `6px` |
| `data.dot` | `8px` |
| `data.badge` | `28px` |
| `feedback.toast-height` | `48px` |
| `feedback.chip-height` | `24px` |
| `feedback.daypill-height` | `20px` |
| `feedback.sheet-handle-width` | `36px` |
| `feedback.sheet-handle-height` | `4px` |
| `feedback.swipe-action-width` | `72px` |
| `calendar.day-cell` | `34px` |

## 9 字阶（Typography）

| 样式 | 字体 | 字号/行高 | 字重 | 字距 | 用途 |
|---|---|---|---|---|---|
| `Type/type/display-l` | HarmonyOS Sans SC | 30px / 36px | 600 | 0px | 页面标题 |
| `Type/type/display-number` | Inter | 56px / 56px | 600 | 0px | 结周大数字 |
| `Type/type/title-l` | HarmonyOS Sans SC | 26px / 32px | 600 | 0px | 仪式/引导页标题 |
| `Type/type/title-m` | HarmonyOS Sans SC | 20px / 26px | 600 | 0px | 卡片名、Sheet 标题 |
| `Type/type/body-l` | HarmonyOS Sans SC | 16px / 24px | 400 | 0px | 任务标题、正文 |
| `Type/type/body-m` | HarmonyOS Sans SC | 14px / 20px | 400 | 0px | 长期目标、说明 |
| `Type/type/label-m` | HarmonyOS Sans SC | 13px / 18px | 500 | 0px | 区块标签、菜单项、日期 |
| `Type/type/label-s` | HarmonyOS Sans SC | 12px / 16px | 500 | 0.24px | 小标签，不低于 12px |
| `Type/type/caption` | HarmonyOS Sans SC | 12px / 16px | 400 | 0px | 辅助说明、计数 |
| `Type/type/num-m` | Inter | 15px / 18px | 600 | 0px | 日期数字、计数、徽标 |
| `Type/type/num-s` | Inter | 13px / 18px | 500 | 0px | 时间列、进度数字 |
| `Type/type/button` | HarmonyOS Sans SC | 15px / 20px | 500 | 0px | 按钮文字 |

## 10 动效（Motion）

| 令牌 | 值 |
|---|---|
| `motion.duration.press` | 80ms |
| `motion.duration.fast` | 120ms |
| `motion.duration.base` | 200ms |
| `motion.duration.check-pop` | 240ms |
| `motion.duration.emphasized` | 280ms |
| `motion.duration.sheet` | 320ms |
| `motion.duration.settle` | 200ms |
| `motion.duration.count-up` | 600ms |
| `motion.duration.celebrate` | 700ms |
| `motion.duration.long-press` | 480ms |
| `motion.duration.undo-window` | 3500ms |
| `motion.easing.standard` | cubic-bezier(0.2, 0, 0, 1) |
| `motion.easing.decelerate` | cubic-bezier(0, 0, 0.2, 1) |
| `motion.easing.accelerate` | cubic-bezier(0.4, 0, 1, 1) |
| `motion.easing.spring` | cubic-bezier(0.34, 1.56, 0.64, 1) |

## 11 阴影（Effects）

| 样式 | 值 |
|---|---|
| `effect/shadow/card` | 0px 4px 16px 0px #2F2C280F |
| `effect/shadow/overlay` | 0px 8px 24px 0px #2F2C281A |
| `effect/shadow/drag` | 0px 10px 28px 0px #2F2C2824 |
