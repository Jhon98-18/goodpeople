# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 工作区结构

「周罗盘」（Weekly Compass）工作区 —— 基于《高效能人士的七个习惯》周罗盘方法的 Android 效率工具。

| 路径 | 说明 |
|------|------|
| `app/` | uni-app 项目（Vue 3 + TypeScript + Vite）。**所有开发命令都在此目录下执行**，详细架构见 `app/CLAUDE.md` |
| `docs/design/README.md` | 设计文档索引（UI 均在此目录） |
| `docs/design/design-system.md` | **UI Design System**（Token + 比对清单） |
| `docs/design/tokens/tokens.source.json` | 颜色/字阶唯一事实源；改完后在 `docs/design/tokens` 运行 `node build.mjs` |
| `docs/design/prototype.md` / `prototype.html` | 三页交互与可点选原型 |
| `docs/superpowers/specs/` | 设计规格文档（`2026-07-01-weekly-compass-design.md`，状态 APPROVED），记录 MVP 需求决策与产品定位 |
| `高效效能认识七个法则.xlsx` | 产品复刻的原始 Excel 周罗盘，是功能设计的源头参考 |

注意：本工作区**不是 git 仓库**，没有提交历史可查。

## 常用命令（均在 `app/` 目录执行）

```bash
cd app
npm install          # 安装依赖
npm run dev:h5       # H5 浏览器预览（开发调试首选）
npm run dev:app-android   # Android App 调试
npm run type-check   # vue-tsc 类型检查（无测试框架，以此验证）
npm run build:app-android # 编译 App 资源
npm run pack:android -- -AppKey "..."  # 离线打包 APK（需 Android SDK + Java 17 + DCloud AppKey）
```


