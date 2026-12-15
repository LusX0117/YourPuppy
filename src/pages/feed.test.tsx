import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/app';
import AuthProvider from '@/contexts/AuthProvider';
import { resetDatabase } from '@/lib/db';
import { addComment, createPost, listFeed, toggleLike } from '@/lib/repo/posts';
import { bindPuppy, seedOwner, seedPuppy, setSession } from '@/test/fixtures';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  await resetDatabase();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('发布动态', () => {
  it('小狗发布文字动态后立刻出现在自己的动态流里', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);

    renderAt('/puppy/feed');

    const textarea = (await screen.findByLabelText('动态内容')) as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '今天第一次吃到小饼干' } });
    fireEvent.click(screen.getByRole('button', { name: '发布动态' }));

    // 等发布真正完成：输入框被清空，且正文出现在动态卡片里
    await waitFor(() => {
      expect(textarea.value).toBe('');
    });
    expect(await screen.findByText('今天第一次吃到小饼干', { selector: 'p' })).toBeTruthy();
    const post = screen.getByText('今天第一次吃到小饼干', { selector: 'p' }).closest('article');
    expect(post).toBeTruthy();
    expect(within(post as HTMLElement).getByText('小柴')).toBeTruthy();
  });

  it('带图片发布，图片以 data URL 形式展示', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);

    renderAt('/puppy/feed');
    const file = new File(['dog'], 'dog.png', { type: 'image/png' });
    fireEvent.change(await screen.findByLabelText('选择图片'), {
      target: { files: [file] },
    });
    expect(await screen.findByAltText('已选图片 1')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('动态内容'), { target: { value: '看图' } });
    fireEvent.click(screen.getByRole('button', { name: '发布动态' }));

    const image = (await screen.findByAltText('动态图片')) as HTMLImageElement;
    expect(image.src.startsWith('data:image/png') || image.src.startsWith('blob:')).toBe(true);
    expect(await screen.findByText('看图', { selector: 'p' })).toBeTruthy();
  });

  it('未绑定主人的小狗发布会失败并提示', async () => {
    const puppy = await seedPuppy();
    setSession(puppy.id);

    renderAt('/puppy/feed');
    fireEvent.change(await screen.findByLabelText('动态内容'), {
      target: { value: '一个人也想说话' },
    });
    fireEvent.click(screen.getByRole('button', { name: '发布动态' }));

    expect(await screen.findByText('还没有绑定主人，暂时不能发动态')).toBeTruthy();
    expect(await screen.findByText('还没有动态')).toBeTruthy();
  });

  it('空内容时发布按钮不可用', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);

    renderAt('/puppy/feed');
    const button = await screen.findByRole('button', { name: '发布动态' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('点赞', () => {
  it('主人点赞后计数变成 1，再点取消', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);
    await createPost(puppy.id, '求夸夸', []);
    setSession(owner.id);

    renderAt('/owner/feed');
    expect(await screen.findByText('求夸夸')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /点赞/ }));
    const liked = await screen.findByRole('button', { name: /^1$/ });
    expect(liked.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(liked);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /点赞/ })).toBeTruthy();
    });
  });

  it('小狗也能看到自己被点的赞', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    const created = await createPost(puppy.id, '今天很乖', []);
    await toggleLike(created.data?.id ?? '', owner.id);

    setSession(puppy.id);
    renderAt('/puppy/feed');

    expect(await screen.findByText('今天很乖')).toBeTruthy();
    expect(await screen.findByRole('button', { name: /^1$/ })).toBeTruthy();
  });

  it('别的团体看不到这条动态', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);
    await createPost(puppy.id, '只有我们能看到', []);

    const otherOwner = await seedOwner('owner_02', '别人');
    setSession(otherOwner.id);
    renderAt('/owner/feed');

    expect(await screen.findByText('还没有动态')).toBeTruthy();
  });
});

describe('评论', () => {
  it('主人评论后，小狗能在同一条动态下看到', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);
    await createPost(puppy.id, '今天散步啦', []);

    setSession(owner.id);
    const ownerView = renderAt('/owner/feed');
    fireEvent.change(await screen.findByLabelText('评论内容'), {
      target: { value: '真棒，奖励 10 币' },
    });
    fireEvent.click(screen.getByRole('button', { name: '发送评论' }));

    expect(await screen.findByText('真棒，奖励 10 币')).toBeTruthy();
    expect(await screen.findByText('1 条评论')).toBeTruthy();
    ownerView.unmount();

    setSession(puppy.id);
    renderAt('/puppy/feed');
    expect(await screen.findByText('真棒，奖励 10 币')).toBeTruthy();
  });

  it('空评论不能发送', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);
    await createPost(puppy.id, '随便发发', []);

    setSession(owner.id);
    renderAt('/owner/feed');
    const send = await screen.findByRole('button', { name: '发送评论' });
    expect((send as HTMLButtonElement).disabled).toBe(true);
  });

  it('作者可以删自己的评论', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);
    const created = await createPost(puppy.id, '动态', []);
    await addComment(created.data?.id ?? '', puppy.id, '说错了');

    setSession(puppy.id);
    renderAt('/puppy/feed');

    expect(await screen.findByText('说错了')).toBeTruthy();
    const commentRow = screen.getByText('说错了').closest('li');
    expect(commentRow).toBeTruthy();
    fireEvent.click(within(commentRow as HTMLElement).getByRole('button', { name: '删除' }));
    fireEvent.click(within(commentRow as HTMLElement).getByRole('button', { name: '确认删除' }));
    await waitFor(() => {
      expect(screen.queryByText('说错了')).toBeNull();
    });
    expect(screen.getByText('0 条评论')).toBeTruthy();
  });
});

describe('删除动态', () => {
  it('主人可以删掉小狗发的动态', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    setSession(puppy.id);
    await createPost(puppy.id, '要被删掉的动态', []);

    setSession(owner.id);
    renderAt('/owner/feed');

    expect(await screen.findByText('要被删掉的动态')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '删除' }));
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));

    expect(await screen.findByText('还没有动态')).toBeTruthy();
    expect(await listFeed(owner.id)).toHaveLength(0);
  });

  it('小狗看不到删除主人动态的按钮', async () => {
    const owner = await seedOwner();
    const puppy = await seedPuppy();
    await bindPuppy(owner, puppy);
    await createPost(owner.id, '主人的动态', []);

    setSession(puppy.id);
    renderAt('/puppy/feed');

    expect(await screen.findByText('主人的动态')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '删除' })).toBeNull();
  });
});
