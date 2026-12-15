/** 开源仓库入口。自托管者可以用 VITE_SOURCE_URL 指向自己的仓库。 */
export const SOURCE_URL = String(
  import.meta.env.VITE_SOURCE_URL ?? 'https://github.com/YiDiandianBL/YourPuppy',
);

export const SOURCE_LICENSE = 'AGPL-3.0';

/** 空白包构建；README 不公开介绍，但代码里用它隐藏只给官方包用的入口。 */
export const IS_OPEN_SOURCE_BUILD = String(import.meta.env.VITE_APP_FLAVOR ?? '') === 'yourpuppy';

/** 空白包的意见反馈改为 X 私信。 */
export const CONTACT_X_HANDLE = '@Yi_DiandianBL';
export const CONTACT_X_URL = 'https://x.com/Yi_DiandianBL';
