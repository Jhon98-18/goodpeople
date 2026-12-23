---
name: pack-android
description: >-
  为周罗盘 uni-app 打 Android 离线 APK。用户说「打包」「打个包」「出包」「打 APK」
  「pack」「pack android」时必须立刻执行，不要先问方案或只解释步骤。
---

# 打包周罗盘 APK

默认产物是 Android APK。不要改成 H5，除非用户明确说 H5 / 网页包。

## 执行

工作目录：`app/`（相对仓库根）。只跑已有脚本，不要手写 Gradle 或重写打包步骤。

1. 解析 AppKey，优先级：
   - 用户本次给出的 Key
   - 环境变量 `ANDROID_APP_KEY`
   - `app/dist/pack/uni-app-pack-android/app/src/main/AndroidManifest.xml` 里的 `dcloud_appkey`
   - 本项目测试 Key：`5c092550d57bb167c4d399d119c9d32a`
2. 有 Key 就直接打包，不要再向用户确认：

```powershell
npm run pack:android -- -AppKey "<key>"
```

3. 命令耗时常超过数分钟。后台启动，等到输出出现 `打包成功` 或非零退出。不要停掉已在跑的 `dev:h5`。
4. 成功后只报告：
   - 路径：`app/dist/apk/weekly-compass-0.1.0.apk`
   - 大小（MB）
   - 使用的是测试 AppKey 还是用户提供的 Key

失败时贴脚本报错的最后一段，不要换一套打包方式重试，除非缺 Android SDK 或 Java 17。

## 不要做

- 不要改 `pack.config.yml`、签名或 `scripts/pack-android.ps1`，除非打包因这些文件失败。
- 不要提交 APK、`dist/`、`.gradle-home/`。
- 测试 Key 只能编译安装验证。用户要正式上架时，改用他们在 dev.dcloud.net.cn 申请的 Key（包名 `com.weeklycompass.app`）。
