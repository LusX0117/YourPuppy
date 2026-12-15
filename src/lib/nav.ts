import type { LucideIcon } from 'lucide-react';
import { Home, Users, Store, MessageCircle, Images, User } from 'lucide-react';

// EXPORTS: Role, INavItem, OWNER_NAV, PUPPY_NAV, NAV_ITEMS, navForRole, homePathFor, ROUTE_PATHS

export type Role = 'owner' | 'puppy';

export interface INavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const OWNER_NAV: INavItem[] = [
  { label: '首页', path: '/owner', icon: Home },
  { label: '成员', path: '/owner/members', icon: Users },
  { label: '商店', path: '/owner/store', icon: Store },
  { label: '聊天', path: '/owner/chat', icon: MessageCircle },
  { label: '动态', path: '/owner/feed', icon: Images },
  { label: '我的', path: '/owner/profile', icon: User },
];

export const PUPPY_NAV: INavItem[] = [
  { label: '首页', path: '/puppy', icon: Home },
  { label: '商店', path: '/puppy/store', icon: Store },
  { label: '聊天', path: '/puppy/chat', icon: MessageCircle },
  { label: '动态', path: '/puppy/feed', icon: Images },
  { label: '我的', path: '/puppy/profile', icon: User },
];

export const NAV_ITEMS: Record<Role, INavItem[]> = {
  owner: OWNER_NAV,
  puppy: PUPPY_NAV,
};

export function navForRole(role: Role): INavItem[] {
  return NAV_ITEMS[role];
}

export function homePathFor(role: Role): string {
  return role === 'owner' ? '/owner' : '/puppy';
}

/** 应用内注册过的路径，导航项必须落在这里，避免死链 */
export const ROUTE_PATHS = [
  '/login',
  '/register',
  '/owner',
  '/owner/members',
  '/owner/store',
  '/owner/chat',
  '/owner/feed',
  '/owner/profile',
  '/puppy',
  '/puppy/store',
  '/puppy/chat',
  '/puppy/feed',
  '/puppy/profile',
] as const;
