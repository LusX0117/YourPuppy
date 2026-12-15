import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from './app.mjs';
import { openDb, resetDb } from './db.mjs';

const db = openDb(':memory:');
let server;
let base;
let dir;
let apkDir;

const fetchAt = async (path, { token, client = true, method = 'GET', body } = {}) => {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(client ? { 'x-puppy-client': 'test-client' } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const isJson = (response.headers.get('content-type') ?? '').includes('application/json');
  return { status: response.status, text, json: isJson && text ? JSON.parse(text) : null };
};

before(async () => {
  resetDb(db);
  dir = await mkdtemp(join(tmpdir(), 'puppy-access-'));
  await writeFile(join(dir, 'admin.html'), '<!doctype html><title>admin</title>');
  apkDir = await mkdtemp(join(tmpdir(), 'puppy-access-apk-'));
  await writeFile(join(apkDir, 'puppy.apk'), Buffer.from('apk'));
  await writeFile(
    join(apkDir, 'version.json'),
    JSON.stringify({ versionCode: 16, versionName: '2.0.0', minVersionCode: 16 }),
  );
  server = createApp({
    db,
    staticDir: dir,
    apkDir,
    mediaDir: join(dir, 'media'),
    adminPassword: 'admin-test',
    clientKey: 'test-client',
    requireClient: true,
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
  await rm(dir, { recursive: true, force: true });
  await rm(apkDir, { recursive: true, force: true });
});

describe('2.0.0 访问限制', () => {
  it('普通浏览器没有客户端标识时访问接口返回 403', async () => {
    const blocked = await fetchAt('/api/conversations', { client: false });
    assert.equal(blocked.status, 403);
    const ok = await fetchAt('/api/health');
    assert.equal(ok.status, 200);
  });

  it('版本检查和管理员登录保持公开，旧版能收到强制升级信息', async () => {
    const version = await fetchAt('/api/app/version', { client: false });
    assert.equal(version.status, 200);
    assert.equal(version.json.minVersionCode, 16);
    const login = await fetchAt('/api/admin/login', {
      client: false,
      method: 'POST',
      body: { password: 'admin-test' },
    });
    assert.equal(login.status, 200);
  });

  it('用户网页入口已关闭，管理后台仍可打开', async () => {
    const home = await fetchAt('/', { client: false });
    assert.equal(home.status, 404);
    const admin = await fetchAt('/admin', { client: false });
    assert.equal(admin.status, 200);
  });

  it('跨域只放行 App 内嵌页面和管理后台同源，其他网站读不到响应', async () => {
    const evil = await fetch(`${base}/api/health`, { headers: { origin: 'https://evil.example' } });
    assert.equal(evil.status, 200);
    assert.equal(evil.headers.get('access-control-allow-origin'), null);

    const app = await fetch(`${base}/api/health`, { headers: { origin: 'http://localhost' } });
    assert.equal(app.headers.get('access-control-allow-origin'), 'http://localhost');

    const admin = await fetch(`${base}/api/health`, { headers: { origin: base } });
    assert.equal(admin.headers.get('access-control-allow-origin'), base);
  });

  it('媒体文件必须登录且只有所有者能读', async () => {
    const owner = await fetchAt('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'owner_media',
        password: 'secret123',
        nickname: '主人',
        gender: 'female',
        birthDate: '2000-01-01',
        role: 'owner',
        acceptedAgreements: true,
        agreementVersion: '2026-12-14',
      },
    });
    assert.equal(owner.status, 201, owner.text);
    const puppy = await fetchAt('/api/auth/register', {
      method: 'POST',
      body: {
        username: 'puppy_media',
        password: 'secret123',
        nickname: '小狗',
        gender: 'male',
        birthDate: '2000-01-01',
        role: 'puppy',
        acceptedAgreements: true,
        agreementVersion: '2026-12-14',
      },
    });
    assert.equal(puppy.status, 201, puppy.text);

    const media = await server.media.saveDataUrl({
      ownerType: 'message',
      ownerId: 'm1',
      idx: 0,
      dataUrl:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=',
    });
    // 媒体 ownerId 是消息 id，消息不存在，任何登录用户都不应绕过到文件系统；这里验证至少需要登录。
    const anon = await fetchAt(media.url, { client: false });
    assert.equal(anon.status, 403);
    const viewer = await fetchAt(media.url, { token: puppy.json.token });
    assert.ok([403, 404].includes(viewer.status));
  });
});
