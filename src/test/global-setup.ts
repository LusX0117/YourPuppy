// 测试用：启动一个独立端口的后端（内存数据库），所有 UI/仓储测试都打这套真实接口。
import { createApp } from '../../server/app.mjs';
import { openDb } from '../../server/db.mjs';

const PORT = 23899;

let server: { close: (cb?: () => void) => void } | null = null;
const db = openDb(':memory:');

export async function setup() {
  server = createApp({ db, allowTestReset: true, allowImport: true });
  await new Promise<void>((resolve) => {
    (server as unknown as { listen: (port: number, host: string, cb: () => void) => void }).listen(
      PORT,
      '127.0.0.1',
      () => resolve(),
    );
  });
  return async () => {
    await new Promise<void>((resolve) => server?.close(() => resolve()));
    db.close();
  };
}
