import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Heart, MessageSquare, Send, Trash2 } from 'lucide-react';
import ImageViewer from '@/components/common/ImageViewer';
import MediaImage from '@/components/common/MediaImage';
import ReadableGlassLayer from '@/components/common/ReadableGlassLayer';
import SafetyMenu from '@/components/safety/SafetyMenu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { usePostComments } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import {
  addComment,
  deleteComment,
  deletePost,
  toggleLike,
} from '@/lib/repo/posts';
import { canModerate } from '@/lib/rules';
import { formatRelativeTime } from '@/lib/time';
import type { IPost, IUser } from '@/lib/types';

interface PostCardProps {
  post: IPost;
  currentUser: IUser;
  onChanged: () => void;
}

export default function PostCard({ post, currentUser, onChanged }: PostCardProps) {
  const { comments, loading, reload } = usePostComments(post.id);
  const { offline } = useNetworkStatus();
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [confirmingPost, setConfirmingPost] = useState(false);
  const [confirmingComment, setConfirmingComment] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const likedByMe = post.likedBy.includes(currentUser.id);
  const canDeletePost = canModerate(
    { id: currentUser.id, role: currentUser.role },
    post.authorId,
    post.ownerId,
  );

  const handleLike = async () => {
    if (offline) {
      toast.error('离线时只能浏览，联网后再点赞');
      return;
    }
    const result = await toggleLike(post.id, currentUser.id);
    if (result.ok === false) {
      toast.error(result.message ?? '操作失败');
      return;
    }
    onChanged();
  };

  const handleComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (offline) {
      setCommentError('离线时不能评论，联网后再试');
      return;
    }
    setCommentError('');
    const result = await addComment(post.id, currentUser.id, commentText);
    if (result.ok === false) {
      setCommentError(result.message ?? '评论失败');
      return;
    }
    setCommentText('');
    reload();
    onChanged();
  };

  const handleDeletePost = async () => {
    if (!confirmingPost) {
      setConfirmingPost(true);
      return;
    }
    const result = await deletePost(post.id, currentUser.id);
    if (result.ok === false) {
      toast.error(result.message ?? '删除失败');
      return;
    }
    toast.success('动态已删除');
    onChanged();
  };

  const handleDeleteComment = async (commentId: string) => {
    if (confirmingComment !== commentId) {
      setConfirmingComment(commentId);
      return;
    }
    const result = await deleteComment(commentId, currentUser.id);
    setConfirmingComment(null);
    if (result.ok === false) {
      toast.error(result.message ?? '删除失败');
      return;
    }
    reload();
    onChanged();
  };

  const visibleComments = comments.filter((comment) => !comment.deleted);

  return (
    <article
      data-glass-host=""
      className="relative overflow-hidden rounded-2xl border border-border bg-card p-3"
    >
      <ReadableGlassLayer tint={0.9} />
      <header className="flex items-center justify-between gap-2">
        <Link to={`/users/${post.authorId}`} className="flex min-w-0 items-center gap-2">
          {post.authorAvatar ? (
            <img
              src={post.authorAvatar}
              alt=""
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/70"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-primary">
              {post.authorNickname.slice(0, 1)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{post.authorNickname}</p>
            <p className="text-xs text-muted-foreground">{formatRelativeTime(post.createdAt)}</p>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          {canDeletePost ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              disabled={offline}
              onClick={handleDeletePost}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              {confirmingPost ? '确认删除' : '删除'}
            </Button>
          ) : null}
          {post.authorId !== currentUser.id ? (
            <SafetyMenu
              reportTarget={{
                type: 'post',
                id: post.id,
                label: post.text.trim().slice(0, 30) || '图片动态',
              }}
              blockUserId={post.authorId}
              blockNickname={post.authorNickname}
              onBlocked={onChanged}
            />
          ) : null}
        </div>
      </header>

      {post.text ? (
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-foreground">{post.text}</p>
      ) : null}

      {post.images.length > 0 ? (
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {post.images.map((url, index) => (
            <button
              key={`${post.id}-${index}`}
              type="button"
              className="tap overflow-hidden rounded-lg border border-border"
              aria-label={`查看第 ${index + 1} 张动态图片`}
              onClick={() => {
                setViewerIndex(index);
                setViewerOpen(true);
              }}
            >
              <MediaImage
                src={url}
                thumbSrc={post.imageThumbs?.[index]}
                group="feed"
                alt="动态图片"
                className="max-h-56 w-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-3 flex items-center gap-3 border-t border-border pt-2">
        <Button
          size="sm"
          variant="ghost"
          className={likedByMe ? 'text-primary' : 'text-muted-foreground'}
          aria-pressed={likedByMe}
          disabled={offline}
          onClick={handleLike}
        >
          <Heart
            className={likedByMe ? 'mr-1 h-4 w-4 fill-current' : 'mr-1 h-4 w-4'}
            aria-hidden="true"
          />
          {post.likedBy.length > 0 ? post.likedBy.length : '点赞'}
        </Button>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          {visibleComments.length} 条评论
        </span>
      </div>

      <div className="mt-2 space-y-2">
        {loading ? null : visibleComments.length > 0 ? (
          <ul className="space-y-1.5 rounded-lg bg-secondary/40 px-2.5 py-2">
            {visibleComments.map((comment) => (
              <li key={comment.id} className="text-xs text-foreground">
                <span className="font-medium">{comment.authorNickname}：</span>
                {comment.text}
                {canModerate(
                  { id: currentUser.id, role: currentUser.role },
                  comment.authorId,
                  post.ownerId,
                ) ? (
                  <button
                    type="button"
                    className="ml-1.5 text-[11px] text-muted-foreground underline disabled:opacity-50"
                    disabled={offline}
                    onClick={() => handleDeleteComment(comment.id)}
                  >
                    {confirmingComment === comment.id ? '确认删除' : '删除'}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <form onSubmit={handleComment} className="flex gap-2">
          <Input
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder={offline ? '离线时只能浏览' : '写评论…'}
            maxLength={200}
            aria-label="评论内容"
            disabled={offline}
          />
          <Button type="submit" size="icon" aria-label="发送评论" disabled={offline || !commentText.trim()}>
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
        {commentError ? <p className="text-xs text-destructive">{commentError}</p> : null}
        {offline ? <p className="text-xs text-muted-foreground">离线时只能查看已缓存的动态和评论。</p> : null}
      </div>

      {viewerOpen ? (
        <ImageViewer
          images={post.images}
          thumbnails={post.imageThumbs}
          group="feed"
          index={viewerIndex}
          open
          onOpenChange={setViewerOpen}
        />
      ) : null}
    </article>
  );
}
