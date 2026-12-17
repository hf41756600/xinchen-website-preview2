# 西湖心辰官网后端服务 API 与阿里云部署说明

本服务位于 `server/` 目录，基于 **Node.js 22 + Express + Knex**，单进程同时提供：
1. 官网静态页面托管与规范路由（含 `/docs`、`/api` 重定向至 `/`）；
2. 前台公开只读接口与招聘简历邮件直投接口；
3. 完整的管理后台 REST API（`/api/admin/*`，已做好鉴权、软删除、HTML XSS 清洗与阿里云 OSS 上传，供现有管理后台框架直接对接）。

---

## 一、快速启动

### 1. 本地开发（SQLite 零依赖，自动导入 30 篇论文 / 36 篇新闻 / 16 个岗位）
```bash
cd server
cp .env.example .env
npm install
npm run dev
# 访问 http://127.0.0.1:8080
```

### 2. 阿里云生产部署（Docker + 阿里云 RDS MySQL 8.0 + 阿里云 OSS + 企业邮箱 SMTP）
```bash
# 在仓库根目录构建单容器镜像
docker build -f server/Dockerfile -t xinchen-website:latest .

# 启动示例（环境变量建议通过阿里云 ACK Secret / ECS 环境注入）
docker run -d -p 8080:8080 \
  -e NODE_ENV=production \
  -e DB_CLIENT=mysql2 \
  -e DB_HOST=rm-xxxxxxxx.mysql.rds.aliyuncs.com \
  -e DB_PORT=3306 \
  -e DB_USER=xinchen \
  -e DB_PASSWORD='YOUR_RDS_PASSWORD' \
  -e DB_NAME=xinchen_website \
  -e JWT_SECRET='YOUR_32_CHAR_RANDOM_SECRET' \
  -e ADMIN_INIT_USERNAME=admin \
  -e ADMIN_INIT_PASSWORD='YOUR_STRONG_PASSWORD' \
  -e SMTP_DRY_RUN=false \
  -e SMTP_HOST=smtpdm.aliyun.com \
  -e SMTP_PORT=465 \
  -e SMTP_SECURE=true \
  -e SMTP_USER=noreply@xinchenai.com \
  -e SMTP_PASS='YOUR_SMTP_PASSWORD' \
  -e DEFAULT_HR_EMAIL=hr@xinchenai.com \
  -e OSS_REGION=oss-cn-hangzhou \
  -e OSS_BUCKET=your-oss-bucket \
  -e OSS_ACCESS_KEY_ID='YOUR_AK' \
  -e OSS_ACCESS_KEY_SECRET='YOUR_SK' \
  -e OSS_PUBLIC_BASE_URL=https://cdn.xinchenai.com \
  xinchen-website:latest
```

- 健康检查探针：`GET /healthz`（存活）、`GET /readyz`（含数据库连接检测）。
- 首次启动会自动建表（幂等）并导入现有 30 篇论文（含 7 篇双语深度博客）、36 篇新闻、16 个真实开放岗位及初始管理员账号。

---

## 二、前台公开接口（`/api` 与 `/api/v1` 等价）

| 方法与路径 | 说明 | 关键参数 / 返回 |
| --- | --- | --- |
| `GET /api/papers` | 研究论文列表 | `featured=1`（首页 3 篇）、`topic`、`q`、`page`、`pageSize`、`all=1` |
| `GET /api/papers/:id` | 单篇研究详情 | 返回 `{ data, prev, next }`（含 `content_html_zh/en`） |
| `GET /api/news` | 新闻列表 | `lang=zh\|en`（`en` 严格过滤 `title_en` 且 `content_html_en` 非空）、`featured=1`、`category`、`q`、`page`、`pageSize`、`all=1` |
| `GET /api/news/:id` | 单篇新闻详情 | 返回 `{ data, prev, next }` |
| `GET /api/careers` | 在招职位列表（脱敏，不含 `receive_email`） | `category`、`q`（覆盖标题/职责/要求）、`page`、`pageSize`、`all=1` |
| `GET /api/careers/:id` | 职位详情 | 返回 `{ data, prev, next }` |
| `GET /api/captcha` | 获取服务端图形验证码 | 返回 `{ captchaId, svg, expiresInSec }`（5 分钟有效、单次消费） |
| `POST /api/careers/apply` | 简历投递（`multipart/form-data`） | 字段：`jobId, name, dialCode, phone, school, major, email, captchaId, captcha, privacyAgreed`；文件：`resume`（必填 ≤10MB）、`attachments`（选填，总计 ≤20MB）；同 IP 限流 5 次/小时；校验真实文件头魔数，直发岗位接收邮箱或默认 HR 邮箱，**不落盘、不入库** |

---

## 三、管理后台接口（供现有管理后台框架对接）

鉴权方式：调用 `POST /api/admin/auth/login` 后同时下发 **`HttpOnly` Cookie（`xc_admin_token`，7 天有效）** 与响应体 **`token`**（支持 `Authorization: Bearer <token>`），跨域后台请在 `CORS_ORIGINS` 中配置后台域名。

### 1. 登录与账号
- `POST /api/admin/auth/login` — `{ username, password }`
- `POST /api/admin/auth/logout`
- `GET /api/admin/auth/me`
- `POST /api/admin/auth/change-password` — `{ oldPassword, newPassword }`

### 2. 图片上传（自动路由阿里云 OSS / 本地 `/uploads`）
- `POST /api/admin/upload` — `multipart/form-data` 字段名 `file`（`jpg/png/webp/gif` ≤ 10MB，校验魔数），返回 `{ ok, url, storage, key }`

### 3. 研究论文管理（PRD §4.2）
- `GET /api/admin/papers?status=all|published|draft&q=` — 返回 `{ items, total, homeFeaturedCount }`
- `GET /api/admin/papers/:id`
- `POST /api/admin/papers` — 服务端自动白名单清洗 `content_html_zh` / `content_html_en`
- `PUT /api/admin/papers/:id`
- `PATCH /api/admin/papers/:id/status` — `{ status, is_home_featured }`
- `DELETE /api/admin/papers/:id` — 软删除（写 `deleted_at`）

### 4. 新闻管理（PRD §4.3）
- `GET /api/admin/news?status=&category=&q=` — 返回 `{ items, total, homeFeaturedCount }`（每条含 `has_en`）
- `GET /api/admin/news/:id`
- `POST /api/admin/news` — 服务端自动白名单清洗 `content_html_zh` / `content_html_en`
- `PUT /api/admin/news/:id`
- `PATCH /api/admin/news/:id/status` — `{ status, is_pinned, pin_order, is_home_featured }`
- `DELETE /api/admin/news/:id` — 软删除

### 5. 招聘管理与全局邮箱配置（PRD §4.4）
- `GET /api/admin/careers?status=&category=&q=` — 返回完整字段含 `receive_email`
- `GET /api/admin/careers/:id`
- `POST /api/admin/careers` — 自动校验逗号分隔的 `receive_email`（兼容中英文逗号）
- `PUT /api/admin/careers/:id`
- `PATCH /api/admin/careers/:id/status` — `{ status }`
- `DELETE /api/admin/careers/:id` — 软删除
- `GET /api/admin/settings` — 获取全局配置（`default_hr_email`）
- `PUT /api/admin/settings` — `{ default_hr_email }`（保存时校验邮箱格式）

### 6. API 开放平台一期：审核与配额管理（内置管理页 `/admin/api`）
- `GET /api/admin/api-users?status=all|applying|pass|owe|ban&q=&page=&pageSize=` — 获取开发者申请列表、各状态计数与默认配额配置
- `POST /api/admin/api-users/:id/review` — 审核与配额操作：
  - `{ "action": "approve" }`：一键通过，自动签发 `sk-xc-...` 密钥、发放初始免费 Token 额度（默认 `1,000,000`）与 `20 RPM` 限流，并自动发送短信/邮件通知
  - `{ "action": "recharge", "addTokens": 1000000 }`：追加充值 Token 配额（仅支持正整数累加，不可扣减已有配额；若原为耗尽 `owe` 状态自动恢复为 `pass`）
  - `{ "action": "update_limits", "rpmLimit": 60, "tpmLimit": 200000 }`：编辑账号 RPM / TPM 速率限制与备注（配额只读，不可扣减）
  - `{ "action": "ban" }` / `{ "action": "unban" }`：立即停用或恢复该账号下的 API Key

---

## 四、开发者控制台与模型网关对接接口（API 开放平台一期）

### 1. 开发者控制台接口（前台页面 `/api-console.html`，开发文档页 `/docs.html`）
- `POST /api/dev/auth/send-code` — `{ account, captchaId, captcha }`（支持中国大陆手机号或电子邮箱，消费单次图形验证码后下发 6 位动态码）
- `POST /api/dev/auth/login` — `{ account, code, policyAgreed: true }`（下发 `HttpOnly` Cookie `xc_dev_token` 与 Bearer Token，与管理后台权限严格隔离）
- `POST /api/dev/auth/logout`
- `GET /api/dev/console` — 获取当前开发者状态（`none / applying / pass / owe / ban`）、脱敏 Key、总额度/已用/剩余 Token 及 RPM 限流
- `POST /api/dev/apply` — `{ name, enterprise, email, reason }`（提交试用申请，留存企业与场景线索）
- `GET /api/dev/key/reveal` — 查看当前生效的完整 `sk-xc-...` 密钥
- `POST /api/dev/key/reset` — 重置生成新密钥（旧密钥立即失效）

### 2. 模型推理网关内部鉴权与扣额接口（供推理服务调用）
在请求头携带 `X-Gateway-Secret: <GATEWAY_INTERNAL_SECRET>`（或 `Authorization: Bearer <GATEWAY_INTERNAL_SECRET>`）：

- **推理前鉴权与限流校验**：`POST /api/internal/gateway/authorize`
  - 请求体：`{ "apiKey": "sk-xc-...", "estimatedTokens": 0 }`
  - 返回码：
    - `200`：`{ ok: true, userId, keyId, tier, tokenRemaining, rpmLimit, rpmRemaining }`
    - `401`（`invalid_api_key`）：密钥无效或已被重置
    - `402`（`insufficient_quota`）：固定免费 Token 额度已耗尽
    - `403`（`account_disabled`）：账号未审核通过或已被停用
    - `429`（`rate_limit_exceeded`）：触发 60 秒滑窗 RPM / TPM 限流（响应头含 `Retry-After` 秒数，不扣减额度）
- **推理后幂等扣减额度**：`POST /api/internal/gateway/consume`
  - 请求体：`{ "apiKey": "sk-xc-...", "requestId": "req_xxx", "model": "westlake", "promptTokens": 120, "completionTokens": 380 }`
  - 按 `requestId` 严格幂等防重扣；当累计消耗达到 `token_quota` 时自动将用户状态置为 `owe`。
