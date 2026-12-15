import { after, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, resetDb } from './db.mjs';
import { createMediaStore } from './media.mjs';

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZQmcAAAAASUVORK5CYII=';

const db = openDb(':memory:');
let dir;
let store;

beforeEach(async () => {
  resetDb(db);
  if (dir) await rm(dir, { recursive: true, force: true });
  dir = await mkdtemp(join(tmpdir(), 'puppy-media-test-'));
  store = createMediaStore({ db, mediaDir: dir });
});

after(async () => {
  db.close();
  if (dir) await rm(dir, { recursive: true, force: true });
});

describe('媒体文件存储', () => {
  it('data URL 保存为原图与缩略图，并可按 id 读回', async () => {
    const media = await store.saveDataUrl({
      ownerType: 'message',
      ownerId: 'm1',
      idx: 0,
      dataUrl: PNG,
    });
    assert.match(media.url, /^\/api\/media\/med_[^/]+\/original$/);
    assert.match(media.thumbUrl, /^\/api\/media\/med_[^/]+\/thumb$/);

    const original = await store.read(media.id, 'original');
    const thumb = await store.read(media.id, 'thumb');
    assert.equal(original?.mime, 'image/png');
    assert.ok(original?.buffer.length);
    assert.equal(thumb?.mime, 'image/webp');
    assert.ok(thumb?.buffer.length);
  });

  it('历史消息里的 data URL 会原地迁移，且可重复执行', async () => {
    db.prepare(
      `INSERT INTO messages (id, conversation_id, sender_id, sender_nickname, text, images, created_at)
       VALUES ('m1', 'c1', 'u1', '小狗', '看图', ?, '2026-12-15T00:00:00.000Z')`,
    ).run(JSON.stringify([PNG]));

    const first = await store.migrateLegacy();
    assert.equal(first.messages, 1);
    assert.equal(first.failed, 0);
    const row = db.prepare('SELECT images, image_thumbs FROM messages WHERE id = ?').get('m1');
    const images = JSON.parse(row.images);
    const thumbs = JSON.parse(row.image_thumbs);
    assert.match(images[0], /^\/api\/media\/.+\/original$/);
    assert.match(thumbs[0], /^\/api\/media\/.+\/thumb$/);

    const second = await store.migrateLegacy();
    assert.equal(second.messages, 0);
  });
});
