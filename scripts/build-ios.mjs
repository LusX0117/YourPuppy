// iOS 构建入口。两个包共用源码，只切换品牌/包名/版本。
//
// 1) 只生成并同步 Xcode 工程（需要 Node >= 24 的 Capacitor CLI，脚本会自动借用 npx node@24）：
//    node scripts/build-ios.mjs sync
// 2) 打模拟器包（不需要开发者账号）：
//    node scripts/build-ios.mjs simulator
// 3) 打归档包（有开发者账号时设置 DEVELOPMENT_TEAM 等环境变量）：
//    DEVELOPMENT_TEAM=XXXXXXXXXX node scripts/build-ios.mjs archive
//
// 可选：PUPPY_VERSION_CODE=21 PUPPY_VERSION_NAME=2.0.4.b PUPPY_API_BASE=... PUPPY_CLIENT_KEY=...
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mode = ['sync', 'simulator', 'archive'].includes(process.argv[2]) ? process.argv[2] : 'sync';
const flavor = process.env.PUPPY_FLAVOR === 'official' ? 'official' : 'yourpuppy';
const isOpen = flavor === 'yourpuppy';
const versionName = process.env.PUPPY_VERSION_NAME ?? (isOpen ? '2.0.4.b' : '2.0.4.a');
const versionCode = process.env.PUPPY_VERSION_CODE ?? '21';
const bundleId = isOpen ? 'com.yourpuppy.app' : 'com.puppy.app';
const displayName = isOpen ? 'YourPuppy' : 'Puppy';

function run(command, args, extraEnv = {}, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
    shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} 失败，退出码 ${result.status}`);
}

const env = {
  ...process.env,
  CAP_BUILD: '1',
  PUPPY_FLAVOR: flavor,
  VITE_SOURCE_URL: process.env.PUPPY_SOURCE_URL || 'https://github.com/YiDiandianBL/YourPuppy',
  VITE_APP_FLAVOR: flavor,
  VITE_APP_VERSION: versionName,
  VITE_APP_PACKAGE: bundleId,
  PUPPY_VERSION_NAME: versionName,
  PUPPY_VERSION_CODE: versionCode,
};

if (isOpen) {
  delete env.VITE_API_BASE;
  delete env.VITE_CLIENT_KEY;
  env.VITE_SELFHOST = '1';
} else {
  if (!process.env.PUPPY_API_BASE) {
    throw new Error('官方包必须设置 PUPPY_API_BASE，例如 https://puppy.example.com');
  }
  env.VITE_API_BASE = process.env.PUPPY_API_BASE;
  env.VITE_CLIENT_KEY = process.env.PUPPY_CLIENT_KEY ?? '';
  delete env.VITE_SELFHOST;
}
delete env.VITE_FEEDBACK_URL;
delete env.VITE_FEEDBACK_KEY;

console.log(`\n▶ 构建 iOS ${isOpen ? 'YourPuppy 空白包' : 'Puppy 官方包'} (${flavor} / ${versionName})\n`);

// 普通 vite build 会产出 dist/client 和 dist/output*， Capacitor 只需要 dist 根目录的标准产物
fs.rmSync(path.join(root, 'dist'), { recursive: true, force: true });
run('npm', ['run', 'build'], env);

if (isOpen) {
  const indexPath = path.join(root, 'dist/index.html');
  fs.writeFileSync(
    indexPath,
    fs.readFileSync(indexPath, 'utf8').replace('<title>Puppy</title>', `<title>${displayName}</title>`),
  );
}

run(process.execPath, [
  path.join(root, 'scripts/patch-ios-project.mjs'),
  '--flavor', flavor,
  '--version-name', versionName,
  '--version-code', versionCode,
], env);

// Capacitor 9 的 CLI 要求 Node >= 24；本机版本不够时临时借用 npx 下载的 Node 24。
const capBin = path.join(root, 'node_modules/@capacitor/cli/bin/capacitor');
const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor >= 24) {
  run(process.execPath, [capBin, 'sync', 'ios'], env);
} else {
  console.log(`  当前 Node ${process.versions.node}，Capacitor CLI 借用 Node 24 执行`);
  run('npx', ['--yes', 'node@24', capBin, 'sync', 'ios'], env);
}

// 应用内的自定义 Swift 插件不在 npm 包里，Capacitor CLI 不会写进 packageClassList。
const configPath = path.join(root, 'ios/App/App/capacitor.config.json');
const nativeConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
nativeConfig.packageClassList = [...new Set([...(nativeConfig.packageClassList ?? []), 'PuppyMediaPlugin'])];
fs.writeFileSync(configPath, `${JSON.stringify(nativeConfig, null, 2)}\n`);

if (mode === 'sync') {
  console.log(`\n✓ Web 资源已同步到 Xcode 工程：ios/App/App.xcodeproj\n`);
  process.exit(0);
}

const xcode = spawnSync('xcodebuild', ['-version'], { stdio: 'ignore' });
if (xcode.status !== 0) {
  throw new Error('没有找到可用的 Xcode，请在 App Store 安装 Xcode 后重试');
}

const project = path.join(root, 'ios/App/App.xcodeproj');
const derivedData = path.join(root, 'ios/App/build');
// 在受限终端里，SwiftPM 自己的沙箱会和外层沙箱冲突；显式关掉 Xcode 的清单/插件沙箱即可编译。
const sandboxFlags = [
  '-IDEPackageSupportDisableManifestSandbox=1',
  '-IDEPackageSupportDisablePluginExecutionSandbox=1',
  'OTHER_SWIFT_FLAGS=$(inherited) -disable-sandbox',
];

if (mode === 'simulator') {
  run('xcodebuild', [
    '-project', project,
    '-scheme', 'App',
    '-configuration', 'Debug',
    '-sdk', 'iphonesimulator',
    '-destination', 'generic/platform=iOS Simulator',
    '-derivedDataPath', derivedData,
    ...sandboxFlags,
    'CODE_SIGNING_ALLOWED=NO',
    'build',
  ], env);
  const app = path.join(derivedData, 'Build/Products/Debug-iphonesimulator/App.app');
  console.log(`\n✓ 模拟器包：${app}\n`);
} else {
  const outDir = path.join(root, 'release');
  fs.mkdirSync(outDir, { recursive: true });
  const archive = path.join(outDir, `${displayName}-v${versionName}.xcarchive`);
  const team = process.env.DEVELOPMENT_TEAM || process.env.PUPPY_TEAM_ID;
  const signingArgs = team
    ? [`DEVELOPMENT_TEAM=${team}`, 'CODE_SIGN_STYLE=Automatic', '-allowProvisioningUpdates']
    : ['CODE_SIGNING_ALLOWED=NO'];
  run('xcodebuild', [
    '-project', project,
    '-scheme', 'App',
    '-configuration', 'Release',
    '-destination', 'generic/platform=iOS',
    '-archivePath', archive,
    ...sandboxFlags,
    ...signingArgs,
    'archive',
  ], env);
  console.log(`\n✓ 归档包：${archive}`);
  if (!team) console.log('  未配置 DEVELOPMENT_TEAM，归档未签名；要上架请在 Xcode 中配置签名后重新 Archive。\n');
}
