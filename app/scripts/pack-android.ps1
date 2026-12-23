# PowerShell: uni-app Android 离线打包
# 用法: .\scripts\pack-android.ps1 -AppKey "你的DCloud离线AppKey"

param(
    [Parameter(Mandatory = $false, Position = 0)]
    [string]$AppKey = $env:ANDROID_APP_KEY
)

$ErrorActionPreference = "Stop"
$AppRoot = Split-Path -Parent $PSScriptRoot
Set-Location $AppRoot
$utf8 = New-Object System.Text.UTF8Encoding $false
function Set-Utf8File([string]$Path, [string]$Value) {
    [System.IO.File]::WriteAllText($Path, $Value, $utf8)
}

$env:ANDROID_HOME = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA "Android\Sdk" }
# 工程路径含中文时，Gradle 无法把 groovy-dsl 临时目录原子改名（AccessDeniedException）
$env:GRADLE_USER_HOME = Join-Path $env:LOCALAPPDATA "weekly-compass-gradle"

if (-not (Test-Path $env:ANDROID_HOME)) {
    Write-Host "未找到 Android SDK，请安装 Android Studio 或设置 ANDROID_HOME" -ForegroundColor Red
    exit 1
}

if (-not $AppKey) {
    Write-Host ""
    Write-Host "缺少 DCloud 离线 AppKey（应用启动必需）" -ForegroundColor Yellow
    Write-Host "1. 打开 https://dev.dcloud.net.cn/ 登录并创建应用"
    Write-Host "2. 应用管理 -> 各平台信息 -> 创建 Android 离线 AppKey"
    Write-Host "3. 包名填写: com.weeklycompass.app"
    Write-Host '4. 运行: .\scripts\pack-android.ps1 -AppKey "你的Key"'
    Write-Host ""
    exit 1
}

if (-not (Test-Path "android-release.jks")) {
    Write-Host ">> 生成签名证书..." -ForegroundColor Cyan
    keytool -genkeypair -v -keystore android-release.jks -keyalg RSA -keysize 2048 -validity 10000 `
        -alias weeklycompass -storepass weekly123 -keypass weekly123 `
        -dname "CN=Weekly Compass, OU=Dev, O=Weekly, L=Beijing, ST=Beijing, C=CN"
}

Write-Host ">> 1/5 编译 App 资源..." -ForegroundColor Cyan
npm run build:app-android
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ">> 2/5 准备打包目录..." -ForegroundColor Cyan
if (Test-Path "dist/build/app-plus") { Remove-Item -Recurse -Force "dist/build/app-plus" }
New-Item -ItemType Directory -Force -Path "dist/build/app-plus" | Out-Null
Copy-Item -Recurse "dist/build/app/*" "dist/build/app-plus/"

Write-Host ">> 3/5 生成 Android 工程..." -ForegroundColor Cyan
npx pack-cli --config pack.config.yml --android.appKey $AppKey
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$packDir = Join-Path $AppRoot "dist\pack\uni-app-pack-android"

# 启动图改为 App 底色米白，去掉模板自带品牌 splash
$splashSrc = Join-Path $PSScriptRoot "android-native\splash-cream.png"
$splashDst = Join-Path $packDir "app\src\main\res\drawable\splash.png"
if (Test-Path $splashSrc) {
    Copy-Item $splashSrc $splashDst -Force
}
$themesXml = Join-Path $packDir "app\src\main\res\values\themes.xml"
if (Test-Path $themesXml) {
    $th = Get-Content $themesXml -Raw
    $th = $th -replace '@color/ime_background', '#FCF9F4'
    Set-Utf8File $themesXml $th
}

# 模板残留 *.art.xml 会被 AGP 7 当成资源，和渲染结果重复
Get-ChildItem -LiteralPath $packDir -Recurse -Filter "*.art.xml" -ErrorAction SilentlyContinue | Remove-Item -Force
Get-ChildItem -LiteralPath $packDir -Recurse -Filter "*.art.*" -ErrorAction SilentlyContinue | Remove-Item -Force

# 用本机 DCloud 5.38 离线 SDK 替换 pack-cli 自带旧运行库（解决编译器/SDK 版本不匹配白屏）
$dcloudSdkRoot = if ($env:DCLOUD_ANDROID_SDK) {
    $env:DCLOUD_ANDROID_SDK
} else {
    "C:\Users\17988\Pictures\5.38\Android-SDK@5.38.82692_20261125\Android-SDK@5.38.82692_20261125"
}
$dcloudLibs = Join-Path $dcloudSdkRoot "HBuilder-Integrate-AS\simpleDemo\libs"
$dcloudAssetsData = Join-Path $dcloudSdkRoot "SDK\assets\data"
if (-not (Test-Path $dcloudLibs)) {
    Write-Host "未找到 DCloud 5.38 SDK libs: $dcloudLibs" -ForegroundColor Red
    Write-Host "请设置环境变量 DCLOUD_ANDROID_SDK 指向解压后的 Android-SDK@5.38 根目录" -ForegroundColor Yellow
    exit 1
}
Write-Host ">> 替换为 DCloud 5.38 运行库..." -ForegroundColor Cyan
$appLibs = Join-Path $packDir "app\libs"
New-Item -ItemType Directory -Force -Path $appLibs | Out-Null
Get-ChildItem -LiteralPath $appLibs -Filter "*.aar" -ErrorAction SilentlyContinue | Remove-Item -Force
Copy-Item (Join-Path $dcloudLibs "*.aar") $appLibs -Force
$assetsData = Join-Path $packDir "app\src\main\assets\data"
New-Item -ItemType Directory -Force -Path $assetsData | Out-Null
if (Test-Path $dcloudAssetsData) {
    Copy-Item (Join-Path $dcloudAssetsData "*") $assetsData -Force
    # 保留本应用 appid，避免被 SDK 示例覆盖
    $controlPath = Join-Path $assetsData "dcloud_control.xml"
    Set-Utf8File $controlPath @"
<hbuilder>
<apps>
    <app appid="__UNI__8B158A8" appver=""/>
</apps>
</hbuilder>
"@
}

Write-Host ">> 4/5 应用 Gradle 补丁..." -ForegroundColor Cyan
Copy-Item "scripts\gradle.properties.template" (Join-Path $packDir "gradle.properties") -Force

# Gradle 8.13 + AGP 8.7.2：满足 5.38 SDK 的 windowOptOutEdgeToEdgeEnforcement / D8
$wrapperProps = Join-Path $packDir "gradle\wrapper\gradle-wrapper.properties"
$wp = Get-Content $wrapperProps -Raw
$localGradleZip = Join-Path $env:USERPROFILE "Downloads\gradle-8.13-bin.zip"
if (Test-Path $localGradleZip) {
    $gradleUrl = ("file:///" + ($localGradleZip -replace '\\', '/'))
} else {
    $gradleUrl = "https://mirrors.cloud.tencent.com/gradle/gradle-8.13-bin.zip"
}
$wp = $wp -replace 'distributionUrl=.*', ("distributionUrl=" + ($gradleUrl -replace ':', '\:'))
Set-Utf8File $wrapperProps $wp

$rootGradle = Join-Path $packDir "build.gradle"
$rg = Get-Content $rootGradle -Raw
$rg = $rg -replace "classpath 'com.android.tools.build:gradle:[^']+'", "classpath 'com.android.tools.build:gradle:8.7.2'"
$rg = $rg -replace "classpath `"com.android.tools.build:gradle:[^`"]+`"", "classpath 'com.android.tools.build:gradle:8.7.2'"
$aliRepos = @"
maven { url 'https://maven.aliyun.com/repository/google' }
        maven { url 'https://maven.aliyun.com/repository/public' }
        google()
"@
$rg = $rg -replace "google\(\)\s*\r?\n\s*jcenter\(\)", $aliRepos
Set-Utf8File $rootGradle $rg

$appGradle = Join-Path $packDir "app\build.gradle"
$content = Get-Content $appGradle -Raw
if ($content -notmatch 'namespace') {
    $content = $content -replace "apply plugin: 'com.android.application'\r?\nandroid \{", "apply plugin: 'com.android.application'`r`nandroid {`r`n    namespace `"com.weeklycompass.app`""
}
# 5.38 SDK 资源需要 compileSdk >= 35；本机有 android-36 / build-tools 36.0.0
$content = $content -replace 'compileSdkVersion\s+\d+', 'compileSdkVersion 36'
if ($content -notmatch 'buildToolsVersion') {
    $content = $content -replace 'compileSdkVersion 36', "compileSdkVersion 36`r`n    buildToolsVersion `"36.0.0`""
} else {
    $content = $content -replace 'buildToolsVersion\s+"[^"]+"', 'buildToolsVersion "36.0.0"'
    $content = $content -replace "buildToolsVersion\s+'[^']+'", "buildToolsVersion '36.0.0'"
}
$content = $content -replace 'minSdkVersion\s+\d+', 'minSdkVersion 21'
$content = $content -replace 'targetSdkVersion\s+\d+', 'targetSdkVersion 33'
if ($content -notmatch 'packagingOptions') {
    $content = $content -replace "aaptOptions \{", @"
packagingOptions {
        jniLibs {
            useLegacyPackaging true
        }
    }
    aaptOptions {
"@
}
Set-Utf8File $appGradle $content

# 本地通知：注入 AlarmReceiver + 开机重排（不依赖 DCloud Push 模块）
$javaDir = Join-Path $packDir "app\src\main\java\com\weeklycompass\app"
New-Item -ItemType Directory -Force -Path $javaDir | Out-Null
$nativeDir = Join-Path $PSScriptRoot "android-native"
Copy-Item (Join-Path $nativeDir "TaskReminderReceiver.java") (Join-Path $javaDir "TaskReminderReceiver.java") -Force
Copy-Item (Join-Path $nativeDir "ReminderAlarms.java") (Join-Path $javaDir "ReminderAlarms.java") -Force
Copy-Item (Join-Path $nativeDir "BootCompletedReceiver.java") (Join-Path $javaDir "BootCompletedReceiver.java") -Force
if ($content -notmatch 'androidx.appcompat:appcompat') {
    $content = $content -replace "(dependencies \{\r?\n)", "`$1    implementation 'androidx.appcompat:appcompat:1.1.0'`r`n"
}
if ($content -notmatch 'androidx.localbroadcastmanager:localbroadcastmanager') {
    $content = $content -replace "(dependencies \{\r?\n)", "`$1    implementation 'androidx.localbroadcastmanager:localbroadcastmanager:1.0.0'`r`n"
}
if ($content -notmatch 'androidx.core:core') {
    $content = $content -replace "(dependencies \{\r?\n)", "`$1    implementation 'androidx.core:core:1.1.0'`r`n"
}
if ($content -notmatch 'androidx.fragment:fragment') {
    $content = $content -replace "(dependencies \{\r?\n)", "`$1    implementation `"androidx.fragment:fragment:1.1.0`"`r`n"
}
# 5.38 Weex 需要 JSON.setDefaultTypeKey；pack-cli 常带 1.1.46.android 会启动即崩
$fastjsonPattern = 'com\.alibaba:fastjson:[^\s''"]+'
if ($content -match $fastjsonPattern) {
    $content = $content -replace $fastjsonPattern, 'com.alibaba:fastjson:1.2.83'
} else {
    $content = $content -replace "(dependencies \{\r?\n)", "`$1    implementation 'com.alibaba:fastjson:1.2.83'`r`n"
}
# HBuilderX 4.44+：缺 webkit 1.5.0 会出现「只有 TabBar，页面白屏」
if ($content -notmatch 'androidx.webkit:webkit') {
    $content = $content -replace "(dependencies \{\r?\n)", "`$1    implementation 'androidx.webkit:webkit:1.5.0'`r`n"
} else {
    $content = $content -replace "androidx.webkit:webkit:[^\s']+", "androidx.webkit:webkit:1.5.0"
}
Set-Utf8File $appGradle $content

# android:exported for Android 12+
$manifest = Join-Path $packDir "app\src\main\AndroidManifest.xml"
$m = Get-Content $manifest -Raw
if ($m -notmatch 'android:extractNativeLibs=') {
    $m = $m -replace '(<application\r?\n)', "`$1        android:extractNativeLibs=`"true`"`n"
}
if ($m -notmatch 'android:name="io.dcloud.PandoraEntry"[\s\S]*?android:exported=') {
    $m = $m -replace '(android:name="io.dcloud.PandoraEntry"\r?\n)(\s+android:configChanges)', "`$1            android:exported=`"true`"`n`$2"
}
if ($m -notmatch 'android:name="io.dcloud.PandoraEntryActivity"[\s\S]*?android:exported=') {
    $m = $m -replace '(android:name="io.dcloud.PandoraEntryActivity"\r?\n)(\s+android:launchMode)', "`$1            android:exported=`"true`"`n`$2"
}
if ($m -notmatch 'TaskReminderReceiver') {
    $receiver = @"
        <receiver
            android:name="com.weeklycompass.app.TaskReminderReceiver"
            android:exported="false"
            android:enabled="true">
            <intent-filter>
                <action android:name="com.weeklycompass.app.TASK_REMIND" />
            </intent-filter>
        </receiver>
"@
    $m = $m -replace '</application>', "$receiver`r`n    </application>"
}
if ($m -notmatch 'BootCompletedReceiver') {
    $boot = @"
        <receiver
            android:name="com.weeklycompass.app.BootCompletedReceiver"
            android:exported="true"
            android:enabled="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.LOCKED_BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>
"@
    $m = $m -replace '</application>', "$boot`r`n    </application>"
}
if ($m -notmatch 'USE_EXACT_ALARM') {
    $m = $m -replace '(</manifest>)', "    <uses-permission android:name=`"android.permission.USE_EXACT_ALARM`"/>`r`n`$1"
}
if ($m -notmatch 'RECEIVE_BOOT_COMPLETED') {
    $m = $m -replace '(</manifest>)', "    <uses-permission android:name=`"android.permission.RECEIVE_BOOT_COMPLETED`"/>`r`n`$1"
}
if ($m -notmatch 'SCHEDULE_EXACT_ALARM') {
    $m = $m -replace '(</manifest>)', "    <uses-permission android:name=`"android.permission.SCHEDULE_EXACT_ALARM`"/>`r`n`$1"
}
Set-Utf8File $manifest $m

$sdkDir = ($env:ANDROID_HOME -replace '\\', '/')
Set-Utf8File (Join-Path $packDir "local.properties") "sdk.dir=$sdkDir"

Write-Host ">> 5/5 Gradle 打包..." -ForegroundColor Cyan
Set-Location $packDir
$gradleBat = Get-ChildItem -Path $env:GRADLE_USER_HOME -Recurse -Filter "gradle.bat" -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match "gradle-8\.13\\bin\\gradle\.bat$" } |
    Select-Object -First 1 -ExpandProperty FullName
if (-not $gradleBat) {
    $gradleBat = Get-ChildItem -Path $env:GRADLE_USER_HOME -Recurse -Filter "gradle.bat" -ErrorAction SilentlyContinue |
        Where-Object { $_.FullName -match "gradle-8\\.[^\\]+\\bin\\gradle\.bat$" } |
        Select-Object -First 1 -ExpandProperty FullName
}
if ($gradleBat) {
    & $gradleBat assembleRelease
} else {
    & .\gradlew.bat assembleRelease
}
if ($LASTEXITCODE -ne 0) { Set-Location $AppRoot; exit $LASTEXITCODE }

$apkSrc = Join-Path $packDir "app\build\outputs\apk\release\app-release.apk"
$apkOut = Join-Path $AppRoot "dist\apk"
New-Item -ItemType Directory -Force -Path $apkOut | Out-Null
$apkDest = Join-Path $apkOut "weekly-compass-0.1.0.apk"
Copy-Item $apkSrc $apkDest -Force

Set-Location $AppRoot
$sizeMB = [math]::Round((Get-Item $apkDest).Length / 1MB, 1)
Write-Host ""
Write-Host ("打包成功! ({0} MB)" -f $sizeMB) -ForegroundColor Green
Write-Host "APK: $apkDest"
Write-Host ""
Write-Host "安装到手机:" -ForegroundColor Cyan
Write-Host ("  adb install -r `"{0}`"" -f $apkDest)
