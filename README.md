# YourPuppy

一个可以自己部署的情侣/陪伴类小 App：主人和小狗两种角色，包含绑定、聊天、动态、状态、金币、商店和管理后台。前端是 React + Capacitor Android，后端是 Node.js + SQLite，图片存本地文件。

> 本仓库的源码不包含官方业务服务器地址、生产数据库、用户数据或发布签名。仓库里的空白 APK 不预置业务服务器，第一次打开会要求填写你自己部署的地址；官方发布的空白包另带一个只用于意见反馈回传的地址，普通自托管构建不设置 `PUPPY_FEEDBACK_URL` / `PUPPY_FEEDBACK_KEY` 即可完全去掉。

## 功能

- 主人 / 小狗双角色注册、登录、绑定与解绑
- 聊天、动态、状态、评论、图片消息
- 金币、商店、兑换记录
- 举报、拉黑、账号注销冷静期
- 意见反馈：官方包直接进主管理后台；空白包写入自己的后台，并可按构建配置回传到主后台
- 管理后台：公告、账号、举报、反馈、备份；反馈可按「官方包 / 空白包」分开筛选
- Android 本地缓存：文字、已看过的图片、首页/成员/金币/商店/我的页面离线可看
- 离线只读：断网时禁止加币、兑换、改资料、举报/拉黑；已读状态联网后同步
- 图片鉴权拉取，不暴露公开图片 URL

## 截图

以下均为合成测试账号，不含真实用户数据。

| 主人首页 | 小狗首页 |
| --- | --- |
| ![主人首页](docs/screenshots/主人首页.png) | ![小狗首页](docs/screenshots/小狗首页.png) |

| 团体动态 | 小狗商店 |
| --- | --- |
| ![团体动态](docs/screenshots/团体动态.png) | ![小狗商店](docs/screenshots/小狗商店.png) |

## 两个安装包

同一套源码构建两个包，功能和更新进度一致：

| | 官方包 | 空白包 |
| --- | --- | --- |
| 包名 | `com.puppy.app` | `com.yourpuppy.app` |
| 显示名 | Puppy | YourPuppy |
| 服务器 | 构建时预置 | 首次启动自己填 |
| 签名 | 官方私有签名 | 开源签名 |
| 发布位置 | 官方渠道 | GitHub Release |

本仓库只发布**空白包**和源码，不发布官方 APK。

空白包第一次启动会要求填写服务器；填 `http://` 会显示明文传输风险提示，勾选后才能继续：

![连接服务器](docs/screenshots/YourPuppy-连接服务器.png)

## 用 Docker Compose 部署（推荐）

要求：一台有公网 IP 的 Linux 服务器、已解析的域名、Docker 与 Docker Compose 插件。

```bash
git clone https://github.com/YiDiandianBL/YourPuppy.git
cd YourPuppy
cp .env.example .env
# 编辑 .env：至少改 APP_DOMAIN 和 ADMIN_PASSWORD
docker compose up -d --build
```

Caddy 会自动申请 HTTPS 证书。启动后：

- App 服务器地址：`https://你的域名`
- 管理后台：`https://你的域名/admin`
- 健康检查：`https://你的域名/api/health`

数据保存在 Docker volume `yourpuppy_puppy-data`，包含 SQLite 数据库和图片。升级时：

```bash
git pull
docker compose up -d --build
```

升级前建议备份：

```bash
docker run --rm -v yourpuppy_puppy-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/puppy-backup-$(date +%F).tar.gz -C /data .
```

### 只有 HTTP、没有域名

把 `.env` 里的 `APP_DOMAIN` 改成 `:80`，Caddy 会只监听 80 端口：

```env
APP_DOMAIN=:80
```

App 里填 `http://服务器IP` 时会显示明文传输风险提示，需要手动勾选确认。**正式给多人使用请务必上 HTTPS。**

### 不用 Docker

见 [docs/DEPLOY.md](docs/DEPLOY.md) 的 systemd + Nginx/Caddy 方式。

## 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `ADMIN_PASSWORD` | 是 | 管理后台密码，至少 20 位随机字符串；不设置会拒绝启动 |
| `APP_DOMAIN` | Compose 必填 | Caddy 使用的域名；`:80` 表示纯 HTTP |
| `CLIENT_KEY` | 否 | 客户端标识；填了以后 App 要填同样的值。只挡普通浏览器，不是安全边界 |
| `FEEDBACK_RELAY_KEY` | 否 | 主服务器接收空白包反馈回传的共享密钥；普通自托管实例不要设置 |
| `SOURCE_URL` | 否 | 管理后台页脚的开源代码地址 |
| `PORT` | 否 | 服务端口，Compose 内固定 8080 |
| `DB_FILE` | 否 | SQLite 路径，默认 `/data/puppy.db` |
| `MEDIA_DIR` | 否 | 图片目录，默认 `/data/media` |
| `APK_DIR` | 否 | APK 与 `version.json` 目录，默认 `/data/apk` |
| `STATIC_DIR` | 否 | 管理后台静态文件目录，默认 `/app/dist` |
| `ALLOW_IMPORT` | 否 | 是否允许导入备份，默认 `0` |
| `MIGRATE_MEDIA` | 否 | 启动时把历史 data URL 图片迁到文件，默认开启 |

## 本地开发

要求 Node.js 22+。

```bash
npm install
npm run dev          # 前端开发服务器
npm run server       # 后端，默认 23872
```

前端默认把 `/api` 代理到 `http://127.0.0.1:23872`。

```bash
npm run typecheck
npm test             # 前端 127 项
npm run test:api     # 后端 51 项
```

## 构建 Android APK

要求 JDK 21、Android SDK，并设置 `JAVA_HOME`、`ANDROID_HOME`（或在 `android/local.properties` 写 `sdk.dir`）。

### 空白包（发布到 GitHub）

先生成自己的签名：

```bash
keytool -genkeypair -v -keystore android/yourpuppy-release.keystore \
  -alias yourpuppy -keyalg RSA -keysize 2048 -validity 10000
```

创建 `android/keystore-open.properties`（不要提交）：

```properties
storeFile=../yourpuppy-release.keystore
storePassword=你的密码
keyAlias=yourpuppy
keyPassword=你的密码
```

构建：

```bash
PUPPY_KEYSTORE_PROPERTIES=android/keystore-open.properties \
node scripts/build-android.mjs yourpuppy
```

如果这是你发布的空白包，并且希望把反馈额外回传到你的主管理后台，再加上：

```bash
PUPPY_FEEDBACK_URL=https://你的主服务器 \
PUPPY_FEEDBACK_KEY=你的回传密钥 \
node scripts/build-android.mjs yourpuppy
```

回传只包含反馈正文、来源（官方包/空白包）、版本号和包名，不包含账号、token、聊天或图片。普通自托管者不设置这两个变量即可完全关闭回传。

产物：`release/YourPuppy-v2.0.0.b.apk`。

### 官方包（仅维护者）

```bash
PUPPY_API_BASE=https://你的服务器 \
PUPPY_CLIENT_KEY=你的客户端KEY \
PUPPY_KEYSTORE_PROPERTIES=android/keystore.properties \
PUPPY_VERSION_CODE=17 \
PUPPY_VERSION_NAME=2.0.0.a \
node scripts/build-android.mjs official
```

构建脚本会先 `vite build`，再 `cap sync android`，最后 `assembleRelease`。所有地址和密钥都来自环境变量，不写进源码。

## 目录

```
src/                 React 前端
server/              Node.js API、SQLite、图片存储
android/             Capacitor Android 工程
public/admin.html    管理后台（单文件）
Dockerfile           Node 运行镜像
docker-compose.yml   App + Caddy
Caddyfile            HTTPS 反向代理
docs/DEPLOY.md       不用 Docker 的部署方式
```

## 安全说明

- 没有端到端加密。服务器管理员能读到聊天和图片，请只部署在自己信任的机器上。
- 空白包允许 `http://`，但会强制显示风险提示；公网使用请配 HTTPS。
- `CLIENT_KEY` 只能挡住不会伪造请求头的普通浏览器，不能当作鉴权。
- `ADMIN_PASSWORD` 必须改成长随机密码；默认示例密码不存在。
- 反馈回传接口只接收反馈正文、来源和版本元数据，不接收账号、token、聊天或图片；主服务器仍应设置 `FEEDBACK_RELAY_KEY` 并保留限速。
- 备份文件包含数据库和图片，请按敏感数据保管。
- 图片通过 App 带 token 拉取，不提供公开图片 URL；但服务器文件系统本身仍应限制访问权限。

## 许可证

[AGPL-3.0](LICENSE)。如果你修改后作为网络服务提供，需要按 AGPL 向用户提供对应源码。
