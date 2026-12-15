import { api, ApiError, errorMessage } from '@/lib/api';
import { notifyDataChanged } from '@/lib/live';
import { validateCommentText, validatePostContent } from '@/lib/rules';
import type { IComment, IPost, IUser } from '@/lib/types';

// EXPORTS: groupOwnerOf, createPost, listFeed, toggleLike, addComment, listComments,
//          deletePost, deleteComment

/** 找到某人所属团体的主人 id；主人是自己，小狗找绑定关系 */
export async function groupOwnerOf(userId: string): Promise<string | undefined> {
  try {
    const data = await api.get<{ user: IUser }>(`/api/users/${encodeURIComponent(userId)}`);
    if (data.user.role === 'owner') return data.user.id;
    const pair = await api.get<{ pair: { ownerId: string } | null }>('/api/pair');
    return pair.pair?.ownerId;
  } catch {
    return undefined;
  }
}

export interface IPostResult {
  ok: boolean;
  message?: string;
  data?: IPost;
}

export async function createPost(
  _authorId: string,
  text: string,
  images: string[],
): Promise<IPostResult> {
  const error = validatePostContent(text, images);
  if (error) return { ok: false, message: error };

  try {
    const data = await api.post<{ post: IPost }>('/api/posts', { text, images });
    notifyDataChanged();
    return { ok: true, data: data.post };
  } catch (err) {
    return { ok: false, message: errorMessage(err) };
  }
}

/** 团体动态，最新的在最前。服务端按当前登录态确定团体，不依赖本地 ownerId。 */
export async function listFeed(_ownerId: string): Promise<IPost[]> {
  const data = await api.get<{ posts: IPost[] }>('/api/posts');
  return data.posts;
}

export interface ILikeResult {
  ok: boolean;
  message?: string;
  liked?: boolean;
  likes?: number;
}

export async function toggleLike(postId: string, userId: string): Promise<ILikeResult> {
  try {
    const data = await api.post<{ post: IPost }>(`/api/posts/${encodeURIComponent(postId)}/like`);
    notifyDataChanged();
    return {
      ok: true,
      liked: data.post.likedBy.includes(userId),
      likes: data.post.likedBy.length,
    };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export interface ICommentResult {
  ok: boolean;
  message?: string;
  data?: IComment;
}

export async function addComment(
  postId: string,
  _authorId: string,
  text: string,
): Promise<ICommentResult> {
  const error = validateCommentText(text);
  if (error) return { ok: false, message: error };

  try {
    const data = await api.post<{ comment: IComment }>(
      `/api/posts/${encodeURIComponent(postId)}/comments`,
      { text },
    );
    notifyDataChanged();
    return { ok: true, data: data.comment };
  } catch (err) {
    return { ok: false, message: errorMessage(err) };
  }
}

export async function listComments(postId: string): Promise<IComment[]> {
  try {
    const data = await api.get<{ comments: IComment[] }>(
      `/api/posts/${encodeURIComponent(postId)}/comments`,
    );
    return data.comments;
  } catch {
    return [];
  }
}

export async function deletePost(postId: string, _userId: string): Promise<{ ok: boolean; message?: string }> {
  try {
    await api.del(`/api/posts/${encodeURIComponent(postId)}`);
    notifyDataChanged();
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return { ok: false, message: '只能删除自己团体里的动态' };
    }
    return { ok: false, message: errorMessage(error) };
  }
}

export async function deleteComment(
  commentId: string,
  _userId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    await api.del(`/api/comments/${encodeURIComponent(commentId)}`);
    notifyDataChanged();
    return { ok: true };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return { ok: false, message: '只能删除自己的评论' };
    }
    return { ok: false, message: errorMessage(error) };
  }
}

