// 一键发布 iOS 自签 IPA：编译 → 归档 → 导出 IPA → 上传到 GitHub Release。
//
//   npm run ios:ipa       # 只生成 IPA，不上传
//   npm run ios:release   # 生成 IPA 并上传到 GitHub Release
//
// 环境变量：
//   DEVELOPMENT_TEAM      签名团队，默认 RNT23D7T97
//   PUPPY_VERSION_NAME    版本号，默认 2.0.4.c
//   PUPPY_TAG             Release tag，默认 v<version>
//   PUPPY_GITHUB_OWNER    Release 仓库 owner，默认 LusX0117
//   PUPPY_GITHUB_REPO     Release 仓库名，默认 YourPuppy
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = process.cwd();
const localOnly = process.argv.includes('--local');
const team = process.env.DEVELOPMENT_TEAM || 'RNT23D7T97';
const versionName = process.env.PUPPY_VERSION_NAME || '2.0.4.c';
const tag = process.env.PUPPY_TAG || `v${versionName}`;
const owner = process.env.PUPPY_GITHUB_OWNER || 'LusX0117';
const repo = process.env.PUPPY_GITHUB_REPO || 'YourPuppy';
const archive = path.join(root, `release/YourPuppy-v${versionName}.xcarchive`);
const exportDir = path.join(root, 'release/ipa');
const exportedIpa = path.join(exportDir, 'App.ipa');
const ipaName = `YourPuppy-v${versionName}.ipa`;
const ipa = path.join(root, 'release', ipaName);
const exportOptions = path.join(root, 'scripts/exportOptions-iphone-development.plist');

function run(command, args, extraEnv = {}, cwd = root) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} 失败，退出码 ${result.status}`);
}

console.log(`\n▶ 发布 iOS IPA：${versionName} / team ${team}\n`);

run('npm', ['run', 'ios:archive'], { DEVELOPMENT_TEAM: team });
if (!fs.existsSync(archive)) throw new Error(`没有找到归档包：${archive}`);

fs.rmSync(exportDir, { recursive: true, force: true });
run('xcodebuild', [
  '-exportArchive',
  '-archivePath', archive,
  '-exportPath', exportDir,
  '-exportOptionsPlist', exportOptions,
  '-allowProvisioningUpdates',
]);
if (!fs.existsSync(exportedIpa)) throw new Error(`导出失败，没有找到 ${exportedIpa}`);

fs.copyFileSync(exportedIpa, ipa);
const bytes = fs.readFileSync(ipa);
const hash = crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();

console.log(`\n✓ IPA：${ipa}`);
console.log(`  SHA-256: ${hash}`);
console.log(`  大小: ${bytes.length} 字节\n`);

if (localOnly) process.exit(0);

// 从 git 凭据里拿 GitHub token，不打印出来。
const credential = spawnSync('git', ['credential', 'fill'], {
  input: 'protocol=https\nhost=github.com\n\n',
  encoding: 'utf8',
});
const token = credential.stdout
  .split('\n')
  .find((line) => line.startsWith('password='))
  ?.slice('password='.length);
if (!token) throw new Error('找不到 GitHub token，请先登录 GitHub 连接器或配置 git credential');

// 用 curl 而不是 node fetch：部分终端的 Node TLS 会被重置，curl 正常。
function api(url, method = 'GET', extraHeaders = {}, body = null, binary = false) {
  const args = [
    '-sS', '--noproxy', '*', '-X', method,
    '-H', `Authorization: Bearer ${token}`,
    '-H', 'Accept: application/vnd.github+json',
    '-H', 'X-GitHub-Api-Version: 2022-11-28',
    '-H', 'User-Agent: yourpuppy-ios-release',
    '-w', '\n%{http_code}',
  ];
  for (const [key, value] of Object.entries(extraHeaders)) args.push('-H', `${key}: ${value}`);
  if (body !== null) {
    args.push(binary ? '--data-binary' : '--data-binary', '@-');
  }
  args.push(url);
  const result = spawnSync('curl', args, { input: body, maxBuffer: 32 * 1024 * 1024, encoding: 'utf8' });
  if (result.error) throw result.error;
  const output = result.stdout ?? '';
  const split = output.lastIndexOf('\n');
  const status = Number(output.slice(split + 1).trim());
  const text = output.slice(0, split);
  if (!status || status >= 400) throw new Error(`GitHub API ${status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

const tagUrl = `https://api.github.com/repos/${owner}/${repo}/releases/tags/${encodeURIComponent(tag)}`;
let release;
try {
  release = await api(tagUrl);
  console.log(`  复用已有 Release：${tag}`);
} catch {
  release = await api(`https://api.github.com/repos/${owner}/${repo}/releases`, 'POST', {
    'Content-Type': 'application/json',
  }, JSON.stringify({
    tag_name: tag,
    name: `YourPuppy iOS ${versionName}`,
    body: [
      `自签名开发版 IPA（Personal Team：${team}）`,
      '',
      `- SHA-256: \`${hash}\``,
      `- 大小：${bytes.length} 字节`,
      '- 安装：用 Xcode 或 AltStore 签名安装，或用 devicectl 安装到已注册设备',
      '',
      '仅用于自托管测试；免费开发者证书签名的 App 有效期 7 天。',
    ].join('\n'),
    draft: false,
    prerelease: true,
  }));
  console.log(`  创建 Release：${tag}`);
}

const assets = await api(`https://api.github.com/repos/${owner}/${repo}/releases/${release.id}/assets`);
const old = assets.find((asset) => asset.name === ipaName);
if (old) {
  await api(`https://api.github.com/repos/${owner}/${repo}/releases/assets/${old.id}`, 'DELETE');
  console.log(`  删除旧资产：${ipaName}`);
}

const uploaded = await api(
  `https://uploads.github.com/repos/${owner}/${repo}/releases/${release.id}/assets?name=${encodeURIComponent(ipaName)}`,
  'POST',
  { 'Content-Type': 'application/octet-stream' },
  bytes,
  true,
);

console.log(`\n✓ 发布完成：${release.html_url}`);
console.log(`  下载地址：${uploaded.browser_download_url}\n`);
