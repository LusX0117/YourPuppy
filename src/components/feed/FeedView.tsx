import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PencilLine, Sparkles } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ImagePicker from '@/components/common/ImagePicker';
import PostCard from '@/components/feed/PostCard';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useFeed } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useNotifications } from '@/contexts/notification-context';
import { createPost } from '@/lib/repo/posts';
import type { IUser } from '@/lib/types';

interface FeedViewProps {
  currentUser: IUser;
  title: string;
  description: string;
}

export default function FeedView({ currentUser, title, description }: FeedViewProps) {
  const { posts, loading, reload } = useFeed(currentUser.id);
  const { offline } = useNetworkStatus();
  const { markFeedSeen } = useNotifications();
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [publishing, setPublishing] = useState(false);

  // 正在看动态，就把「有新动态」标记清掉
  useEffect(() => {
    if (!loading && posts.length > 0) markFeedSeen();
  }, [loading, posts.length, markFeedSeen]);

  const handlePublish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (offline || publishing) return;
    setError('');
    setPublishing(true);
    const result = await createPost(currentUser.id, text, images);
    setPublishing(false);

    if (result.ok === false) {
      setError(result.message ?? '发布失败');
      return;
    }
    setText('');
    setImages([]);
    toast.success('动态已发布');
    reload();
  };

  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} />

      <form
        onSubmit={handlePublish}
        data-glass-host=""
        className="relative space-y-2 overflow-hidden rounded-2xl border border-border bg-card p-3"
      >
        <GlassLayer
          material="clear"
          tint={0.56}
          blur={9}
          pull={false}
          swell={false}
          pulse={publishing}
          optics={{
            tintColor: 'hsl(32 100% 98%)',
            borderColor: 'hsl(28 60% 78%)',
            borderAlpha: 0.35,
            borderWidth: 1,
            outlineColor: '#ffffff',
            outlineAlpha: 0.5,
            outlineWidth: 1,
            saturation: 1.12,
            light: 0.5,
            reflection: 0.1,
            fresnel: 0.28,
            inner: 0.2,
            caustic: 0.08,
            rim: 0.55,
            shadow: 0.35,
            mirror: 0,
          }}
        />
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={offline ? '离线状态只能查看，联网后才能发布' : '今天想记录点什么？'}
          maxLength={500}
          rows={3}
          aria-label="动态内容"
          disabled={offline || publishing}
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{text.length}/500</span>
        </div>
        <ImagePicker images={images} onChange={setImages} disabled={offline || publishing} />
        {offline ? (
          <p className="text-xs text-muted-foreground">离线时只能浏览已缓存的动态和评论。</p>
        ) : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Button
          type="submit"
          className="w-full"
          disabled={offline || publishing || (!text.trim() && images.length === 0)}
        >
          <PencilLine className="mr-1 h-4 w-4" aria-hidden="true" />
          {offline ? '离线不可发布' : publishing ? '发布中…' : '发布动态'}
        </Button>
      </form>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">团体动态</h2>

        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : posts.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
            title="还没有动态"
            description="发一条日常，主人和小狗都能看到、点赞和评论。"
          />
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} currentUser={currentUser} onChanged={reload} />
          ))
        )}
      </section>
    </div>
  );
}
