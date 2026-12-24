# 周罗盘一键打 Android APK
# 用法:
#   .\pack-apk.ps1
#   .\pack-apk.ps1 -AppKey "你的DCloud离线AppKey"
# AppKey 优先级: 参数 > ANDROID_APP_KEY > 上次打包清单 > 本项目测试 Key

param(
    [Parameter(Mandatory = $false, Position = 0)]
    [string]$AppKey
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppRoot = Join-Path $RepoRoot "app"
$PackScript = Join-Path $AppRoot "scripts\pack-android.ps1"
$TestAppKey = "5c092550d57bb167c4d399d119c9d32a"

if (-not (Test-Path $PackScript)) {
    Write-Host "未找到打包脚本: $PackScript" -ForegroundColor Red
    exit 1
}

if (-not $AppKey) { $AppKey = $env:ANDROID_APP_KEY }

if (-not $AppKey) {
    $manifest = Join-Path $AppRoot "dist\pack\uni-app-pack-android\app\src\main\AndroidManifest.xml"
    if (Test-Path $manifest) {
        $raw = Get-Content -LiteralPath $manifest -Raw
        if ($raw -match 'android:name="dcloud_appkey"[\s\S]*?android:value="([^"]+)"') {
            $AppKey = $Matches[1]
        }
    }
}

if (-not $AppKey) { $AppKey = $TestAppKey }

Write-Host ">> 使用打包脚本: $PackScript" -ForegroundColor Cyan
if ($AppKey -eq $TestAppKey) {
    Write-Host ">> AppKey: 测试 Key（仅编译安装验证）" -ForegroundColor Yellow
} else {
    Write-Host ">> AppKey: 已提供" -ForegroundColor Cyan
}

Set-Location $AppRoot
& powershell -ExecutionPolicy Bypass -File $PackScript -AppKey $AppKey
exit $LASTEXITCODE
