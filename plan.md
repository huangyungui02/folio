# Folio 页面与功能迁移计划

## 目标与边界

将 `velune/web` 的 Folio 页面迁入本项目：公开首页、Folio 详情、登录、体验页和仅管理现有
Drizzle 字段的后台。页面使用现有 SvelteKit、Better Auth、Paraglide、Neon/Drizzle 与 Cloudflare
Workers；不保留 Supabase Auth、PostgREST、Storage 或外部 Agent 转发。

已确认的数据约束：每个 `folio_run` 必须关联一个 `folio`，每条
`folio_run_message` 必须关联一个 `folio_run`；souler 通过 `folio → souler` 推导。
不迁移 Velune/Supabase 的任何数据或图片；新站从空白内容开始，且只从上线后的 Better Auth 用户开始记录体验数据。

## 上线前需确认的产品决策

图片全部公开访问。R2 bucket 绑定专用 Cloudflare 自定义媒体域名 `media.echoversa.com`，
不使用 `r2.dev` 或 Worker 读取代理；后台仍通过受保护的 server action 和 R2 binding 写入对象。

## 分阶段实施与验收

每个阶段完成后先运行针对性验证与手动验收，再进入下一阶段；不将尚未配置的 R2 或 DeepSeek 阻塞基础
页面和后台的交付。

## 实施状态（2026-07-12）

- 阶段 1 已验收：空白 Neon schema 已通过 `pnpm db:push` 同步；Better Auth 邮箱密码登录和
  `admin`/`user` 角色有效；R2 custom domain 与本地环境变量已配置。
- 阶段 2 已验收：`/admin` 可管理 Themes、Soulers 和 Folios 的现有字段，包含双语翻译、别名、主题
  关联、活跃 prompt 和 R2 原图上传/替换/删除。所有后台读取与写入均校验 Better Auth `admin` 角色，
  发布状态会校验中英内容完整性。
- 本地 `MEDIA_BUCKET` 已设为 `remote: true`：本地开发的图片写入、替换和删除会直接作用于真实的
  `echoversa-folio-media` bucket；不再写入 `.wrangler/state` 的模拟 R2。
- 阶段 3 已实现，待手动验收：首页、`/folio/[id]` 与 `/login` 已改为 Drizzle/R2 驱动的中英文页面，
  并迁入旧站的暖纸色、衬线阅读风格、响应式结构与深浅色切换；`/admin` 也已统一为 Folio 工作室风格。
  首页 Hero 已按后续确认迁入旧站 `static/folio/hero.jpg`；其余内容数据、媒体及静态图片仍不迁移。
- 下一步：手动验收阶段 3 的中英页面、空状态、图片变体与窄屏布局；验收后进入阶段 4 的 DeepSeek
  Folio Agent 体验。

### 阶段 1：基础与权限

1. **建立空白数据基线**
   - 使用 `pnpm db:push` 将当前 Drizzle schema 直接同步至新的 Neon 数据库，建立 soulers、aliases、souler translations、
     folios、translations、themes、theme translations、folio themes、prompts 与 run/message 表。
   - 不迁移 Velune/Supabase 的用户、内容、历史 run、消息或任何图片；所有内容均从新后台新增。
   - 为没有公开 Folio、翻译、主题或图片的空白初始状态提供明确的界面与后台引导。

2. **配置 R2 媒体层**
   - 在 `wrangler.jsonc` 添加 `MEDIA_BUCKET` R2 binding，绑定已创建的生产 bucket
     `echoversa-folio-media`；配置最小权限凭据与本地/预览环境。
   - 在 R2 bucket 上配置公开自定义媒体域名，禁用 `r2.dev`；启用 Smart Tiered Cache，并对媒体域名
     创建 Cache Rule，确保所有图片请求都可由 Cloudflare CDN 缓存。
   - R2 保存管理员上传的原图（PNG、JPEG 或 WebP），不在 Worker 内预转码；对象 key 使用不可变 UUID 版本，
     例如 `soulers/{id}/{version}.{extension}`、`folios/{id}/{version}.{extension}`。更新图片改用新 key，
     删除实体时清理该实体的历史对象。
   - 在 `media.echoversa.com` 所属 Cloudflare zone 的 **Images > Transformations** 启用远程图片变换；页面请求时由 Cloudflare 从
     `https://media.echoversa.com` 获取原图，按实际显示用途裁剪、缩放与自动选择交付格式；Cloudflare CDN 缓存
     原图及每个变体，避免重复读取 R2。当前不限制上传格式/尺寸，也不预设或限制变体规格；上线后再依据真实
     用量决定是否增加约束。
   - 数据库中的 `avatar`、`cover_image` 保存 R2 原图对象 key，由服务端生成原图 URL 和变体 URL；不增加
     `/media/[...key]` 读取路由或图片鉴权。
   - 从空 bucket 开始，仅通过新后台上传图片；验证原图 URL、变体 URL、缓存命中和替换/删除流程。

3. **完成 Better Auth 的 SvelteKit 集成**
   - 添加 Better Auth route handler、server hook 与类型化 session 获取；所有受保护的 route/action
     从 Better Auth session 取得用户身份，不信任表单中的 user id。
   - 启用 Better Auth admin plugin，以 `admin`/`user` 角色实施后台 RBAC；重新生成 Better Auth 的
     Drizzle schema 后以 `pnpm db:push` 同步。首位管理员注册后，由账号所有者在 Neon 中将该用户的 `users.role`
     手动设为 `admin`；管理员邮箱不写入仓库或 Worker 环境变量。
   - 将旧登录/注册页改为 Better Auth email/password 调用，保留安全的 `redirectTo` 校验、表单错误和
     登出行为。
   - 配置可信来源、生产 `ORIGIN`/secret，并验证 `/api/auth/ok`、注册、登录、登出与受保护体验页。

**阶段验收：** 新数据库与 R2 binding 可用；`media.echoversa.com` 的原图与 Cloudflare Images 变体均走
Cloudflare CDN；注册、登录、登出、
受保护路由和管理员角色校验均正常。

### 阶段 2：后台与内容录入

4. **建立 Drizzle 查询与后台权限边界**
   - 用 repository/query 层替代所有 Supabase 查询，按 locale 查询 folio、翻译、主题、prompt 和
     souler translations、souler aliases，严格过滤 `is_public`。
   - 使用 Better Auth admin role 校验管理员权限，并在每个后台 server action 中强制校验。
   - 公开状态校验要求每个 Souler、Folio 与 Theme 均同时具备简体中文和英文翻译；缺少任一翻译时不允许
     发布，避免页面混合语言。
   - 重建 `/admin`，只提供已存在字段的 CRUD：soulers、aliases、folios、translations、themes、
     souler translations、folio themes、prompts 及 R2 图片；删除 keywords/外部 souler 解析功能及其 UI。

**阶段验收：** 管理员可从空白状态创建并发布双语 Souler、Folio、Theme 与 prompt，且可上传、替换和删除
原图媒体并正确交付图片变体；非管理员无法执行任何后台写操作。

### 阶段 3：公开页面与本地化

5. **迁移共享 UI 与国际化基础**
   - 使用 shadcn-svelte CLI 补齐旧页面实际使用的 UI 组件，迁入必要的非生成组件与样式变量；不直接
     覆盖当前生成的 UI 目录。页面所需的 hero 与装饰图片重新提供，不复用旧站图片资产。
   - 将旧中文硬编码文案提取到 Paraglide 的英文与简体中文消息；链接、标题、错误、空状态、ARIA 文案
     和体验流事件均使用当前 locale。
   - 让 layout 维持当前 Paraglide 路由策略，并加入原站的深浅色主题支持（不引入 Supabase 依赖）。

6. **迁移公开路由**
   - 迁移 `/`、`/folio/[id]` 和 `/login` 的视觉与响应式布局；以 Drizzle load 函数和 R2 URL 替换
     Supabase select/storage 调用。
   - 对缺失翻译、缺少别名/图片和非公开 folio 提供明确的 locale 化空状态或 404。

**阶段验收：** 首页、Folio 详情和登录页在中英文下可用；公开查询、空状态、缺失翻译和响应式布局均正确。

### 阶段 4：Folio Agent 体验

7. **将 Folio Agent 原逻辑内聚到 SvelteKit**
   - 将原 Python Agent 的 Folio 范围等价实现为 server-only TypeScript 模块：加载公开 folio 与活跃
     prompt、构造本地化 system prompt、读取历史、解析 `<options>`/`<end>` 协议并生成 SSE。
   - 新增受保护 endpoint：开始体验时创建 `folio_run`；继续对话时验证 run 属于当前用户且其
     `folio_id` 与 URL 一致；用户/助手消息写入 `folio_run_messages`。
   - 仅安装并使用 `openai` Node SDK（不安装 LangChain 或 Qwen SDK），以
     `https://api.deepseek.com` 和 server-only `DEEPSEEK_API_KEY` 调用 `deepseek-v4-flash`；每次请求
     固定 `temperature: 0.5` 并关闭思考模式。实现前按 DeepSeek 当前兼容 API 确认关闭思考所需的扩展
     参数，并以集成测试验证流中不出现思考内容。
   - 流式转发 delta，持久化原始 assistant 输出；发生失败时删除未完成的新 run，并返回可本地化的 SSE
     error 事件。
   - 迁移体验页的 SSE 消费逻辑与 UI，移除 `/api/folio/[id]/[action]` 外部转发和任何 Supabase session
     token。

8. **验证、可访问性与发布准备**
   - 为查询、run 所属校验、SSE options/end 解析、媒体 key 验证和后台权限添加聚焦测试。
   - 手动覆盖中英两种 locale、窄屏、无图片/无翻译、未登录跳转、跨用户访问 run、R2 上传与删除、流式
     取消和 LLM 异常。
   - 运行 `pnpm check`、`pnpm lint`、`pnpm build`；在 Cloudflare 预览环境检查 R2 binding、环境变量、
     Better Auth cookie 和流式响应后再部署。

**阶段验收：** 已登录用户可完成 DeepSeek 流式体验；run/message 正确持久化，跨用户/跨 Folio 访问被拒绝，
并能处理取消、LLM 异常和结束状态。

## 最终完成标准

- 页面不再导入或调用 Supabase，且不存在外部 Agent API 转发。
- 后台只能管理当前 schema 支持的内容，所有写操作均受管理员授权保护。
- 图片均由新后台上传至 R2，并可通过自定义媒体域名公开读取和由 Cloudflare CDN/Tiered Cache 缓存。
- 体验对话在 SvelteKit 内完成鉴权、SSE 流式输出与 run/message 持久化，且不允许跨用户或跨 Folio 使用 run。
- 英文与简体中文均覆盖所有迁移页面的可见文案。
