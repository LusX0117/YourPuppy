import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ImageIcon, Quote, Send, ShieldOff, Trash2, Users, X } from 'lucide-react';
import ImagePicker from '@/components/common/ImagePicker';
import ImageViewer from '@/components/common/ImageViewer';
import MediaImage from '@/components/common/MediaImage';
import EmptyState from '@/components/common/EmptyState';
import SafetyMenu from '@/components/safety/SafetyMenu';
import { GlassLayer } from '@/components/liquid-glass/glass-layer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useMessages } from '@/hooks/useData';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { deleteMessage, sendMessage } from '@/lib/repo/chat';
import { unblockUser } from '@/lib/repo/safety';
import { canModerate } from '@/lib/rules';
import { formatDateTime } from '@/lib/time';
import { useNotifications } from '@/contexts/notification-context';
import type { IConversation, IMessage, IUser } from '@/lib/types';

interface ChatViewProps {
  conversation: IConversation;
  title: string;
  hint: string;
  currentUser: IUser;
  peerId?: string;
  blockedByMe?: boolean;
  blockedMe?: boolean;
  onBack: () => void;
  onBlockChanged?: () => void;
}

function QuotedMessage({
  message,
  mine,
  onJump,
}: {
  message: IMessage;
  mine: boolean;
  onJump: (id: string) => void;
}) {
  const reply = message.replyTo;
  if (!reply) return null;
  const deleted = Boolean(reply.deleted);
  const label = deleted ? '原消息已删除' : reply.text.trim() || (reply.image ? '[图片]' : '');
  const thumb = !deleted && reply.image ? reply.thumb : '';

  return (
    <button
      type="button"
      aria-label={`引用 ${reply.senderNickname}：${label}`}
      onClick={() => onJump(reply.id)}
      className={
        mine
          ? 'mb-1.5 flex w-full items-center gap-2 rounded-lg bg-black/10 px-2 py-1.5 text-left'
          : 'mb-1.5 flex w-full items-center gap-2 rounded-lg bg-black/[0.035] px-2 py-1.5 text-left'
      }
    >
      {thumb ? (
        <MediaImage src={thumb} group="chat" alt="" className="h-8 w-8 shrink-0 rounded-md object-cover" />
      ) : reply.image && !deleted ? (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-black/5">
          <ImageIcon className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[10px] font-medium ${mine ? 'text-white/80' : 'text-muted-foreground'}`}>
          {reply.senderNickname}
        </span>
        <span className={`block truncate text-[11px] ${mine ? 'text-white/85' : 'text-foreground/70'}`}>
          {label}
        </span>
      </span>
    </button>
  );
}

export default function ChatView({
  conversation,
  title,
  hint,
  currentUser,
  peerId,
  blockedByMe = false,
  blockedMe = false,
  onBack,
  onBlockChanged,
}: ChatViewProps) {
  const { messages, loading, reload } = useMessages(conversation.id);
  const { markConversationRead, setActiveConversation } = useNotifications();
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [unblocking, setUnblocking] = useState(false);
  const [viewer, setViewer] = useState<{ images: string[]; thumbs?: string[]; index: number } | null>(null);
  const [replyTo, setReplyTo] = useState<IMessage | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const { online } = useNetworkStatus();
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 键盘弹出时 visualViewport 会变矮；显式跟随它，避免输入框被键盘盖住。
  useEffect(() => {
    const viewport = window.visualViewport;
    const update = () => {
      setViewportHeight(Math.round(viewport?.height ?? window.innerHeight));
      if (document.activeElement === textareaRef.current) {
        window.requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ block: 'end' }));
      }
    };
    update();
    window.addEventListener('resize', update);
    viewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      viewport?.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (!replyTo) return;
    textareaRef.current?.focus();
  }, [replyTo]);

  // 进入会话即视为已读；离开后通知系统恢复
  useEffect(() => {
    setActiveConversation(conversation.id);
    void markConversationRead(conversation.id);
    return () => setActiveConversation(null);
  }, [conversation.id, markConversationRead, setActiveConversation]);

  useEffect(() => {
    if (loading) return;
    void markConversationRead(conversation.id);
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [conversation.id, loading, messages.length, markConversationRead]);

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!online) {
      setError('离线状态只能查看，联网后再发送');
      return;
    }
    if (sending) return;
    setError('');
    setSending(true);
    const result = await sendMessage(conversation.id, currentUser.id, text, images, replyTo?.id);
    setSending(false);

    if (result.ok === false) {
      setError(result.message ?? '发送失败');
      return;
    }
    setText('');
    setImages([]);
    setReplyTo(null);
    reload();
  };

  const startQuote = (message: IMessage) => {
    if (message.deleted) return;
    setError('');
    setReplyTo(message);
  };

  const jumpToMessage = (messageId: string) => {
    const target = document.getElementById(`message-${messageId}`);
    if (!target) {
      toast.info('原消息不在当前会话里');
      return;
    }
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightId(messageId);
    window.setTimeout(() => setHighlightId((current) => (current === messageId ? null : current)), 1400);
  };

  const handleDelete = async (messageId: string) => {
    if (confirmingId !== messageId) {
      setConfirmingId(messageId);
      return;
    }
    const result = await deleteMessage(messageId, currentUser.id);
    setConfirmingId(null);
    if (result.ok === false) {
      toast.error(result.message ?? '删除失败');
      return;
    }
    toast.success('已删除');
    reload();
  };

  const handleUnblock = async () => {
    if (!peerId || unblocking) return;
    setUnblocking(true);
    const result = await unblockUser(peerId);
    setUnblocking(false);
    if (!result.ok) {
      toast.error(result.message ?? '解除失败');
      return;
    }
    toast.success('已解除拉黑');
    onBlockChanged?.();
  };

  return createPortal(
    <div
      className="fixed inset-x-0 top-0 z-50 flex min-h-0 flex-col bg-[#fdf4e8]"
      style={{ height: viewportHeight ? `${viewportHeight}px` : '100dvh' }}
    >
      <header
        data-glass-host=""
        className="safe-top glass-bar shrink-0 border-b border-white/60 px-2 pb-1"
      >
        <GlassLayer
          material="clear"
          tint={0.5}
          blur={12}
          pull={false}
          swell={false}
          pulse={conversation.id}
          optics={{
            tintColor: 'hsl(34 100% 98%)',
            borderColor: 'hsl(30 55% 82%)',
            borderAlpha: 0.28,
            borderWidth: 1,
            outlineColor: '#ffffff',
            outlineAlpha: 0.45,
            outlineWidth: 1,
            saturation: 1.15,
            light: 0.55,
            reflection: 0.12,
            fresnel: 0.32,
            inner: 0.22,
            caustic: 0.08,
            rim: 0.55,
            shadow: 0.32,
            mirror: 0,
          }}
        />
        <div className="flex items-center gap-2 py-1.5">
          <Button size="icon" variant="ghost" aria-label="返回会话列表" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {peerId ? (
                <Link to={`/users/${peerId}`} className="min-w-0 truncate text-[15px] font-semibold text-foreground">
                  {title}
                </Link>
              ) : (
                <h2 className="truncate text-[15px] font-semibold text-foreground">{title}</h2>
              )}
              {conversation.type === 'group' ? (
                <Badge variant="secondary" className="shrink-0 rounded-full px-1.5 py-0 text-[10px]">
                  <Users className="mr-0.5 h-2.5 w-2.5" aria-hidden="true" />
                  全员
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">{hint}</p>
          </div>
          {peerId ? (
            <SafetyMenu
              reportTarget={{
                type: 'user',
                id: peerId,
                label: title,
              }}
              blockUserId={blockedByMe ? undefined : peerId}
              blockNickname={title}
              onBlocked={onBlockChanged}
            />
          ) : null}
        </div>
      </header>

      {blockedByMe || blockedMe ? (
        <div className="border-b border-amber-200/70 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
          {blockedByMe ? (
            <div className="flex items-center justify-between gap-3">
              <span>你已拉黑对方，当前不能发新消息。</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 shrink-0 rounded-full border-amber-300 bg-white/70 px-3 text-amber-900"
                disabled={unblocking}
                onClick={() => void handleUnblock()}
              >
                <ShieldOff className="mr-1 h-3 w-3" aria-hidden="true" />
                {unblocking ? '处理中…' : '解除拉黑'}
              </Button>
            </div>
          ) : (
            <span>对方已把你拉黑，暂时不能发新消息。</span>
          )}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3">
        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={<Send className="h-5 w-5" aria-hidden="true" />}
            title="还没有消息"
            description="说点什么，让这里热闹起来。"
          />
        ) : (
          messages.map((message) => {
            const mine = message.senderId === currentUser.id;
            const canDelete =
              !message.deleted &&
              canModerate(
                { id: currentUser.id, role: currentUser.role },
                message.senderId,
                conversation.ownerId,
              );

            return (
              <div
                key={message.id}
                id={`message-${message.id}`}
                className={`scroll-mt-24 rounded-2xl transition-colors duration-500 ${
                  mine ? 'flex items-end justify-end gap-1.5' : 'flex items-end justify-start gap-1.5'
                } ${highlightId === message.id ? 'bg-primary/10' : ''}`}
              >
                {!mine ? (
                  message.senderAvatar ? (
                    <img
                      src={message.senderAvatar}
                      alt=""
                      className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/70"
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[hsl(32_100%_90%)] to-[hsl(24_100%_82%)] text-xs font-semibold text-[hsl(22_75%_30%)] ring-1 ring-white/70">
                      {message.senderNickname.slice(0, 1)}
                    </span>
                  )
                ) : null}

                <div className={mine ? 'flex max-w-[78%] flex-col items-end' : 'flex max-w-[78%] flex-col items-start'}>
                  {!mine ? (
                    <p className="mb-0.5 px-1 text-[10px] font-medium text-muted-foreground">
                      {message.senderNickname}
                    </p>
                  ) : null}
                  <div
                    className={
                      mine
                        ? 'rounded-[18px] rounded-br-md bg-gradient-to-br from-[hsl(28_95%_62%)] to-[hsl(22_88%_54%)] px-3 py-2 text-primary-foreground shadow-[0_8px_18px_-10px_hsl(22_80%_45%/0.8)]'
                        : 'rounded-[18px] rounded-bl-md border border-white/70 bg-white/85 px-3 py-2 text-foreground shadow-[0_6px_16px_-12px_hsl(25_40%_30%/0.5)]'
                    }
                  >
                    {message.replyTo ? (
                      <QuotedMessage message={message} mine={mine} onJump={jumpToMessage} />
                    ) : null}
                    {message.deleted ? (
                      <p className="text-sm italic opacity-70">该消息已删除</p>
                    ) : (
                      <>
                        {message.text ? (
                          <p className="whitespace-pre-wrap break-words text-[14.5px] leading-relaxed">
                            {message.text}
                          </p>
                        ) : null}
                        {message.images.length > 0 ? (
                          <div className="mt-1 grid grid-cols-2 gap-1">
                            {message.images.map((url, index) => (
                              <button
                                key={`${message.id}-${index}`}
                                type="button"
                                className="tap overflow-hidden rounded-xl"
                                aria-label={`查看第 ${index + 1} 张聊天图片`}
                                onClick={() => setViewer({ images: message.images, thumbs: message.imageThumbs, index })}
                              >
                                <MediaImage
                                  src={url}
                                  thumbSrc={message.imageThumbs?.[index]}
                                  group="chat"
                                  alt="聊天图片"
                                  className="max-h-40 w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 px-1">
                    <span className="text-[10px] text-muted-foreground">
                      {formatDateTime(message.createdAt)}
                    </span>
                    {!message.deleted ? (
                      <button
                        type="button"
                        className="text-[10px] text-muted-foreground underline"
                        onClick={() => startQuote(message)}
                      >
                        引用
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button
                        type="button"
                        className="text-[10px] text-muted-foreground underline"
                        onClick={() => handleDelete(message.id)}
                      >
                        {confirmingId === message.id ? '确认删除' : '删除'}
                      </button>
                    ) : null}
                    {!mine && !message.deleted ? (
                      <SafetyMenu
                        reportTarget={{
                          type: 'user',
                          id: message.senderId,
                          label: message.senderNickname,
                        }}
                        blockUserId={message.senderId}
                        blockNickname={message.senderNickname}
                        onBlocked={() => {
                          reload();
                          onBlockChanged?.();
                        }}
                        triggerClassName="flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                        label={`管理 ${message.senderNickname} 的消息`}
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {blockedByMe || blockedMe ? null : (
        <form
          onSubmit={handleSend}
          data-glass-host=""
          className="safe-bottom glass-bar shrink-0 border-t border-white/60 px-2.5 pb-2 pt-2"
        >
          <GlassLayer
            material="clear"
            tint={0.58}
            blur={14}
            pull={false}
            swell={false}
            pulse={sending}
            optics={{
              tintColor: 'hsl(34 100% 98%)',
              borderColor: 'hsl(30 55% 82%)',
              borderAlpha: 0.3,
              borderWidth: 1,
              outlineColor: '#ffffff',
              outlineAlpha: 0.5,
              outlineWidth: 1,
              saturation: 1.14,
              light: 0.52,
              reflection: 0.1,
              fresnel: 0.3,
              inner: 0.22,
              caustic: 0.08,
              rim: 0.55,
              shadow: 0.38,
              mirror: 0,
            }}
          />
          <ImagePicker images={images} onChange={setImages} disabled={sending || !online} />
          {replyTo ? (
            <div className="mt-1 flex items-center gap-2 rounded-xl bg-white/70 px-2.5 py-1.5">
              <Quote className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-muted-foreground">
                  回复 {replyTo.senderNickname}
                </p>
                <p className="truncate text-[11px] text-foreground/75">
                  {replyTo.text.trim() || (replyTo.images.length > 0 ? '[图片]' : '')}
                </p>
              </div>
              {replyTo.images.length > 0 ? (
                <MediaImage
                  src={replyTo.imageThumbs?.[0] ?? replyTo.images[0]}
                  group="chat"
                  alt=""
                  className="h-8 w-8 shrink-0 rounded-md object-cover"
                />
              ) : null}
              <button
                type="button"
                aria-label="取消引用"
                className="tap flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                onClick={() => setReplyTo(null)}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
          <div className="mt-1 flex items-end gap-2">
            <Textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={
                replyTo
                  ? `回复 ${replyTo.senderNickname}…`
                  : online
                    ? '说点什么…'
                    : '离线状态只能查看，草稿会保留'
              }
              maxLength={2000}
              rows={1}
              readOnly={!online}
              className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl bg-white/80"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="发送"
              className="h-10 w-10 shrink-0 rounded-full"
              disabled={!online || sending || (!text.trim() && images.length === 0)}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          {error ? <p className="mt-1 text-sm text-destructive">{error}</p> : null}
          <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
            <Trash2 className="h-2.5 w-2.5" aria-hidden="true" />
            点「删除」再点「确认删除」即可撤回。
          </p>
        </form>
      )}

      {viewer ? (
        <ImageViewer
          images={viewer.images}
          thumbnails={viewer.thumbs}
          group="chat"
          index={viewer.index}
          open
          onOpenChange={(next) => {
            if (!next) setViewer(null);
          }}
        />
      ) : null}
    </div>,
    document.body,
  );
}
