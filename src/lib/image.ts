// EXPORTS: MAX_IMAGE_BYTES, MAX_SOURCE_BYTES, MAX_IMAGES, fileToDataUrl, compressImage, pickImages, pickAvatar

/** 上传前的目标体积：1000KB 以内 */
export const MAX_IMAGE_BYTES = 1000 * 1024;
/** 原图上限只用于防止手机被超大文件拖死，不再限制 2MB */
export const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGES = 3;

const MAX_EDGE = 1600;

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => reject(new Error('decode-timeout')), 8000);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      reject(new Error('decode'));
    };
    image.src = src;
  });
}

/** 无 Canvas 的环境（如 jsdom）无法重编码，直接交回原图并交给体积校验。 */
function canCompress(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('2d'));
  } catch {
    return false;
  }
}

function dataUrlBytes(url: string): number {
  const comma = url.indexOf(',');
  const base64 = comma >= 0 ? url.slice(comma + 1) : url;
  return Math.floor((base64.length * 3) / 4);
}

function drawToJpeg(image: HTMLImageElement, maxEdge: number, quality: number): string | null {
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * 把选中的图片压到 1000KB 以下：先限制长边，再逐级降画质；还不够就继续缩尺寸。
 * 返回 data URL，失败时抛出错误。
 */
export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('只能选择图片文件');
  if (file.size > MAX_SOURCE_BYTES) throw new Error('图片太大，请选择 20MB 以内的图片');

  const source = await fileToDataUrl(file);
  if (!canCompress()) {
    if (dataUrlBytes(source) <= MAX_IMAGE_BYTES) return source;
    throw new Error('图片压缩失败，请换一张试试');
  }
  const image = await loadImage(source);

  let maxEdge = MAX_EDGE;
  for (let round = 0; round < 5; round += 1) {
    for (let quality = 0.86; quality >= 0.42; quality -= 0.08) {
      const url = drawToJpeg(image, maxEdge, quality);
      if (!url) throw new Error('图片处理失败');
      if (dataUrlBytes(url) <= MAX_IMAGE_BYTES) return url;
    }
    maxEdge = Math.round(maxEdge * 0.82);
    if (maxEdge < 320) break;
  }

  // 极端情况（例如超长截图）再压一轮小图，保证一定低于上限
  const fallback = drawToJpeg(image, 720, 0.5);
  if (fallback && dataUrlBytes(fallback) <= MAX_IMAGE_BYTES) return fallback;
  throw new Error('图片压缩失败，请换一张试试');
}

export interface IPickImagesResult {
  urls: string[];
  error?: string;
}

/** 一次最多 3 张，全部在本地压到 1000KB 以下再交给上传层。 */
export async function pickImages(
  files: FileList | File[],
  existingCount = 0,
): Promise<IPickImagesResult> {
  const list = Array.from(files);
  const urls: string[] = [];
  let error: string | undefined;

  for (const file of list) {
    if (existingCount + urls.length >= MAX_IMAGES) {
      error = `最多上传 ${MAX_IMAGES} 张图片`;
      break;
    }
    if (!file.type.startsWith('image/')) {
      error = '只能选择图片文件';
      continue;
    }
    try {
      urls.push(await compressImage(file));
    } catch (caught) {
      error = caught instanceof Error ? caught.message : '图片处理失败，请换一张试试';
    }
  }

  return { urls, error };
}

/** 头像统一缩到 256×256 的 JPEG，既清晰又不会把数据库撑大 */
export async function pickAvatar(file: File): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) return { error: '只能选择图片文件' };
  if (file.size > MAX_SOURCE_BYTES) return { error: '图片太大，请选 20MB 以内的图片' };

  const dataUrl = await fileToDataUrl(file);
  try {
    const image = await loadImage(dataUrl);
    const size = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) return { url: dataUrl };
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 256, 256);
    context.drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      256,
      256,
    );
    return { url: canvas.toDataURL('image/jpeg', 0.86) };
  } catch {
    return { error: '读取图片失败，请换一张试试' };
  }
}
