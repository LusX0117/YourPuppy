import { describe, expect, it } from 'vitest';
import { pickUpdate } from '@/lib/update';

describe('应用更新判断', () => {
  it('服务器版本更高时提示更新', () => {
    expect(pickUpdate(6, { versionCode: 7, versionName: '1.5.0' })).toEqual({
      versionCode: 7,
      versionName: '1.5.0',
    });
  });

  it('同版本或更低版本不提示', () => {
    expect(pickUpdate(7, { versionCode: 7, versionName: '1.5.0' })).toBeNull();
    expect(pickUpdate(7, { versionCode: 6, versionName: '1.4.0' })).toBeNull();
  });

  it('服务器没有有效版本号时不提示', () => {
    expect(pickUpdate(7, null)).toBeNull();
    expect(pickUpdate(7, { versionCode: Number.NaN })).toBeNull();
  });
});
