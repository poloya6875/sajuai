$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   현묵: 초정밀 사주 ROAST — Google Play (.aab) Builder   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location $PSScriptRoot

$propsFile = Join-Path $PSScriptRoot "keystore\sajuai-release.props"
if (-not (Test-Path $propsFile)) {
  Write-Error "Keystore props not found at $propsFile"
  exit 1
}

$props = @{}
Get-Content $propsFile | ForEach-Object {
  if ($_ -match '^([^#=]+)=(.*)$') {
    $props[$Matches[1].Trim()] = $Matches[2].Trim()
  }
}

$env:CI = "1"
Write-Host "[1/3] Running Expo Android Prebuild..." -ForegroundColor Yellow
npx expo prebuild --platform android --clean
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$env:JAVA_HOME = "$env:ProgramFiles\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

Write-Host "[2/3] Building Signed Release Android App Bundle (.aab) & APK (.apk)..." -ForegroundColor Yellow
Push-Location (Join-Path $PSScriptRoot "android")
.\gradlew.bat bundleRelease assembleRelease `
  -PreactNativeArchitectures="arm64-v8a,armeabi-v7a,x86_64" `
  -PMYAPP_UPLOAD_STORE_FILE="$($props['STORE_FILE'])" `
  -PMYAPP_UPLOAD_STORE_PASSWORD="$($props['STORE_PASSWORD'])" `
  -PMYAPP_UPLOAD_KEY_ALIAS="$($props['KEY_ALIAS'])" `
  -PMYAPP_UPLOAD_KEY_PASSWORD="$($props['KEY_PASSWORD'])" `
  --no-daemon
$buildExit = $LASTEXITCODE
Pop-Location

Remove-Item "C:\agy\.cx" -Recurse -Force -ErrorAction SilentlyContinue

if ($buildExit -ne 0) { exit $buildExit }

$aabSrc = Join-Path $PSScriptRoot "android\app\build\outputs\bundle\release\app-release.aab"
$aabDst = Join-Path $PSScriptRoot "hyunmuk-saju-roast.aab"
Copy-Item $aabSrc $aabDst -Force

$apkSrc = Join-Path $PSScriptRoot "android\app\build\outputs\apk\release\app-release.apk"
$apkDst = Join-Path $PSScriptRoot "hyunmuk-saju-roast.apk"
if (Test-Path $apkSrc) {
  Copy-Item $apkSrc $apkDst -Force
}

Write-Host "[3/3] Verifying Release Signature on .aab..." -ForegroundColor Yellow
& "$env:JAVA_HOME\bin\jarsigner.exe" -verify -verbose -certs $aabDst | Select-String "jar verified|CN=HyunMuk"
Get-Item $aabDst, $apkDst | Select-Object FullName, Length, LastWriteTime
