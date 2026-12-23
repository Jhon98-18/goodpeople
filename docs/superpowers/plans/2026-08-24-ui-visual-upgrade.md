# 周罗盘 UI 视觉升级实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 补上"罗盘"品牌视觉缺位（本周回顾卡 → 径向罗盘轮盘），修复一致性硬伤（原生层色差/Toast 双轨/令牌散乱），提升第一屏层次感与暗色角色色辨识度。

**Architecture:** 全部改动落在现有 M3 令牌体系（`m3-theme.css`）与三页一组件内；新增唯一组件 `WeekCompass.vue`（conic-gradient 扇区窗 + radial mask 环带，无 svg/canvas，与 Icon.vue 的 mask 基线一致）。不新增数据模型、不新增页面、不动拖拽测量协议。

**Tech Stack:** uni-app (Vue 3 + TypeScript + Vite)，无第三方 UI 库，纯 CSS 变量令牌。

**计划来源:** 联网调研（Goalscape 轮盘交互模型 / Structured 无障碍与完成反馈 / Ensoia 禅意极简 / WCAG 与 8pt 规范）+ 双探索代理现状报告 + Plan 代理初版方案（存档 `C:\Users\17988\.claude\plans\ui-indexed-planet-agent-ad2ab73d1f4d6ee24.md`）+ 三轮迭代思考（视觉美学 → 工程落地 → 产品体验，收敛结论：轮径 400rpx、hub 用 tabular-nums、扇区点击升级为滚动定位角色卡、振动收进 useCelebration 单点、空环虚线带实线兜底、reduced-motion 守卫、tabBar 图标双体系合并明确推迟）。

## Global Constraints

- **无测试框架**：每任务验证 = `cd app && npm run type-check`（vue-tsc --noEmit）+ 需要时 `npm run dev:h5` 目测；本计划用 type-check 替代 TDD 红绿循环
- **无 git 仓库**：不写 commit 步骤，每任务以 type-check 通过为收口
- 所有尺寸用 `rpx`；样式必须 scoped 或 BEM；全局样式只进 `m3-theme.css`
- 页面样式优先用 `--md-*` 令牌，禁止新增硬编码色值；一次性布局尺寸可不令牌化但加 `/* 一次性布局尺寸 */` 注释
- **双编码铁律**：颜色永远伴随文字标签（色点/色条 + 角色名），正文一律墨色 token
- **唯一庆祝时刻哲学**：勾选粒子是全 App 唯一装饰动效；不新增常驻装饰动效
- **M3 tonal 克制**：投影元素全 App ≤2（罗盘卡 + 拖拽浮层），硬闸
- APP 平台不渲染任意 `<svg>`：图形走 CSS（conic-gradient / mask / border），项目基线 Chrome 69+（Icon.vue 已用 -webkit-mask、`.drag-capture` 已用 `inset:0`）
- uni-app API 为全局变量无需 import；平台条件编译 `// #ifdef APP-PLUS` / `// #endif`
- 角色色经 CVD 校验（ΔE≥8），不得随手改色值；本计划 P1-3 的两个新值已经 dataviz 校验器实测通过

---

### Task 1: theme.json 原生层色差修复（P0-1）

**Files:**
- Modify: `app/src/theme.json`

**Steps:**

- [x] **Step 1.1: light 段三处 `#FDFDFD` → `#F8FAFD`**（navBg / bg / tabBg），对齐 `--md-color-surface` 浅色值
- [x] **Step 1.2: dark 段三处 `#1A1C1E` → `#111418`**，对齐 surface 深色值
- [ ] **Step 1.3: 验证**：`cd app && npm run type-check` 通过；`npm run dev:h5` 重启后导航栏/tabBar 与页面内容区无色差接缝（theme.json 为编译期读取，必须重启 dev）

### Task 2: roles 页 Toast 统一（P0-2）

**Files:**
- Modify: `app/src/pages/roles/index.vue`

**Interfaces:**
- Consumes: `showToast(msg, opts?)` from `@/composables/useToast`（week/today 页同款用法）；`ToastHost.vue` 无 props

**Steps:**

- [x] **Step 2.1: script 头部加 import**

```ts
import ToastHost from '@/components/ToastHost.vue'
import { showToast } from '@/composables/useToast'
```

- [x] **Step 2.2: 替换 3 处原生 toast**（保持文案不变）

```ts
// saveEdit 内（原 uni.showToast({ title: '角色名不能为空', icon: 'none' })）
showToast('角色名不能为空')
// addRole 内校验
showToast('请输入角色名')
// addRole 内成功（原 icon: 'success'——自绘 toast 无图标，语义由文案承担）
showToast('已添加角色')
```

- [x] **Step 2.3: 模板挂 ToastHost**——`</scroll-view>` 之后、`</view>`（page-root 收口）之前加一行：

```html
    <ToastHost />
```

- [ ] **Step 2.4: 验证**：type-check 通过；dev:h5 角色页空名保存/添加成功均出药丸 toast（带进出场动画），不再是系统样式。`uni.showModal`（删除确认）保留原生——破坏性确认用系统对话框是合理惯例

### Task 3: 令牌中心清理与新增（P0-3 / P0-4 / P0-6 + P1 前置令牌）

**Files:**
- Modify: `app/src/styles/m3-theme.css`

**Steps:**

- [x] **Step 3.1: 修自身硬编码**——`.m3-card-title { font-size: 32rpx }` → `font-size: var(--md-type-title-medium)`；`.m3-chip { height: 48rpx }` 行尾加 `/* 一次性组件尺寸 */` 注释保留
- [x] **Step 3.2: checkbox 勾形改百分比**（派生自 checkbox-size，不再裸 rpx）：

```css
.m3-checkbox--done::after {
  content: '';
  position: absolute;
  width: 29%;
  height: 48%;
  border: solid var(--md-color-on-primary);
  border-width: 0 var(--md-stroke-control) var(--md-stroke-control) 0;
  transform: rotate(45deg);
  top: 9.5%;
  left: 28.5%;
}
```

- [x] **Step 3.3: 删死令牌**（light 与 dark 两段都要删）：`--md-type-headline-large`、`--md-type-headline-small`、`--md-fab-size`、`--md-color-surface-elevated`、`--md-color-surface-elevated-high`（grep 已核实零引用；`--md-shape-xl` 保留——Task 7 启用）
- [x] **Step 3.4: 新增描边四档 + 虚线投放区共享类**（追加在 Shape 段后）：

```css
  /* Stroke scale（描边四档：hairline 描边 / strong 强调 / drop 虚线投放区专用 / control 控件描边） */
  --md-stroke-hairline: 1rpx;
  --md-stroke-strong: 2rpx;
  --md-stroke-drop: 3rpx;
  --md-stroke-control: 4rpx;
```

```css
/* 可投放区统一语言：虚线描边（收集箱 / 空时段 / 七天坞格 / 新增角色 / 罗盘空环） */
.m3-drop-zone {
  border: var(--md-stroke-drop) dashed var(--md-color-outline-variant);
}
```

- [x] **Step 3.5: 新增代表性尺寸令牌 + 双投影令牌**（投影深色值在 dark 段覆盖）：

```css
  /* Representative sizes（跨文件重复出现的语义尺寸） */
  --md-dot-sm: 12rpx;
  --md-dot-md: 16rpx;
  --md-row-min: 48rpx;
  --md-touch-min-sm: 72rpx;

  /* Elevation（全 App 投影元素 ≤2 硬闸：罗盘卡 + 拖拽浮层） */
  --md-shadow-1: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
  --md-shadow-drag: 0 8rpx 32rpx rgba(0, 0, 0, 0.18);
```

dark 段（`@media (prefers-color-scheme: dark)` 内）追加：

```css
    --md-shadow-1: 0 2rpx 12rpx rgba(0, 0, 0, 0.28);
    --md-shadow-drag: 0 8rpx 32rpx rgba(0, 0, 0, 0.5);
```

- [x] **Step 3.6: checkbox 描边接令牌**——`.m3-checkbox { border: 4rpx solid ... }` → `border: var(--md-stroke-control) solid var(--md-color-outline)`
- [x] **Step 3.7: 文件尾部追加 reduced-motion 守卫**（P2 提前到令牌中心，一次到位）：

```css
/* 无障碍：动效敏感用户静止所有装饰动效（庆祝粒子 / 呼吸 / 进场） */
@media (prefers-reduced-motion: reduce) {
  page, view, text, image, scroll-view {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 3.8: 验证**：type-check 通过（CSS 不参与，但仍跑防意外）；dev:h5 浅/深双主题勾选一个任务，确认勾形百分比几何与原视觉一致

### Task 4: 页面级收编——虚线统一 / 死值换令牌 / 内联三元改 class（P0-5 / P0-7 / P0-8）

**Files:**
- Modify: `app/src/pages/week/index.vue`、`app/src/pages/today/index.vue`、`app/src/pages/roles/index.vue`、`app/src/components/TaskCard.vue`、`app/src/components/ToastHost.vue`、`app/src/components/DragGhost.vue`

**Steps（全部为等值或近等值替换，逐处核对行号执行）：**

- [x] **Step 4.1: 五处虚线 → `.m3-drop-zone`**（class 替换，原 `border: 3rpx dashed ...` 声明删除）：
  - week `day-drop-bar` 顶边 `border-top: 3rpx dashed` → `border-top: var(--md-stroke-drop) dashed var(--md-color-outline-variant)`（顶边不是完整 border，不能直接用类，改用令牌）
  - week `.day-drop` / today `.pending` / today `.slot-empty`（样式块仍在，Task 8 再处理 slot-empty 的常驻问题）/ roles `.add-role` → 模板 class 加 `m3-drop-zone`，样式块内 border 声明删除
- [x] **Step 4.2: 边框宽度接令牌**：week `.role-card--drop-active { border: 2rpx }` → `var(--md-stroke-strong)`；today `.schedule-row--drop { outline: 2rpx }` → `var(--md-stroke-strong)`
- [x] **Step 4.3: 语义尺寸换令牌**：
  - ToastHost `.toast-host__action { min-height: 64rpx }` → `var(--md-touch-min-sm)`（64→72，改善触达）
  - `m3-theme.css` 内 `.m3-checkbox-hit--compact { 72rpx }` → `var(--md-touch-min-sm)`
  - week `.page__chip { min-height: 80rpx }` → `var(--md-touch-min-sm)`（80→72）
  - week `.review-row { min-height: 48rpx }` → `var(--md-row-min)`
  - week `.review-row__dot { 16rpx }` → `var(--md-dot-md)`；TaskCard `.task-card__dot { 12rpx }` → `var(--md-dot-sm)`
- [x] **Step 4.4: week 404 行内联三元改 class**——scroll-view 去掉 `:style="{ maxHeight: ... }"`，`:class` 增加 `'day-drop-bar__scroll--expanded': barExpanded`；样式：

```css
.day-drop-bar__scroll {
  max-height: 0; /* 收起态藏起网格（Task 8 改单行收起） */
  transition: max-height var(--md-duration-medium) var(--md-ease-emphasized);
}
.day-drop-bar__scroll--expanded {
  max-height: 560rpx;
}
```

（过渡期间若 `!barExpanded && dragging` 需要网格，同时保留原 `'day-drop-bar--grid'` 判定不动，本步只消灭内联样式；max-height 0 的行为变化属 Task 8 范畴，此处先保持 `--expanded` 判定为 `barExpanded || dragging`，即 class 绑定 `:class="{ 'day-drop-bar__scroll--expanded': barExpanded || !!dragging }"`）

- [x] **Step 4.5: DragGhost 阴影统一**——读 `DragGhost.vue` 后把 `box-shadow: 0 4px 16px rgba(0,0,0,0.18)`（深色 `.5`）两处 → `box-shadow: var(--md-shadow-drag)`，删除各自的浅/深重复声明（令牌已双主题）
- [x] **Step 4.6: 一次性尺寸加注释**（不改值）：week 563 行 `112rpx`、695 行 `240rpx`，today 652 行 `200rpx`、now-marker 系列细节，WeekCalendar 63 行 `104rpx` —— 各加 `/* 一次性布局尺寸 */`
- [ ] **Step 4.7: 验证**：type-check 通过；dev:h5 三页过一遍浅/深主题，视觉应与改前一致（除 ToastHost 按钮 +8rpx、week chip -8rpx 两个已知微调）

### Task 5: 暗色角色色提亮（P1-3）

**Files:**
- Modify: `app/src/styles/m3-theme.css`（dark 段 Role palette 两行）

**Steps:**

- [x] **Step 5.1: 换两值**（dataviz 校验器实测通过：全对 CVD 最差 ΔE 8.3 维持 ≥8；暗橙只能往陶土红走——往黄提亮会在 protan/deutan 下与绿撞成黄棕）：

```css
    --md-role-0: #6465D6;  /* 原紫 #5556C6 提亮；与青 normal ΔE 15.5 */
    --md-role-2: #A3601F;  /* 原暗棕 #8F5600 → 陶土红橙；vs 绿 deutan 8.3 */
```

（紫终值以 #6465D5 为准，写入时用 #6465D5；其余三色不动——动绿破坏其余对，粉备选 #C4679F 会把粉↔青 deutan 拉进地板带，禁用）

- [ ] **Step 5.2: 验证**：dev:h5 系统深色模式下看本周页角色色条/色点/进度条，紫与橙的辨识度应明显改善；浅色模式不受影响（只改 dark 段）

### Task 6: WeekCompass 罗盘组件（P1-1a，灵魂组件）

> **REQUIRED SUB-SKILL:** 动手写本组件前先 invoke `dataviz` skill（径向仪表 = 数据可视化，须按其方法核对形式启发式与色板用法）。本计划的扇区等角 + 径向填充 + 图例 twin + 双编码结构已按 dataviz 方法论证，实施时以 skill 校验不冲突为准。

**Files:**
- Create: `app/src/components/WeekCompass.vue`

**Interfaces:**
- Produces: 组件 props `{ stats: CompassStat[]; weekDone: number; weekTotal: number; emptyHint?: string }`，`CompassStat = { id: string; name: string; done: number; total: number; color: string }`（color 为 `var(--md-role-N)` 形式的令牌字符串）；emit `sectorTap(id: string)`（id = 角色 id，供 Task 7 滚动定位）

**Steps:**

- [x] **Step 6.1: 写组件全文**（数学全部在 computed 算成数值再插值，避免 calc 嵌 gradient）：

```vue
<script setup lang="ts">
import { computed, getCurrentInstance } from 'vue'

/**
 * 周罗盘轮盘：每角色一个扇区（等角，不编码数值——规避饼图比较相近值反模式），
 * 径向填充 = 完成度，中心 = 本周总览。数值由填充长度 + 图例数字双通道承载（图例在父页面）。
 * 已知限制：扇区最多 5 个（角色色板上限，colorIndex 循环复用会导致同色不可分），超出仅图例承载。
 * 实现：conic-gradient 扇区窗 + radial-gradient mask 三停靠点裁环带——APP 端无 <svg>，
 * 此路线与 Icon.vue 的 -webkit-mask 基线一致（Chrome 69+），不抬升兼容下限。
 */
export interface CompassStat {
  id: string
  name: string
  done: number
  total: number
  /** CSS 色令牌字符串，如 var(--md-role-2) */
  color: string
}

const props = withDefaults(
  defineProps<{
    stats: CompassStat[]
    weekDone: number
    weekTotal: number
    emptyHint?: string
  }>(),
  { emptyHint: '' }
)

const emit = defineEmits<{ (e: 'sectorTap', id: string): void }>()

const instance = getCurrentInstance()

const HUB_PCT = 45 // hub 内孔百分比（hub 180rpx / 轮 400rpx = 45%，radial mask 起点同值）
const MAX_SECTORS = 5

const isEmpty = computed(() => props.weekTotal === 0)
const allDone = computed(
  () => props.weekTotal > 0 && props.weekDone === props.weekTotal
)

const sectors = computed(() => {
  const list = props.stats.slice(0, MAX_SECTORS)
  const n = list.length
  if (!n) return []
  const span = 360 / n
  const gap = Math.min(4, span * 0.08)
  return list.map((s, i) => {
    const start = -90 + i * span + gap / 2 // 12 点方向 = 首角色（罗盘北）
    const arc = span - gap
    const p = s.total ? s.done / s.total : 0
    const edge = HUB_PCT + (100 - HUB_PCT) * p // p=0 与内孔重合（fill 全透明）；p=1 满环
    const conic = `conic-gradient(from ${start}deg, var(--role-color) 0 ${arc}deg, transparent ${arc}deg)`
    const mask = `radial-gradient(closest-side circle, transparent ${HUB_PCT}%, #000 ${HUB_PCT}%, #000 ${edge}%, transparent ${edge}%)`
    return {
      ...s,
      trackStyle: { '--role-color': s.color, background: conic } as Record<string, string>,
      fillStyle: {
        '--role-color': s.color,
        background: conic,
        '-webkit-mask-image': mask,
        'mask-image': mask,
      } as Record<string, string>,
    }
  })
})

/** 点扇区：透明捕获层 + atan2 角度定位（扇区 view 全尺寸叠放会互抢事件，只能数学路由） */
function onTap(e: any) {
  if (!sectors.value.length) return
  const t = e?.changedTouches?.[0] ?? e?.touches?.[0]
  const x = (t ? t.clientX : e?.detail?.x) as number | undefined
  const y = (t ? t.clientY : e?.detail?.y) as number | undefined
  if (x == null || y == null) return
  uni
    .createSelectorQuery()
    .in(instance?.proxy)
    .select('.compass')
    .boundingClientRect((res) => {
      const rect = res as UniApp.NodeInfo | null
      if (!rect || rect.left == null || rect.top == null || !rect.width) return
      const dx = x - (rect.left + rect.width / 2)
      const dy = y - (rect.top + rect.height / 2)
      const r = Math.hypot(dx, dy) / (rect.width / 2)
      if (r < HUB_PCT / 100 || r > 1) return // hub 区与轮外不响应
      const deg = (Math.atan2(dy, dx) * (180 / Math.PI) + 90 + 360) % 360
      const span = 360 / sectors.value.length
      const idx = Math.min(sectors.value.length - 1, Math.floor(deg / span))
      emit('sectorTap', sectors.value[idx].id)
    })
    .exec()
}
</script>

<template>
  <view class="compass">
    <view v-if="isEmpty" class="compass__empty-ring" />
    <view v-else class="compass__ring">
      <view v-for="s in sectors" :key="s.id" class="compass__sector">
        <view class="compass__sector-track" :style="s.trackStyle" />
        <view class="compass__sector-fill" :style="s.fillStyle" />
      </view>
    </view>
    <view class="compass__hub">
      <text v-if="isEmpty" class="compass__hub-title">本周罗盘</text>
      <text
        v-else
        class="compass__hub-num"
        :class="{ 'compass__hub-num--all-done': allDone }"
      >{{ weekDone }}/{{ weekTotal }}</text>
      <text v-if="isEmpty" class="compass__hub-hint">{{ emptyHint || '还没有大石头' }}</text>
      <text v-else class="compass__hub-label">大石头</text>
    </view>
    <view v-if="!isEmpty" class="compass__capture" @tap="onTap" />
  </view>
</template>

<style scoped>
.compass {
  position: relative;
  width: 400rpx;
  height: 400rpx;
  margin: 0 auto;
  animation: compass-in var(--md-duration-medium) var(--md-ease-emphasized);
}

@keyframes compass-in {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.compass__ring,
.compass__sector,
.compass__sector-track,
.compass__sector-fill {
  position: absolute;
  inset: 0;
  border-radius: 50%;
}

.compass__sector-track {
  opacity: 0.16; /* 角色色 tonal 轨道（叠卡面成低饱和底） */
}

.compass__sector-fill {
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

.compass__hub {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 180rpx;
  height: 180rpx;
  margin: -90rpx 0 0 -90rpx;
  border-radius: 50%;
  background: var(--md-color-surface-container-low);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--md-spacing-xs);
  z-index: 2;
}

.compass__hub-num {
  font-size: var(--md-type-title-large);
  font-weight: 700;
  color: var(--md-color-on-surface);
  font-variant-numeric: tabular-nums; /* 与全 App 计数一致，勾选时数字不抖 */
  line-height: 1.1;
}

.compass__hub-num--all-done {
  color: var(--md-color-primary);
}

.compass__hub-label,
.compass__hub-hint {
  font-size: var(--md-type-label-small);
  color: var(--md-color-on-surface-variant);
}

.compass__hub-title {
  font-size: var(--md-type-body-medium);
  font-weight: 600;
  color: var(--md-color-on-surface);
}

.compass__capture {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  z-index: 3;
}

/* 空态：虚线空环呼应全 App 投放区语言；若真机 webview 虚线渲染异常，降级为
   border: var(--md-stroke-strong) solid var(--md-color-outline-variant)（实线兜底） */
.compass__empty-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: var(--md-stroke-drop) dashed var(--md-color-outline-variant);
  box-sizing: border-box;
}
</style>
```

- [x] **Step 6.2: 验证**：type-check 通过（组件尚无调用方，仅编译校验）

### Task 7: week 页集成罗盘 + 扇区点击定位角色卡（P1-1b）

**Files:**
- Modify: `app/src/pages/week/index.vue`

**Interfaces:**
- Consumes: `WeekCompass`（Task 6 全部 props/emit）；角色卡已有 `id="slot-role-{id}"`（拖拽测量在用，复用为滚动锚点）

**Steps:**

- [x] **Step 7.1: script 增补**——import WeekCompass、Icon 已有；新增：

```ts
import WeekCompass from '@/components/WeekCompass.vue'
import { nextTick } from 'vue' // 并入现有 vue import 行

/** 罗盘数据：roleStats（现有 computed）映射为组件入参 */
const compassStats = computed(() =>
  roleStats.value.map((s) => ({
    id: s.role.id,
    name: s.role.name,
    done: s.done,
    total: s.total,
    color: store.roleColorVar(s.role.id),
  }))
)

/** 点扇区/图例 → 滚动到对应角色卡并高亮（罗盘即导航枢纽） */
const scrollAnchor = ref('')
const flashRoleId = ref<string | null>(null)
let flashTimer: ReturnType<typeof setTimeout> | null = null
function scrollToRole(roleId: string) {
  scrollAnchor.value = ''
  nextTick(() => {
    scrollAnchor.value = `slot-role-${roleId}`
  })
  flashRoleId.value = roleId
  if (flashTimer) clearTimeout(flashTimer)
  flashTimer = setTimeout(() => {
    flashRoleId.value = null
  }, 800)
}
```

- [x] **Step 7.2: scroll-view 绑定滚动锚点**——`<scroll-view` 加 `:scroll-into-view="scrollAnchor"` 与 `scroll-with-animation`
- [x] **Step 7.3: 模板替换回顾卡**（277-298 行区域，`v-if` 从 `weekTotal.total` 改为角色存在；卡常驻）：

```html
    <!-- 本周罗盘：扇区=角色（等角），径向填充=完成度，中心=总览；图例=数值 twin -->
    <view v-if="store.sortedRoles.value.length" class="compass-card">
      <view class="compass-card__head">
        <view class="m3-role-id">
          <Icon name="compass" :size="32" />
          <text class="compass-card__title">本周罗盘</text>
        </view>
      </view>
      <WeekCompass
        :key="weekKey"
        :stats="compassStats"
        :week-done="weekTotal.done"
        :week-total="weekTotal.total"
        empty-hint="先在下方写下 1-3 件要务"
        @sector-tap="scrollToRole"
      />
      <view v-if="roleStats.length" class="compass-legend">
        <view
          v-for="s in roleStats"
          :key="s.role.id"
          class="legend-row"
          :style="{ '--role-color': store.roleColorVar(s.role.id) }"
          @tap="scrollToRole(s.role.id)"
        >
          <view class="legend-row__dot" />
          <text class="legend-row__name">{{ s.role.name }}</text>
          <text class="legend-row__frac">{{ s.done }}/{{ s.total }}</text>
        </view>
      </view>
    </view>
```

（`:key="weekKey"` 使切换周时组件重挂、进场动画重放一次）

- [x] **Step 7.4: 角色卡高亮绑定**——role-card 的 `:class` 增加 `'role-card--flash': flashRoleId === role.id`；样式（week 页 scoped）：

```css
.role-card {
  transition: background var(--md-duration-medium) var(--md-ease-emphasized);
}
.role-card--flash {
  background: var(--md-color-primary-container);
}
```

- [x] **Step 7.5: hero 卡样式 + 删旧进度条样式**——新增 `.compass-card`（见下），删除 `.review-card / .review-card__head / .review-card__title / .review-card__sum / .review-row / .review-row__dot / .review-row__name / .review-row__track / .review-row__fill / .review-row__frac` 全部旧样式：

```css
/* 罗盘 hero 卡：全 App 唯二投影之一 + 启用 shape-xl */
.compass-card {
  background: var(--md-color-surface-container);
  border-radius: var(--md-shape-xl);
  box-shadow: var(--md-shadow-1);
  padding: var(--md-spacing-lg);
  margin-bottom: var(--md-spacing-lg);
}

.compass-card__head {
  margin-bottom: var(--md-spacing-md);
}

.compass-card__title {
  font-size: var(--md-type-title-medium);
  font-weight: 600;
  color: var(--md-color-on-surface);
}

.compass-legend {
  margin-top: var(--md-spacing-md);
}

.legend-row {
  display: flex;
  align-items: center;
  gap: var(--md-spacing-sm);
  min-height: var(--md-row-min);
}

.legend-row__dot {
  width: var(--md-dot-md);
  height: var(--md-dot-md);
  border-radius: 50%;
  background: var(--role-color, var(--md-color-primary));
  flex-shrink: 0;
}

.legend-row__name {
  flex: 1;
  font-size: var(--md-type-body-small);
  color: var(--md-color-on-surface);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.legend-row__frac {
  flex-shrink: 0;
  font-size: var(--md-type-label-small);
  color: var(--md-color-on-surface-variant);
  font-variant-numeric: tabular-nums;
}
```

- [ ] **Step 7.6: 验证**：type-check 通过；dev:h5 本周页——有任务时罗盘正确分扇/填充与图例分数一致；勾选任务后对应扇区填充即时变化；点扇区与点图例均滚动到角色卡并闪高亮；无任务时显示虚线空环 + 引导文案；深色主题色板正确（Task 5 新值）

### Task 8: 第一屏层次感——空槽降噪 + 七天坞单行收起（P1-2）

**Files:**
- Modify: `app/src/pages/today/index.vue`、`app/src/pages/week/index.vue`

**Steps:**

- [x] **Step 8.1: today 空槽去常驻虚线**——`.slot-empty` 删 `border: 3rpx dashed ...`（Step 4.1 已换成 m3-drop-zone 的话则删该 class），保留 min-height/radius/居中与 `:active`；新增拖拽态：

```css
/* 虚线只在拖拽中出现——空槽平时是低存在感加号行，拖拽时才亮出投放语义 */
.page--dragging .slot-empty {
  border: var(--md-stroke-drop) dashed var(--md-color-outline-variant);
}
```

（`.schedule-row--drop .slot-empty { border-color: primary }` 命中高亮规则保留）

- [x] **Step 8.2: week 七天坞单行收起态**——script 增加：

```ts
const weekDayTaskTotal = computed(() =>
  weekDayTasks.value.reduce((n, d) => n + d.tasks.length, 0)
)
```

label 文案改为：

```html
        <text class="day-drop-bar__label">
          {{ dragging
            ? (dragging.kind === 'daily' ? '长按拖到上方角色卡片' : '拖到某天的待分配')
            : barExpanded
              ? '本周日程'
              : `本周日程 · 共 ${weekDayTaskTotal} 项`
          }}
        </text>
```

（原 dragging 文案第一支"长按拖到上方角色卡片/拖到某天的待分配"保持原语义，仅收起态增加合计）

- [x] **Step 8.3: 收起态网格隐藏**——Step 4.4 的 `.day-drop-bar__scroll { max-height: 0 }` 生效后，展开判定 `barExpanded || dragging` 已能驱动 max-height 过渡；删除模板上旧的 `'day-drop-bar--grid': !barExpanded || !!dragging` class 与 `.day-drop-bar--grid` 两条样式规则（网格 flex:1 压缩逻辑随单行收起一起消失）；`.day-drop-bar__label` 的 `margin-bottom: var(--md-spacing-lg)` → `var(--md-spacing-xs)`（单行更紧凑）；`.day-drop` 的 `flex: 1` 压缩规则删除，恢复仅横向滚动布局
- [ ] **Step 8.4: 验证**：type-check 通过；dev:h5 今日页——空槽平时只有淡加号，进入拖拽后所有空槽亮虚线；本周页——收起态七天坞只有一行"本周日程 · 共 N 项"，点击展开网格，长按要务拖拽时自动展开且投放高亮正常（`measureRows` 320ms 重测路径不变）

### Task 9: 图标扩充 + 空状态升级 + 振动收编（P2 收口）

**Files:**
- Modify: `app/src/components/Icon.vue`、`app/src/pages/roles/index.vue`、`app/src/pages/week/index.vue`、`app/src/composables/useCelebration.ts`

**Steps:**

- [x] **Step 9.1: Icon.vue `ICON_INNER` 表新增三枚**（保持 stroke 2 / round 风格）：

```ts
  // 垃圾桶（删除）
  trash:
    '<path d="M4 7h16M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2m3 0-1 13a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8L6 7"/>',
  // 同心圆靶（长期目标）
  target:
    '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  // 罗盘（品牌位）
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z"/>',
```

- [x] **Step 9.2: roles 页删除链接加图标 + 目标行前缀**——删除链接 `<text class="m3-link m3-link--error">删除</text>` 改为：

```html
<view class="m3-link m3-link--error" @tap="confirmDelete(role.id, role.name)">
  <Icon name="trash" :size="28" />
  <text>删除</text>
</view>
```

目标行前缀（`role.goal` 与空态都可）：`.role-card__goal` 前加 `<Icon name="target" :size="24" />`（外层包一行 flex）

- [x] **Step 9.3: week 页无角色空态升级**（替换现有 `.empty` 纯文字块）：

```html
    <view v-if="!store.sortedRoles.value.length" class="empty">
      <view class="empty__icon"><Icon name="compass" :size="72" /></view>
      <text class="empty__title">还没有角色</text>
      <text class="empty__text">先添加角色，再回来规划本周要务</text>
      <text class="empty__cta m3-btn-tonal" @tap="goRoles">去添加角色</text>
    </view>
```

```ts
function goRoles() {
  uni.switchTab({ url: '/pages/roles/index' })
}
```

```css
.empty {
  text-align: center;
  padding: var(--md-spacing-2xl) var(--md-spacing-lg);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--md-spacing-sm);
}
.empty__icon { color: var(--md-color-outline-variant); }
.empty__title {
  font-size: var(--md-type-title-medium);
  font-weight: 600;
  color: var(--md-color-on-surface);
}
.empty__text {
  font-size: var(--md-type-body-medium);
  color: var(--md-color-on-surface-variant);
}
.empty__cta { margin-top: var(--md-spacing-sm); }
```

- [x] **Step 9.4: 振动收编进唯一庆祝时刻**（单点，两页 onComplete 无需改）——`useCelebration.ts` 的 `playBurst` 函数体首行加：

```ts
  // #ifdef APP-PLUS
  uni.vibrateShort({ type: 'light' } as UniApp.VibrateShortOptions)
  // #endif
```

- [ ] **Step 9.5: 验证**：type-check 通过；dev:h5 空态/图标/角色页视觉；振动为 APP 端专属，H5 不生效（条件编译），真机验证列入 Task 10

### Task 10: 端到端验证清单

- [x] **Step 10.1: `cd app && npm run type-check` 全绿**
- [ ] **Step 10.2: `npm run dev:h5` 手动过检**（浅色 + 系统深色各一遍）：
  - 本周页：罗盘渲染/填充/图例一致；点扇区滚动定位 + 高亮；勾选 → 扇区即时更新 + 粒子 + toast；空态虚线环；七天坞单行↔展开；拖拽要务到某天 toast 可撤销
  - 今日页：收集箱拖入/拖出时段；空槽拖拽态虚线；"现在"线
  - 角色页：三处 toast 均为自绘样式；删除图标；目标行靶图标
  - 导航栏/tabBar 与内容区无色差
- [x] **Step 10.3: APP 真机待验项清单**（H5 无法覆盖，打包前记入 issue）：conic-gradient + radial mask 渲染；虚线圆（异常则按 Task 6 注释降级实线）；`uni.vibrateShort` 触觉；七天坞改版后 `measureRows` 拖拽测量；`e.changedTouches` 坐标系在 APP 端 tap 事件的取值

## Self-Review 结论

- **Spec 覆盖**：调研产出的全部优化点（罗盘缺位/层次/一致性/暗色/图标/空态/微交互/无障碍）均有任务承接；首启三步引导卡评估后**推迟**（罗盘空态 + 角色卡空态 + CTA 已覆盖引导职责，独立卡片冗余）；tabBar PNG 与 Icon.vue 双体系合并**明确推迟**（平台决定双轨，合并无收益 churn）
- **占位符扫描**：无 TBD/TODO；所有代码步骤含完整代码
- **类型一致性**：`CompassStat` 字段（id/name/done/total/color）与 week 页 `compassStats` 映射一致；`sectorTap(id)` 与 `scrollToRole(roleId)` 签名一致；`slot-role-{id}` 锚点复用现有拖拽测量 id，无新增 id 协议
