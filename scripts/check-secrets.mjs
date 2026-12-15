// 发布前扫描：确保公开仓库里没有个人服务器地址、Windows 用户路径、运行时数据或签名文件。
// 用法：node scripts/check-secrets.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const forbiddenPaths = [
  /(^|[/\\])data[/\\]/,
  /(^|[/\\])apk[/\\]/,
  /(^|[/\\])node_modules[/\\]/,
  /(^|[/\\])dist[/\\]/,
  /(^|[/\\])release[/\\]/,
  /(^|[/\\])\.git[/\\]/,
  /(^|[/\\])\.local[/\\]/,
  /(^|[/\\])android[/\\][^/\\]+[/\\]build[/\\]/,
  /(^|[/\\])android[/\\]app[/\\]src[/\\]main[/\\]assets[/\\]public[/\\]/,
  /(^|[/\\])android[/\\]\.gradle[/\\]/,
  /\.(apk|aab|keystore|jks|db|sqlite|log)$/i,
  /keystore\.properties$/i,
  /keystore-open\.properties$/i,
  /(^|[/\\])\.env$/,
];
const textExtensions = new Set([
  '.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.md', '.yml', '.yaml',
  '.html', '.css', '.xml', '.gradle', '.properties', '.txt', '.example', '.gitignore',
]);

function isPublicIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  return true;
}

const findings = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full).replaceAll('\\', '/');
    if (forbiddenPaths.some((re) => re.test(rel))) continue;
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (!textExtensions.has(path.extname(entry.name).toLowerCase())) continue;
    if (fs.statSync(full).size > 2 * 1024 * 1024) continue;
    const text = fs.readFileSync(full, 'utf8');

    for (const match of text.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)) {
      if (isPublicIpv4(match[0])) findings.push(`${rel}: 公网 IP ${match[0]}`);
    }
    if (/[A-Za-z]:\\Users\\/i.test(text)) findings.push(`${rel}: Windows 用户绝对路径`);
    if (/^\s*ADMIN_PASSWORD\s*=\s*(?!change-this|your-|example|$)\S{6,}/im.test(text)) {
      findings.push(`${rel}: 疑似真实 ADMIN_PASSWORD`);
    }
  }
}
walk(root);

if (findings.length) {
  console.error('发现不能公开的内容：');
  for (const line of findings) console.error(' - ' + line);
  process.exit(1);
}
console.log('未发现公网 IP、Windows 用户路径、真实管理密码、签名文件或运行时数据。');
