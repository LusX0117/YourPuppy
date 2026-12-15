import { afterEach, describe, expect, it } from 'vitest';
import {
  clearServerConfig,
  getApiBase,
  getClientKey,
  isInsecureHttp,
  normalizeServerUrl,
  setServerConfig,
} from '@/lib/server-config';

describe('server-config', () => {
  afterEach(() => {
    clearServerConfig();
  });

  it('补全协议并去掉末尾斜杠、查询串', () => {
    expect(normalizeServerUrl('puppy.example.com/')).toBe('http://puppy.example.com');
    expect(normalizeServerUrl('https://puppy.example.com/base/?x=1#y')).toBe(
      'https://puppy.example.com/base',
    );
  });

  it('拒绝非 http/https 地址', () => {
    expect(() => normalizeServerUrl('ftp://puppy.example.com')).toThrow(/http/);
    expect(() => normalizeServerUrl('')).toThrow(/填写/);
  });

  it('识别明文 http', () => {
    expect(isInsecureHttp('http://192.168.1.10:8080')).toBe(true);
    expect(isInsecureHttp('https://puppy.example.com')).toBe(false);
  });

  it('保存后覆盖构建期默认值，清除后回退', () => {
    const original = getApiBase();
    setServerConfig('https://self.example.com/', 'client-key-1');
    expect(getApiBase()).toBe('https://self.example.com');
    expect(getClientKey()).toBe('client-key-1');
    clearServerConfig();
    expect(getApiBase()).toBe(original);
    expect(getClientKey()).toBe('');
  });
});
