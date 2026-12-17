import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from './db.mjs';

describe('openDb 兼容老库', () => {
  it('2.0.3 及更早的 redemptions 没有 status 列时也能启动并完成迁移', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'puppy-legacy-'));
    const file = join(dir, 'puppy.db');
    try {
      const legacy = new DatabaseSync(file);
      legacy.exec(`
        CREATE TABLE redemptions (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          item_name TEXT NOT NULL,
          price INTEGER NOT NULL,
          puppy_id TEXT NOT NULL,
          puppy_nickname TEXT NOT NULL,
          owner_id TEXT NOT NULL,
          redeemed_at TEXT NOT NULL
        );
      `);
      legacy
        .prepare(
          'INSERT INTO redemptions (id, item_id, item_name, price, puppy_id, puppy_nickname, owner_id, redeemed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .run('rd_legacy', 'item_1', '旧票', 1, 'u_puppy', '小柴', 'u_owner', '2026-12-01T10:00:00.000Z');
      legacy.close();

      // 老库启动时不能因为建索引早于加列而抛 "no such column: status"
      const db = openDb(file);
      const columns = db.prepare('PRAGMA table_info(redemptions)').all().map((row) => row.name);
      assert.ok(columns.includes('status'));
      const row = db.prepare('SELECT status, used_at FROM redemptions WHERE id = ?').get('rd_legacy');
      assert.equal(row.status, 'used');
      assert.equal(row.used_at, '2026-12-01T10:00:00.000Z');
      const indexes = db.prepare('PRAGMA index_list(redemptions)').all().map((row) => row.name);
      assert.ok(indexes.includes('idx_redemptions_item_puppy'));
      db.close();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
