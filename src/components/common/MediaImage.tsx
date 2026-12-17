import { useEffect, useRef, useState, type ImgHTMLAttributes, type ReactNode } from 'react';
import { getMediaObjectUrl, hasCachedMedia, type MediaGroup } from '@/lib/media-cache';
import { isOffline } from '@/lib/api';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string;
  thumbSrc?: string;
  group?: MediaGroup;
  variant?: 'thumb' | 'original';
  fallback?: ReactNode;
};

function isLocalSource(src: string) {
  return src.startsWith('data:') || src.startsWith('blob:');
}

function thumbPath(src: string, thumbSrc?: string) {
  if (thumbSrc) return thumbSrc;
  return src.replace(/\/original(\?|$)/, '/thumb$1');
}

/**
 * 需要鉴权的图片：先读本地缓存，未命中再带 token 拉取。
 * 普通 <img src="/api/media/..."> 不会带 Authorization，因此不能直接用。
 */
export default function MediaImage({
  src,
  thumbSrc,
  group = 'other',
  variant = 'thumb',
  fallback = null,
  alt = '',
  onLoad,
  onError,
  ...rest
}: Props) {
  const [resolved, setResolved] = useState<string | null>(isLocalSource(src) ? src : null);
  const [failed, setFailed] = useState(false);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 图片地址变化时先清掉上一张图的失败状态
    setFailed(false);
    if (!src || isLocalSource(src)) {
      setResolved(src || null);
      return () => {
        alive = false;
      };
    }
    const target = variant === 'original' ? src : thumbPath(src, thumbSrc);
    const load = async () => {
      const cached = await hasCachedMedia(target);
      if (!alive) return;
      if (!cached && isOffline()) {
        setResolved(null);
        setFailed(true);
        return;
      }
      const url = await getMediaObjectUrl(target, group);
      if (!alive) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (!url) {
        setFailed(true);
        return;
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = url;
      setResolved(url);
    };
    void load();
    return () => {
      alive = false;
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, [src, thumbSrc, group, variant]);

  if (!resolved) {
    return (
      <span className={`media-placeholder${failed ? ' is-failed' : ''}`} aria-label={alt || '图片'}>
        {failed ? '图片未缓存' : '加载中'}
        {fallback}
      </span>
    );
  }

  return (
    <img
      {...rest}
      src={resolved}
      alt={alt}
      loading={rest.loading ?? 'lazy'}
      decoding="async"
      onLoad={onLoad}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
    />
  );
}
