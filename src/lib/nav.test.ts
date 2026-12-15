import { describe, expect, it } from 'vitest';
import { OWNER_NAV, PUPPY_NAV, ROUTE_PATHS, homePathFor, navForRole } from '@/lib/nav';

describe('导航配置', () => {
  it('主人端 6 个入口，小狗端 5 个', () => {
    expect(OWNER_NAV).toHaveLength(6);
    expect(PUPPY_NAV).toHaveLength(5);
    expect(navForRole('owner')).toBe(OWNER_NAV);
    expect(navForRole('puppy')).toBe(PUPPY_NAV);
  });

  it('每个入口都有名称、路径和图标', () => {
    for (const item of [...OWNER_NAV, ...PUPPY_NAV]) {
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.path.startsWith('/')).toBe(true);
      expect(item.icon).toBeTruthy();
    }
  });

  it('导航路径唯一', () => {
    const all = [...OWNER_NAV, ...PUPPY_NAV].map((item) => item.path);
    expect(new Set(all).size).toBe(all.length);
  });

  it('所有导航项都落在已注册路径内，不存在死链', () => {
    for (const item of [...OWNER_NAV, ...PUPPY_NAV]) {
      expect(ROUTE_PATHS).toContain(item.path);
    }
  });

  it('导航路径与角色前缀一致', () => {
    expect(OWNER_NAV.every((item) => item.path.startsWith('/owner'))).toBe(true);
    expect(PUPPY_NAV.every((item) => item.path.startsWith('/puppy'))).toBe(true);
  });

  it('首页路径按角色返回', () => {
    expect(homePathFor('owner')).toBe('/owner');
    expect(homePathFor('puppy')).toBe('/puppy');
  });
});
