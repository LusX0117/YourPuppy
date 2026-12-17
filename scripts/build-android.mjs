// 构建 Android 发布包。两个包共用源码，只切换品牌/包名/签名。
//
// 官方包：
//   PUPPY_API_BASE=https://puppy.example.com PUPPY_CLIENT_KEY=... node scripts/build-android.mjs official
// 空白包：
//   node scripts/build-android.mjs yourpuppy
//
// 可选：PUPPY_VERSION_CODE=18 PUPPY_VERSION_NAME=2.0.1.a PUPPY_KEYSTORE_PROPERTIES=...
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const flavor = process.argv[2] === 'yourpuppy' ? 'yourpuppy' : 'official';
const isOpen = flavor === 'yourpuppy';
const root = process.cwd();
const androidDir = path.join(root, 'android');
const buildVersionCode = process.env.PUPPY_VERSION_CODE ?? '21';
const buildVersionName = process.env.PUPPY_VERSION_NAME ?? (isOpen ? '2.0.4.b' : '2.0.4.a');

function run(command, args, extraEnv = {}, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} 失败，退出码 ${result.status}`);
  }
}

const env = {
  ...process.env,
  CAP_BUILD: '1',
  PUPPY_FLAVOR: flavor,
  VITE_SOURCE_URL:
    process.env.PUPPY_SOURCE_URL || 'https://github.com/YiDiandianBL/YourPuppy',
  VITE_APP_FLAVOR: flavor,
  VITE_APP_VERSION: buildVersionName,
  VITE_APP_PACKAGE: isOpen ? 'com.yourpuppy.app' : 'com.puppy.app',
};

const signingInput = process.env.PUPPY_KEYSTORE_PROPERTIES || 'android/keystore.properties';
let signingPath = path.isAbsolute(signingInput)
  ? signingInput
  : path.resolve(root, signingInput);
if (!fs.existsSync(signingPath)) {
  const fromAndroid = path.resolve(androidDir, signingInput);
  if (fs.existsSync(fromAndroid)) signingPath = fromAndroid;
}
if (!fs.existsSync(signingPath)) {
  throw new Error(`缺少签名配置：${signingPath}。请设置 PUPPY_KEYSTORE_PROPERTIES，或放到 android/keystore.properties`);
}
env.PUPPY_KEYSTORE_PROPERTIES = signingPath;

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

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const gradle = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';

console.log(`\n▶ 构建 ${isOpen ? 'YourPuppy 空白包' : 'Puppy 官方包'} (${flavor})\n`);
run(npm, ['run', 'build'], env);

if (isOpen) {
  const indexPath = path.join(root, 'dist', 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8').replace('<title>Puppy</title>', '<title>YourPuppy</title>');
  fs.writeFileSync(indexPath, html);
}

run(npx, ['cap', 'sync', 'android'], env);

const gradleArgs = [
  'assembleRelease',
  `-PpuppyFlavor=${flavor}`,
  `-PpuppyVersionCode=${buildVersionCode}`,
  `-PpuppyVersionName=${buildVersionName}`,
];
run(gradle, gradleArgs, { ...env, JAVA_HOME: process.env.JAVA_HOME ?? '' }, androidDir);

const apk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(apk)) throw new Error(`没有找到构建产物：${apk}`);
const outDir = path.join(root, 'release');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${isOpen ? 'YourPuppy' : 'Puppy'}-v${buildVersionName}.apk`);
fs.copyFileSync(apk, out);
const hash = crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex').toUpperCase();
const size = fs.statSync(out).size;
console.log(`\n✓ ${out}`);
console.log(`  SHA-256: ${hash}`);
console.log(`  大小: ${size} 字节\n`);

// 空白包的版本清单：App 从这里检查更新，APK 放在同版本 Release 里。
if (isOpen) {
  const latest = {
    versionCode: Number(buildVersionCode),
    versionName: buildVersionName,
    minVersionCode: Number(process.env.PUPPY_MIN_VERSION_CODE ?? '16'),
    notes: process.env.PUPPY_RELEASE_NOTES ?? '新增票券待使用/已使用/已取消与撕票动画；商店支持库存和每人限兑；网络失败可重试；界面更可爱、更接近原生。',
    size,
    url: `https://github.com/YiDiandianBL/YourPuppy/releases/download/v${buildVersionName}/YourPuppy-v${buildVersionName}.apk`,
  };
  fs.writeFileSync(path.join(root, 'latest.json'), `${JSON.stringify(latest, null, 2)}\n`);
  console.log(`✓ latest.json（${latest.versionName} / ${latest.versionCode}）\n`);
}
