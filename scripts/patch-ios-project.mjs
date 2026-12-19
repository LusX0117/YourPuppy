// 把 iOS 原生工程调整成与当前发布包一致：包名、版本、权限、自托管网络访问，
// 并把 App 目录下的自定义 Swift 插件加进 Xcode 编译目标。可重复执行。
//
// 用法：node scripts/patch-ios-project.mjs [--flavor official|yourpuppy]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = process.cwd();
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const flavor = arg('flavor', process.env.PUPPY_FLAVOR === 'official' ? 'official' : 'yourpuppy');
const isOpen = flavor === 'yourpuppy';
const bundleId = arg('bundle-id', isOpen ? 'com.yourpuppy.app' : 'com.puppy.app');
const displayName = arg('display-name', isOpen ? 'YourPuppy' : 'Puppy');
const versionName = arg('version-name', process.env.PUPPY_VERSION_NAME || (isOpen ? '2.0.4.c' : '2.0.4.a'));
const versionCode = arg('version-code', process.env.PUPPY_VERSION_CODE || '22');

const pbxPath = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
const plistPath = path.join(root, 'ios/App/App/Info.plist');
if (!fs.existsSync(pbxPath) || !fs.existsSync(plistPath)) {
  throw new Error('找不到 iOS 工程，请先执行 npx cap add ios');
}

let pbx = fs.readFileSync(pbxPath, 'utf8');
pbx = pbx.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${bundleId};`);
pbx = pbx.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${versionName};`);
pbx = pbx.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${versionCode};`);
const team = process.env.DEVELOPMENT_TEAM || process.env.PUPPY_TEAM_ID || '';
pbx = pbx.replace(/^\s*DEVELOPMENT_TEAM = [^;]+;\n/gm, '');
if (team) {
  pbx = pbx.replace(
    /CODE_SIGN_STYLE = [^;]+;/g,
    (match) => `${match}\n\t\t\t\tDEVELOPMENT_TEAM = ${team};`,
  );
}

const idFor = (name, kind) =>
  crypto.createHash('sha1').update(`puppy-ios:${kind}:${name}`).digest('hex').slice(0, 24).toUpperCase();

function insertBeforeEnd(text, section, line) {
  const begin = `/* Begin ${section} section */`;
  const end = `/* End ${section} section */`;
  const start = text.indexOf(begin);
  const finish = text.indexOf(end, start);
  if (start < 0 || finish < 0) throw new Error(`找不到 pbxproj 分段：${section}`);
  return `${text.slice(0, finish)}\t\t${line}\n${text.slice(finish)}`;
}

const appDir = path.join(root, 'ios/App/App');
const templateFiles = new Set([
  'AppDelegate.swift',
  'SceneDelegate.swift',
  'App.swift',
  'CapacitorView.swift',
]);
const swiftFiles = fs.readdirSync(appDir)
  .filter((name) => name.endsWith('.swift') && !templateFiles.has(name))
  .sort();

for (const file of swiftFiles) {
  const buildId = idFor(file, 'build');
  const refId = idFor(file, 'ref');
  const buildLine = `${buildId} /* ${file} in Sources */ = {isa = PBXBuildFile; fileRef = ${refId} /* ${file} */; };`;
  const refLine = `${refId} /* ${file} */ = {isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ${file}; sourceTree = "<group>"; };`;

  if (!pbx.includes(`/* ${file} in Sources */`)) {
    pbx = insertBeforeEnd(pbx, 'PBXBuildFile', buildLine);
    pbx = insertBeforeEnd(pbx, 'PBXFileReference', refLine);
    pbx = pbx.replace(
      /(\/\* App \*\/ = \{\n\s*isa = PBXGroup;\n\s*children = \(\n)/,
      `$1\t\t\t\t${refId} /* ${file} */,\n`,
    );
    pbx = pbx.replace(
      /(\/\* Begin PBXSourcesBuildPhase section \*\/[\s\S]*?files = \(\n)/,
      `$1\t\t\t\t${buildId} /* ${file} in Sources */,\n`,
    );
  }
}
fs.writeFileSync(pbxPath, pbx);

let plist = fs.readFileSync(plistPath, 'utf8');
plist = plist.replace(
  /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
  `$1${displayName}$2`,
);
plist = plist.replace(/<string>armv7<\/string>/g, '<string>arm64</string>');
plist = plist.replace(
  /(<key>UISupportedInterfaceOrientations<\/key>\s*<array>)[\s\S]*?(<\/array>)/,
  '$1\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t$2',
);

const extraKeys = [
  ['NSAppTransportSecurity', `<dict>
    <key>NSAllowsArbitraryLoads</key>
    <true/>
    <key>NSAllowsLocalNetworking</key>
    <true/>
  </dict>`],
  ['NSPhotoLibraryAddUsageDescription', '<string>用于把聊天中的图片保存到你的相册</string>'],
];
for (const [key, value] of extraKeys) {
  if (plist.includes(`<key>${key}</key>`)) continue;
  const block = `  <key>${key}</key>\n  ${value}\n`;
  plist = plist.replace(/<\/dict>\s*<\/plist>/, `${block}</dict>\n</plist>`);
}
fs.writeFileSync(plistPath, plist);

console.log(`✓ iOS 工程已配置：${bundleId} / ${displayName} / ${versionName} (${versionCode})`);
console.log(`  Swift 插件：${swiftFiles.join(', ') || '无'}`);
