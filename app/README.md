# 周罗盘

基于《高效能人士的七个习惯》周罗盘方法的 Android 效率工具（uni-app）。

## 功能（MVP）

- **角色管理**：自定义角色与长期目标，五色角色色板（色块 + 文字双编码，CVD 友好），每卡显示本周要务数
- **本周要务**：按角色分组规划大石头；回顾卡汇总各角色完成度；「复制到下周」一键继承；长按拖到七天坞即排期、拖到角色组即改归属
- **今日要务**：周历导航 + 虚线收集箱（待分配）+ 8:00–20:00 时段表（空槽可见、现在时间指示线）；任务在收集箱与时段间长按拖拽
- **反馈**：完成任务瞬间的彩纸迸发（全应用唯一装饰动效）+ 带撤销按钮的轻提示
- **深色模式**：Material 3 令牌全量深色 + 原生导航栏/tabBar 跟随系统
- **本地存储**：数据保存在手机，无需登录
- **字体**：正文/标题使用 HarmonyOS Sans SC；日期与时段数字使用 Inter（见 `src/static/fonts/NOTICE.txt`）

## 开发

```bash
cd app
npm install

# H5 预览（浏览器）
npm run dev:h5

# App 调试需 HBuilderX 或 Android Studio 云打包
npm run dev:app-android

# 类型检查（无测试框架，以此验证）
npm run type-check
```

## 打包 Android APK

### 前置条件

1. 安装 [Android SDK](https://developer.android.com/studio)（已有 `Android/Sdk` 即可）
2. 安装 Java 17+
3. 在 [DCloud 开发者中心](https://dev.dcloud.net.cn/) 创建应用，获取 **Android 离线 AppKey**（包名：`com.weeklycompass.app`）

### 一键打包

```powershell
cd app
npm run pack:android -- -AppKey "你的DCloud离线AppKey"
```

或：

```powershell
.\scripts\pack-android.ps1 -AppKey "你的DCloud离线AppKey"
```

输出：`dist/apk/weekly-compass-0.1.0.apk`

### 安装到手机

```bash
adb install -r dist/apk/weekly-compass-0.1.0.apk
```

### 说明

- 当前 APK 使用测试 AppKey 可完成编译，但**正式运行必须替换为真实 AppKey**
- 签名证书：`android-release.jks`（密码 `weekly123`，仅供开发测试）
- 也可用 HBuilderX 云打包：导入 `app` 目录 → 发行 → 原生 App-云打包

### 旧方式（HBuilderX）

1. 安装 [HBuilderX](https://www.dcloud.io/hbuilderx.html)
2. 导入 `app` 目录
3. 发行 → 原生 App-云打包 → Android

## 项目结构

```
app/src/
├── pages/
│   ├── week/                 # 本周要务（回顾卡/角色分组/复制 chip/七天坞排期）
│   ├── today/                # 今日（周历/收集箱/时段表/现在指示线）
│   └── roles/                # 角色管理（色板/目标/本周任务数/新增卡）
├── components/
│   ├── TaskCard.vue          # 共享任务卡（勾选/行内编辑/角色双编码/日期标签）
│   ├── WeekCalendar.vue      # 周历条
│   ├── WeekNav.vue           # 周导航箭头
│   ├── DragOverlayHost.vue   # 拖拽浮层宿主
│   ├── DragGhost.vue         # 拖拽浮层（primary/secondary-container）
│   ├── ToastHost.vue         # 轻提示（含撤销按钮）
│   └── CelebrationBurst.vue  # 完成任务的彩纸迸发
├── composables/
│   ├── useStore.ts           # 全局 store（角色/周要务/每日任务 + 快照撤销）
│   ├── useTaskDrag.ts        # 长按拖拽（280ms 触发，schedule/weekDays 两种投放区）
│   ├── useDragOverlay.ts     # 拖拽浮层状态（模块级单例）
│   ├── useToast.ts           # Toast 状态（模块级单例）
│   ├── useCelebration.ts     # 庆祝动画状态（模块级单例）
│   └── usePageHeight.ts      # 页面高度测量
├── services/
│   └── storage.ts            # uni.storage 读写 + colorIndex 迁移
├── styles/
│   ├── tokens.css            # 设计令牌生成物（颜色事实源）
│   └── theme.css             # rpx 尺寸、字体与共享组件样式
├── utils/
│   ├── date.ts               # 周起始/格式化/ID
│   ├── timeSlots.ts          # 8–20 时段常量
│   └── raf.ts                # 帧调度（App 端 setTimeout 兜底）
└── theme.json                # 原生导航栏/tabBar 浅/深色（pages.json darkmode 引用）
```

## 后续版本

- v1.1：8:00–20:00 时间块
- v1.2：不断更新（身体/智力/精神）
- v2.0：云同步、模板库
