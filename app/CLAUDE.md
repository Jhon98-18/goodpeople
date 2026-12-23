# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

"周罗盘"（Weekly Compass）— 基于《高效能人士的七个习惯》周罗盘方法的 Android 效率工具。uni-app (Vue 3 + TypeScript + Vite) 单页应用，目标平台为 Android App（也支持 H5 预览）。纯本地存储，无后端。

视觉与比对清单见 `../docs/design/design-system.md`（索引 `../docs/design/README.md`）；颜色只改 `../docs/design/tokens/tokens.source.json`。交互见 `../docs/design/prototype.md`，可点选 `../docs/design/prototype.html`。

## 常用命令

```bash
npm install                        # 安装依赖
npm run dev:h5                     # H5 浏览器预览（开发调试首选）
npm run dev:app-android            # Android App 调试
npm run build:app-android          # 编译 App 资源（打包前步骤）
npm run type-check                 # TypeScript 类型检查（vue-tsc --noEmit，无测试框架，以此验证）
npm run pack:android -- -AppKey "你的Key"  # 一键离线打包 APK → dist/apk/
```

打包输出：`dist/apk/weekly-compass-0.1.0.apk`。打包需要 Android SDK + Java 17 + DCloud 离线 AppKey（在 dev.dcloud.net.cn 创建，包名 `com.weeklycompass.app`）。

## 架构

### 页面结构（底部 TabBar 三页）

| 页面 | 路径 | 功能 |
|------|------|------|
| 本周要务 | `src/pages/week/index.vue` | 周罗盘卡（扇区=角色、径向填充=完成度、中心=周总览；点扇区/图例滚动定位并高亮角色卡）→ 无角色时空态卡（CTA 直达角色页）→ 按角色分组的要务列表（含已排期日期标签、「复制到下周」chip）→ 底部七天坞（单行收起，点标题展开；拖拽时七格网格），长按要务拖到某天即排期、拖到角色组即改归属 |
| 今日要务 | `src/pages/today/index.vue` | 周历导航 + 虚线收集箱（待分配）+ 8:00–20:00 时段表（空槽静默仅显 plus，拖拽时才显虚线投放位；现在时间指示线），任务卡在收集箱/时段之间长按拖拽 |
| 角色管理 | `src/pages/roles/index.vue` | 角色卡（色块 + 名称 + 长期目标（target 图标前缀）+ 本周任务数），编辑/删除（trash 图标），底部虚线「新增角色」卡 |

页面路由和 TabBar 配置在 `src/pages.json`，不要在页面组件中重复定义导航栏。

### 核心数据层

**`src/composables/useStore.ts`** — 全局响应式 store（基于 `reactive` + `computed`），不依赖 Vuex/Pinia。整个应用通过调用 `useStore()` 获取同一份 state 和操作方法。所有修改操作内部调用 `persist()` 同步写入 `uni.storage`。

三种数据模型定义在 `src/types/index.ts`：`Role`（含 `colorIndex`）、`WeeklyTask`（按 `weekKey` 归属）、`DailyTask`（按 `date` + `hour` 归属，`hour=null` 表示待分配；`weeklyTaskId` 关联周要务）。

关键方法：
- `addDailyFromWeekly(weeklyTask, date, hour)` — 周要务排期到某天（生成关联的 daily task，**周要务本身保留**）；同天同要务重复排期返回 null，由调用方 toast 提示。这是「本周→某天」拖拽的排期语义（D2 决策）
- `toggleWeeklyTask(id)` / `toggleDailyTask(id)` — 切换完成态并**返回新的 done 布尔值**，页面用它决定是否触发庆祝动画
- `moveDailyTaskHour(id, hour)` — 拖拽改变 daily task 的时段归属（null = 回收集箱）
- `updateWeeklyTaskRole(id, newRoleId)` — 本周页把要务拖到角色组时调整归属
- `copyWeekTasks(fromWeek, toWeek)` — 「复制到下周」chip 的实现
- `weekDayTags(weeklyTaskId, weekKey)` — 由关联 daily task 的日期算出「周X」标签数组，供任务卡显示
- `roleColorVar(roleId)` — 返回 `var(--md-role-N)` 色令牌字符串（找不到角色时回退主色），任务卡/罗盘图例用它做行内 `--role-color` 注入
- `captureTasks()` / `restoreTasks(snap)` — 深拷贝任务快照，供拖拽等操作的撤销（toast 的撤销按钮恢复到快照）

**`src/services/storage.ts`** — `loadData()` / `saveData()` 封装 `uni.getStorageSync`/`uni.setStorageSync`。首次加载时写入 3 个默认角色（个人/家人/员工，colorIndex 0/1/2）。**迁移逻辑**：旧数据 Role 无 `colorIndex` 时按数组顺序分配未占用的色板索引。`resetToDefault()` 仅在需要清除数据时使用。

### 角色色板（dataviz 规则）

角色色在 `docs/design/tokens/tokens.source.json`，App 通过 `src/styles/tokens.css` 提供 `--md-role-0..4`。`Role.colorIndex` 决定用哪个槽位，**不存色值本身**。

铁律：**颜色永远与文字标签双编码**（色点/色条必伴随角色名文字），正文文字一律用墨色 token，禁止用角色色写正文。

### 反馈组件：Toast 与庆祝（每页挂载）

- `useToast.ts` — 模块级单例状态 + `showToast(msg, { actionText, onAction })`，支持撤销按钮。`ToastHost.vue` 渲染
- `useCelebration.ts` — 模块级单例状态 + `playCelebration(x, y)`，在勾选框坐标处触发彩纸迸发。`CelebrationBurst.vue` 渲染（Canvas 粒子，帧调度走 `utils/raf.ts`）
- **为什么每页挂载而不是挂 `App.vue`**：uni-app 的页面实例相互隔离，`App.vue` 无法可靠承载页面级浮层/坐标定位；故各页面在模板末尾各自挂 `<ToastHost />` + `<CelebrationBurst />`
- 庆祝动画是全应用**唯一**的装饰性动效（完成任务瞬间）；除此之外界面保持安静

### 拖拽系统

`src/composables/useTaskDrag.ts` 是通用长按拖拽 composable，两种投放区模式：

- `zones: 'schedule'` — 用在 `today/index.vue`：收集箱 + 各整点时段（8–20），拖近边缘自动滚动
- `zones: 'weekDays'` — 用在 `week/index.vue`：七天坞 + 各角色组（投放决定排期或改角色）

拖拽流程：`onItemTouchStart` → **长按 280ms** 触发 `startDrag` → 绑定全局 touch/mouse 监听 → `measureRows` 一次性测投放区矩形 → 移动中 RAF 节流匹配 `findDropTarget` → 松手 `finishDrag`（松手前补一次最终检测；无有效目标统一 toast「请拖到目标区域」；daily 任务放回原地等同目标时不触发回调）。

排期语义（重要）：**周要务拖到某天 = 生成该天的关联 daily task，周要务本身不动**（进度按角色周要务统计，排期只影响今日视图和日期标签）；撤销 = 删除该 daily task。**daily 任务在今日页拖动 = 改 hour/回收集箱**。

拖拽浮层走全局 `src/composables/useDragOverlay.ts`：模块级 `shallowRef` 保存位置/标题，与页面响应式状态解耦（避免 ghost 移动触发整页重渲染）。各页面在模板末尾挂载 `<DragOverlayHost />`（内部渲染 `DragGhost.vue`：daily 用 primary-container 底、weekly 用 secondary-container 底 +「本周」角标），`useTaskDrag` 通过 `showDragOverlay` / `moveDragOverlay` / `hideDragOverlay` 驱动。

**重要**：`measureRows` 依赖页面模板中的 `id="slot-{hour}"`、`id="slot-pending"`、`id="slot-day-{index}"`、`id="slot-role-{id}"` 元素，新增投放区需同步更新测量逻辑。测量失败时有按窗口比例估算的应急路径（常量注释标明），测得的 rect 才是权威。

### 工具函数

- `src/utils/date.ts` — 日期核心：`getWeekKey()` 以周一为起始，`getWeekDates()` 返回周一到周日，`shiftWeek()` 按周偏移，`getWeekNumber()` 算 ISO 周数（周四法），`formatWeekRange()` 输出周区间（跨年/非当年自动补年份），`formatDate()` 输出 `YYYY-MM-DD`，`createId()` 生成唯一 ID
- `src/utils/timeSlots.ts` — 时段范围常量（8–20），`getScheduleHours()` 生成数组
- `src/utils/raf.ts` — `scheduleFrame`/`cancelFrame`，App 端无 `requestAnimationFrame` 时用 setTimeout(16ms) 兜底

### 样式与深色模式

- `src/styles/tokens.css` — 由设计令牌生成的颜色与迁移桥。`src/styles/theme.css` — rpx 尺寸、字体和共享组件样式。页面样式优先使用 token，禁止硬编码色值
- 原生层深色：`src/pages.json` 开启 `"darkmode": true` + `"themeLocation": "theme.json"`，导航栏/tabBar 颜色用 `@xxx` 引用 `src/theme.json` 的 light/dark 两套值（浅色 tabSelected #0061A4 / 深色 #9ECAFF）
- `src/App.vue` 是 style-only SFC（只引令牌 + `page` 基础样式），保留空 `<script>export default {}</script>` — vite 要求 SFC 至少有 template 或 script
- `src/composables/usePageHeight.ts` — 读取 `windowHeight` 并在页面 `onShow` 时重测，用于 `scroll-view` 高度计算

### 组件

- `TaskCard.vue` — 共享任务卡（今日收集箱/时段、本周要务三处复用）。纯展示：勾选（完成时 checkbox 弹跳 400ms）、行内编辑标题、色条 + 色点 + 角色名 + 日期标签 pill（双编码）。勾选时用 `createSelectorQuery` 量出 checkbox 中心坐标随 `toggle` 事件抛出，页面用它定位庆祝动画
- `Icon.vue` — 圆角线性图标（24×24 viewBox，stroke 2，round cap/join）：`name` + `size`(rpx) 两个 prop。**实现为 view + CSS mask 承载 data-URI SVG**（APP 平台 vue 模板不渲染任意 `<svg>` 元素，故不能用内联 svg）；mask 只取 alpha，`background-color: currentColor` 使图标颜色跟随上下文 `color`，token 换色与深浅主题自适应。新增图标在组件内 `ICON_INNER` 表中添加路径即可
- `WeekCalendar.vue` — 今日页周历条（双向绑定 `selectedDate`，点格切日期，今天主色药丸）
- `WeekNav.vue` — 本周页时间段卡：圆底箭头翻周 + calendar 锚点（周区间 · ISO 第X周，`getWeekNumber`）+ 七天日期条（纯展示，今天高亮）
- `WeekCompass.vue` — 周罗盘轮盘（week 页首卡）：每角色一个扇区（等角不编码数值，≤5 个）、径向填充=完成度、中心=周总览。**纯 CSS 实现**（APP 端无 svg）：conic-gradient 扇区窗 + radial-gradient mask 三停靠点裁环带；点扇区由透明捕获层 atan2 角度路由 emit `sectorTap(id)`，页面据此滚动定位角色卡
- `DragOverlayHost.vue` / `DragGhost.vue` — 拖拽浮层（见上文）
- `ToastHost.vue` / `CelebrationBurst.vue` — 反馈组件（见上文，每页挂载）

（曾有的 TimeSpirit/Lottie 吉祥物已移除，lottie-web 依赖已从 package.json 删除。）

### 打包链

`scripts/pack-android.ps1` 执行离线打包五步：`build:app-android` → 复制产物 → `pack-cli` 生成 Android 工程 → Gradle 补丁（版本升级 + 国内镜像） → `gradlew assembleRelease`。配置文件 `pack.config.yml` 指定签名证书 `android-release.jks`（仅开发测试用）。

## 注意事项

- uni-app 使用 `rpx` 单位（750rpx = 屏幕宽度），所有尺寸用 rpx
- 样式必须 scoped 或用 BEM 命名，全局样式仅写在 `App.vue` 和 `src/styles/theme.css`（三页共享的页面骨架 `.page-root/.page-scroll/.task-drag/.add-row`、`.m3-role-*` 角色标识行、`.m3-count-pill` 计数徽标）
- `disableScroll: true` 在 `pages.json` 中配置，页面内用 `scroll-view` 自行处理滚动
- 平台条件编译用 `// #ifdef APP-PLUS` / `// #endif`，目前用于拖拽触觉反馈
- uni-app API（`uni.showToast`、`uni.showModal`、`uni.getStorageSync` 等）为全局变量，无需 import
- `@/*` 路径别名映射到 `src/*`
- tabBar 图标有浅/深两套 PNG（`src/static/tab/*.png` / `*-dark.png`），由 `scripts/gen-tab-icons.mjs` 零依赖生成（SDF 光栅化，改几何/颜色后重跑脚本）；pages.json 的 `iconPath` 用 `@tabIconXxx` 引用 theme.json 变量随主题切换。应用内图标一律用 `Icon.vue`，不再生成 PNG
