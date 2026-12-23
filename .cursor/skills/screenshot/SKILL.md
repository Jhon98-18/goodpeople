---
name: screenshot
description: >-
  Captures complete Weekly Compass H5 phone screenshots. Use when the user says
  截图, 截个图, 完整截图, screenshot, 把页面截图, or asks to screenshot 本周/今日/角色.
---

# 周罗盘截图

用户说截图时立刻执行，不要先问方案。默认拍 **本周 / 今日 / 角色** 三页的完整手机长图。

用户点名某一页或某一屏时，只拍被点名的页面。用户说「当前页」时拍当前浏览器页。

## 立刻做

1. 确认 H5：请求 `http://localhost:5173/`。未启动则在 `app/` 后台跑 `npm run dev:h5`，等到 200。不要停掉已在跑的 H5。
2. 用 Cursor 浏览器打开页面，锁定 tab。每次导航后重设手机视口：

```text
Emulation.setDeviceMetricsOverride
width 390, height 844, deviceScaleFactor 2, mobile true
```

3. 页面地址：
   - 本周 `http://localhost:5173/#/pages/week/index`
   - 今日 `http://localhost:5173/#/pages/today/index`
   - 角色 `http://localhost:5173/#/pages/roles/index`
4. 等约 800ms，读滚动指标：

```js
const sc = document.querySelector('.uni-scroll-view.uni-scroll-view-scrollbar-hidden')
({ sh: sc.scrollHeight, ch: sc.clientHeight, st: sc.scrollTop })
```

5. `fullPage` 截不到 uni-app 内部 `scroll-view`。`sh > ch` 时必须分段滚动再拼接：
   - 第 1 帧 `scrollTop = 0`
   - 之后每次增加约 `ch - 80`
   - 最后一帧滚到底 `scrollTop = sh`
   - 每帧 `browser_take_screenshot`
6. 用脚本裁切/拼接，不要手写一次性 Python：

在仓库根目录执行：

```powershell
python .cursor/skills/screenshot/scripts/crop_stitch.py --out docs/screenshots/week.png --sh <sh> --frames <f0> <f1> ... --tops 0 <st1> ...
```

单屏页（常见是角色页，`sh <= ch`）只传一帧，脚本会只裁手机区域。

7. 最终文件：
   - `docs/screenshots/week.png`
   - `docs/screenshots/today.png`
   - `docs/screenshots/roles.png`
8. 打开成品图确认：含导航栏和底部 Tab，正文从页头到页尾，没有浏览器外壳。不合格就重拍。
9. 解锁浏览器。回复里给出路径，并展示这三张图。

## 裁切约定

浏览器截图经常是整窗画布，手机内容在左上。脚本默认裁 `780x1688`（390x844 @2x）。若截图像素已经是 `780x1688`，脚本不再裁。

拼接规则：页眉只留一次，内容按 `scrollTop` 贴上，Tab 只留最后一帧。

## 不要做

- 不要把未裁切的浏览器外壳图当成品。
- 不要只交首屏，除非用户明确说只要当前一屏。
- 不要改业务代码来方便截图。
- PowerShell 不要用 heredoc；脚本已放在本技能目录。
