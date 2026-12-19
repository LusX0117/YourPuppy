import { Capacitor, registerPlugin } from '@capacitor/core';
import { api } from '@/lib/api';

// EXPORTS: saveImageToDevice

interface IPuppyMedia {
  saveImage(options: { dataUrl: string; fileName: string }): Promise<{ uri?: string }>;
}

const PuppyMedia = registerPlugin<IPuppyMedia>('PuppyMedia');

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('读取图片失败'));
    reader.readAsDataURL(blob);
  });
}

async function toDataUrl(source: string): Promise<string> {
  if (source.startsWith('data:')) return source;
  let blob: Blob;
  if (source.startsWith('/api/')) {
    blob = await api.getBlob(source);
  } else {
    const response = await fetch(source);
    if (!response.ok) throw new Error('图片下载失败');
    blob = await response.blob();
  }
  return blobToDataUrl(blob);
}

function fileNameFor(index: number, dataUrl: string): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const ext = dataUrl.startsWith('data:image/png')
    ? 'png'
    : dataUrl.startsWith('data:image/webp')
      ? 'webp'
      : 'jpg';
  return `puppy-${stamp}-${index + 1}.${ext}`;
}

/** 安卓/iOS 写入系统相册；浏览器退化为下载。支持 data URL 和需要鉴权的 /api/media 地址。 */
export async function saveImageToDevice(source: string, index = 0): Promise<{ ok: boolean; message?: string }> {
  let dataUrl: string;
  try {
    dataUrl = await toDataUrl(source);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : '图片下载失败' };
  }
  const fileName = fileNameFor(index, dataUrl);

  if (Capacitor.isNativePlatform()) {
    try {
      await PuppyMedia.saveImage({ dataUrl, fileName });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        message: error instanceof Error ? error.message : '保存失败，请稍后重试',
      };
    }
  }

  try {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return { ok: true };
  } catch {
    return { ok: false, message: '当前浏览器不支持直接保存，请长按图片保存' };
  }
}
