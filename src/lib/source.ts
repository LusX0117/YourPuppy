/** 开源仓库入口。自托管者可以用 VITE_SOURCE_URL 指向自己的仓库。 */
export const SOURCE_URL = String(
  import.meta.env.VITE_SOURCE_URL ?? 'https://github.com/YiDiandianBL/YourPuppy',
);

export const SOURCE_LICENSE = 'AGPL-3.0';
