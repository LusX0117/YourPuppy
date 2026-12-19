# iOS 版构建说明

本仓库是基于 [YiDiandianBL/YourPuppy](https://github.com/YiDiandianBL/YourPuppy) 的 iOS 二次开发分支。`ios/` 是 Capacitor 9 生成的原生 Xcode 工程，与上游 Android 共用 `src/` 的全部界面代码，另加 iOS 原生插件、自签 IPA 发布和 SideStore 源。

## 环境

- macOS + Xcode（App Store 安装，装完执行一次 `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`）
- Node.js 24+：Capacitor 9 的 CLI 要求。本机是 Node 22 也没关系，构建脚本会自动用 `npx node@24` 跑 CLI
- 只在模拟器上跑不需要开发者账号；真机、TestFlight、上架需要 Apple Developer 账号

依赖通过 SPM 引用 `node_modules/@capacitor/ios`，所以构建前必须执行过 `npm install`，且不要删除 `node_modules`。

应用内的 `PuppyMediaPlugin.swift` 是自定义原生插件，需要写进 `capacitor.config.json` 的 `packageClassList` 才会被加载。请用 `npm run ios:sync`（脚本会自动登记），不要直接只跑 `npx cap sync ios`。

## 快速开始

```bash
npm install
npm run ios:sync       # 构建前端 → 打品牌补丁 → cap sync ios
npx cap open ios       # 用 Xcode 打开工程
```

在 Xcode 里选 `App` scheme 和一台模拟器，点 Run 即可。首次打开会花几分钟解析 SPM 依赖。

不想开 Xcode 也可以：

```bash
npm run ios:simulator  # 生成 ios/App/build/Build/Products/Debug-iphonesimulator/App.app
```

## 打包与签名

```bash
DEVELOPMENT_TEAM=你的TeamID npm run ios:archive
```

产物是 `release/YourPuppy-v2.0.4.c.xcarchive`。在 Xcode Organizer 里选择 *Distribute App* 可以导出 Development / Ad Hoc / App Store 包；命令行导出可以用：

```bash
xcodebuild -exportArchive -archivePath release/YourPuppy-v2.0.4.c.xcarchive \
  -exportOptionsPlist exportOptions.plist -exportPath release/export
```

未设置 `DEVELOPMENT_TEAM` 时脚本会以 `CODE_SIGNING_ALLOWED=NO` 归档，仅用于检查编译，不能安装到真机。

## 自动打包与发布

```bash
npm run ios:ipa       # 只生成自签 IPA：release/YourPuppy-v2.0.4.c.ipa
npm run ios:release   # 生成 IPA 并上传到 GitHub Release（v2.0.4.c）
```

脚本 `scripts/release-ios.mjs` 会依次完成：构建前端 → 同步 Xcode 工程 → 用团队签名 Archive → 导出 development IPA → 计算 SHA-256 → 创建或复用 GitHub Release → 上传同名资产（重复执行会覆盖旧资产）。

签名团队默认 `RNT23D7T97`，导出配置在 `scripts/exportOptions-iphone-development.plist`，GitHub 仓库默认 `LusX0117/YourPuppy`，都可用环境变量覆盖：

```bash
DEVELOPMENT_TEAM=你的TeamID PUPPY_GITHUB_OWNER=你的账号 PUPPY_GITHUB_REPO=仓库名 npm run ios:release
```

上传使用本机 `git credential` 里的 GitHub token，不会打印出来。免费开发者证书签的 IPA 只能装到该团队已注册的设备上，且 7 天有效。

## SideStore 源

仓库里的 `sidestore/source.json` 是一个 SideStore 源，添加地址：

```
https://raw.githubusercontent.com/LusX0117/YourPuppy/main/sidestore/source.json
```

在 SideStore 里选 **Sources → Add Source**，粘贴上面的地址即可看到 YourPuppy 并安装。源指向 GitHub Release 里的自签 IPA；每次发新版，更新 `source.json` 的版本、日期、大小和下载地址即可。

## 品牌与版本

`scripts/patch-ios-project.mjs` 负责把下面的值写进 Xcode 工程，重复执行不会重复添加：

| 项 | 空白包（yourpuppy） | 官方包（official） |
| --- | --- | --- |
| Bundle ID | `com.yourpuppy.app` | `com.puppy.app` |
| 显示名 | YourPuppy | Puppy |
| 版本 | `2.0.4.c` | `2.0.4.a` |
| Build | 21 | 21 |

需要覆盖时用环境变量：

```bash
PUPPY_VERSION_NAME=2.0.5 PUPPY_VERSION_CODE=22 npm run ios:sync
PUPPY_FLAVOR=official PUPPY_API_BASE=https://puppy.example.com npm run ios:sync
```

图标来自 `resources/icon-1024.png`，启动图由 `resources/icon-round-1024.png` 加暖色背景生成；替换后重新放进 `Assets.xcassets` 即可。

## 与安卓版的差异

- **消息**：iOS 没有安卓那种前台常驻服务，登录后的消息继续靠页面轮询刷新。通知与后台设置卡片在 iOS 上不显示。
- **更新**：iOS 不下载 APK，应用内更新检查在 iOS 上关闭；发布走 App Store / TestFlight。
- **返回手势**：`PuppyBridgeViewController` 打开了 WKWebView 的侧滑返回，与安卓返回行为一致。
- **外链**：页面里的 `target="_blank"` 在原生环境下由 `@capacitor/browser` 用 `SFSafariViewController` 打开，不会把 App 内页面顶掉。
- **保存图片**：`PuppyMediaPlugin.swift` 把图片写入系统相册，首次会申请「仅添加」权限。
- **状态栏**：iOS 只设置深色样式，背景色沿用页面本身的暖色。

## 自托管网络配置

App 内填的服务器地址可以是 `http://IP:23872`，因此 `Info.plist` 里配置了：

```xml
<key>NSAppTransportSecurity</key>
<dict>
  <key>NSAllowsArbitraryLoads</key>
  <true/>
  <key>NSAllowsLocalNetworking</key>
  <true/>
</dict>
```

提交 App Store 时需要在审核备注里说明：应用连接用户自己部署的服务器，地址可能是局域网 IP 或 HTTP。生产环境仍建议套 HTTPS，iOS 对自签名证书同样会拒绝。

## 常见问题

- **`The Capacitor CLI requires NodeJS >= 24`**：用 `npm run ios:sync` 或 `npx --yes node@24 ./node_modules/@capacitor/cli/bin/capacitor <命令>`，不要直接 `npx cap`。
- **Xcode 找不到 Capacitor 包**：确认 `npm install` 成功，`ios/App/CapApp-SPM/Package.swift` 指向 `../../../node_modules/@capacitor/ios`。
- **改了前端但界面没变**：先跑 `npm run ios:sync`，再重新 Build；Xcode 有时会缓存，Product → Clean Build Folder。
- **`sandbox_apply: Operation not permitted`**：这是外层沙箱（某些自动化/受限终端）里再启动 SwiftPM 沙箱导致的，不是工程问题。换普通终端执行，或直接用 Xcode 打开 `ios/App/App.xcodeproj` 点 Run。
- **状态栏或刘海遮挡**：页面已用 `env(safe-area-inset-*)`，启动图用 `viewport-fit=cover`；不要关掉 `index.html` 里的 viewport 设置。
