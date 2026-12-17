// 数据层已迁移到服务端；测试通过真实 HTTP 接口准备数据。
// 这里保留 resetDatabase 供各测试文件沿用原有写法。
import { getApiBase } from '@/lib/server-config';
import { clearAllLocalCache } from '@/lib/local-cache';
import { clearOutbox } from '@/lib/outbox';

export async function resetDatabase(): Promise<void> {
  const base = getApiBase();
  const response = await fetch(`${base}/api/test/reset`, { method: 'POST' });
  if (!response.ok) throw new Error('测试数据重置失败');
  await clearAllLocalCache();
  await clearOutbox();
}

export async function getDB(): Promise<never> {
  throw new Error('数据已经迁移到服务端，请改用接口查询');
}
