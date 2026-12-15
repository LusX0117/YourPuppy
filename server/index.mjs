// 启动入口：PORT / DB_FILE / STATIC_DIR 环境变量可覆盖，方便本地与云服务器共用同一份代码
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { openDb } from './db.mjs';
import { createApp } from './app.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 23872);
const dbFile = process.env.DB_FILE ?? join(here, '..', 'data', 'puppy.db');
const staticDir = process.env.STATIC_DIR ?? join(here, '..', 'dist');
const apkDir = process.env.APK_DIR ?? join(here, '..', 'apk');
const mediaDir = process.env.MEDIA_DIR ?? join(here, '..', 'data', 'media');

const db = openDb(dbFile);
const server = createApp({
  db,
  staticDir,
  apkDir,
  mediaDir,
  allowImport: process.env.ALLOW_IMPORT === '1',
  adminPassword: process.env.ADMIN_PASSWORD,
  clientKey: process.env.CLIENT_KEY,
  sourceUrl: process.env.SOURCE_URL,
  feedbackRelayKey: process.env.FEEDBACK_RELAY_KEY,
});

// 历史 data URL 图片迁到文件；迁移失败也继续启动，接口会退回 data URL。
if (process.env.MIGRATE_MEDIA !== '0') {
  try {
    const stats = await server.media.migrateLegacy();
    console.log(`媒体迁移完成：messages=${stats.messages} posts=${stats.posts} failed=${stats.failed}`);
  } catch (error) {
    console.error('媒体迁移失败，继续使用历史 data URL：', error);
  }
}

server.listen(port, '0.0.0.0', () => {
  console.log(`Puppy API 已启动：http://0.0.0.0:${port}（数据库：${dbFile}）`);
});

const shutdown = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
