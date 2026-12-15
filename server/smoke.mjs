// 冒烟测试：走一遍注册→绑定→加币→上架→兑换→聊天→动态→备份，验证服务真的能用
const BASE = process.env.BASE ?? 'http://127.0.0.1:23873';
let failures = 0;

function check(name, ok, extra = '') {
  if (ok) console.log(`  ok  ${name}`);
  else {
    failures += 1;
    console.log(`FAIL  ${name} ${extra}`);
  }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const stamp = Date.now().toString(36);
const owner = { username: `smoke_o_${stamp}`.slice(0, 20), password: 'demo123456', nickname: '阿橘', gender: 'female', birthDate: '1995-05-05', role: 'owner' };
const puppy = { username: `smoke_p_${stamp}`.slice(0, 20), password: 'demo123456', nickname: '小柴', gender: 'male', birthDate: '2000-01-01', role: 'puppy' };

const r1 = await call('POST', '/api/auth/register', { body: owner });
check('注册主人', r1.status === 201 && r1.json.token, JSON.stringify(r1.json));
const ownerToken = r1.json.token;

const r2 = await call('POST', '/api/auth/register', { body: puppy });
check('注册小狗', r2.status === 201 && r2.json.token, JSON.stringify(r2.json));
const puppyToken = r2.json.token;

const tooYoung = await call('POST', '/api/auth/register', { body: { ...puppy, username: `kid_${stamp}`, birthDate: '2015-01-01' } });
check('未满 18 岁被拒', tooYoung.status === 400, JSON.stringify(tooYoung.json));

const req = await call('POST', '/api/pair-requests', { token: ownerToken, body: { username: puppy.username } });
check('主人发起绑定', req.status === 201 || req.status === 200, JSON.stringify(req.json));

const incoming = await call('GET', '/api/pair-requests/incoming', { token: puppyToken });
check('小狗收到邀请', incoming.json.requests?.length === 1);
const requestId = incoming.json.requests[0].id;

const responded = await call('POST', `/api/pair-requests/${requestId}/respond`, { token: puppyToken, body: { accept: true } });
check('小狗同意绑定', responded.status === 200 && responded.json.accepted === true, JSON.stringify(responded.json));

const puppies = await call('GET', '/api/puppies', { token: ownerToken });
check('主人看到小狗且余额为 0', puppies.json.puppies?.[0]?.balance === 0, JSON.stringify(puppies.json));
const puppyId = puppies.json.puppies[0].user.id;

const add = await call('POST', '/api/coins/adjust', { token: ownerToken, body: { puppyId, amount: 50, type: 'add', note: '很乖' } });
check('加 50 币', add.json.balance === 50, JSON.stringify(add.json));

const over = await call('POST', '/api/coins/adjust', { token: ownerToken, body: { puppyId, amount: 999, type: 'deduct' } });
check('超额扣币被拒', over.status === 400, JSON.stringify(over.json));

const expires = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const item = await call('POST', '/api/items', { token: ownerToken, body: { name: '一起看电影', price: 30, expiresAt: expires } });
check('上架物品', item.status === 201, JSON.stringify(item.json));

const store = await call('GET', '/api/store', { token: puppyToken });
check('小狗看到货架与余额', store.json.balance === 50 && store.json.items?.length === 1, JSON.stringify(store.json));

const buy = await call('POST', `/api/items/${item.json.item.id}/purchase`, { token: puppyToken });
check('兑换后余额 20', buy.json.balance === 20, JSON.stringify(buy.json));

const status = await call('PUT', '/api/status', { token: puppyToken, body: { text: '今天很乖' } });
check('更新状态', status.status === 200, JSON.stringify(status.json));

const views = await call('GET', '/api/conversations', { token: puppyToken });
check('小狗有两个会话（团体 + 私聊）', views.json.views?.length === 2, JSON.stringify(views.json));
const dm = views.json.views.find((v) => v.conversation.type === 'dm');

const sent = await call('POST', `/api/conversations/${dm.conversation.id}/messages`, { token: puppyToken, body: { text: '主人晚上好' } });
check('发送私聊消息', sent.status === 201, JSON.stringify(sent.json));

const post = await call('POST', '/api/posts', { token: puppyToken, body: { text: '第一次看电影', images: [] } });
check('发布动态', post.status === 201, JSON.stringify(post.json));

const like = await call('POST', `/api/posts/${post.json.post.id}/like`, { token: ownerToken });
check('主人点赞', like.json.post?.likedBy?.length === 1, JSON.stringify(like.json));

const comment = await call('POST', `/api/posts/${post.json.post.id}/comments`, { token: ownerToken, body: { text: '周末去' } });
check('主人评论', comment.status === 201, JSON.stringify(comment.json));

const backup = await call('GET', '/api/backup', { token: ownerToken });
check('导出备份', backup.json.data?.users?.length === 2, JSON.stringify(backup.json).slice(0, 120));

console.log(failures === 0 ? '\n冒烟测试全部通过' : `\n冒烟测试失败 ${failures} 项`);
process.exit(failures === 0 ? 0 : 1);
