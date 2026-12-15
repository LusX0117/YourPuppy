import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES, MAX_SOURCE_BYTES, pickImages } from '@/lib/image';

/** 1×1 透明 PNG，足够用来验证选择与压缩流程 */
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function pngFile(name = 'paw.png'): File {
  const bytes = Uint8Array.from(atob(PNG_BASE64), (char) => char.charCodeAt(0));
  return new File([bytes], name, { type: 'image/png' });
}

describe('图片上传前的本地压缩', () => {
  it('目标体积是 1000KB，原图上限放宽到 20MB', () => {
    expect(MAX_IMAGE_BYTES).toBe(1000 * 1024);
    expect(MAX_SOURCE_BYTES).toBe(20 * 1024 * 1024);
  });

  it('小图直接产出可用的 data URL', async () => {
    const result = await pickImages([pngFile()]);
    expect(result.error).toBeUndefined();
    expect(result.urls).toHaveLength(1);
    expect(result.urls[0].startsWith('data:image/')).toBe(true);
  });

  it('最多只接收 3 张，超出部分给出提示', async () => {
    const files = [pngFile('a.png'), pngFile('b.png'), pngFile('c.png'), pngFile('d.png')];
    const result = await pickImages(files);
    expect(result.urls).toHaveLength(3);
    expect(result.error).toBe('最多上传 3 张图片');
  });

  it('已有 2 张时只再收 1 张', async () => {
    const result = await pickImages([pngFile('a.png'), pngFile('b.png')], 2);
    expect(result.urls).toHaveLength(1);
    expect(result.error).toBe('最多上传 3 张图片');
  });

  it('非图片文件会被跳过并提示', async () => {
    const text = new File(['hello'], 'note.txt', { type: 'text/plain' });
    const result = await pickImages([text]);
    expect(result.urls).toHaveLength(0);
    expect(result.error).toBe('只能选择图片文件');
  });
});
