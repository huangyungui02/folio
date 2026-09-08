# Folio AI 使用期限改为额度制——技术实施方案

## 1. 结论与推荐方案

现有系统以 `users.access_expires_at` 判断使用期限：新用户默认获得 3 天；期限结束后，服务端拒绝“开始体验”和“继续对话”两个 AI 写入接口。它不会禁止浏览内容、账户页或既有体验记录。

推荐改为以下规则：

- 新用户注册时获得 100 AI 额度。
- 上线迁移时，将所有已经注册的用户（包括管理员）统一设置为 100 额度。
- 自动生成的开场 assistant message 也算一次 AI 生成，成功后扣 1。
- 此后每成功生成并保存一条 assistant message，扣 1；用户输入的 message 不扣额度。
- 模型报错、响应格式错误、数据库保存失败或用户主动停止时不扣额度。
- 余额为 0 时禁止新的 AI 生成；既有对话、历史记录、内容浏览和账户管理仍可访问。
- 产品文案使用“额度已用完”，不再使用“到期/使用期限”。额度本身不按时间失效。

现阶段不新增 reservation 表。额度属于免费体验次数，不涉及支付和财务对账，推荐采用“数据库原子预扣、失败补回”：请求开始前通过一条带 `credits > 0` 条件的 UPDATE 扣除 1，模型或保存失败时再加回 1。它足以防止多标签页或并发请求透支，实现和维护成本也更低。

## 2. 成功的精确定义

一条生成只有同时满足以下条件才算成功并最终消费 1 额度：

1. 模型流正常结束；
2. 返回内容通过现有 `parseFolioResponse` 校验，包括非空正文、完整 metadata、合法 options 和 state；
3. assistant message、可选的 user message 和 run 状态更新均成功提交到数据库；
4. 数据库事务提交后，服务端才发送 SSE `done` 事件。

额度会在请求开始前暂时扣除。模型调用成功但解析或持久化失败仍属于失败，必须补回额度。客户端收到中间 delta 不代表成功，唯一成功标志是服务端在消息事务提交后发送 `done`。

## 3. 数据模型

### 3.1 用户余额

在 `users` 表中用以下字段替换 `access_expires_at`：

- TypeScript 字段：`credits`
- PostgreSQL 字段：`credits integer not null default 100`
- 数据库约束：`credits >= 0`

统一使用简洁的 `credits` 命名，不再使用 `aiCreditsRemaining` 或 `ai_credits_remaining`。

Better Auth 配置中的字段应设为服务端所有：

- `type: 'number'`
- `required: true`
- `input: false`
- `returned: true`
- `defaultValue: 100`

Better Auth 的 `additionalFields.defaultValue` 负责应用层创建用户，但数据库也必须设置 `default 100`，保证非 Better Auth 写入等其他创建路径行为一致。

API 是否允许生成不能依赖 `locals.user.credits`。session 数据可能滞后，而且普通的读取后判断不能解决并发问题；额度服务必须在每次请求中直接执行原子条件更新。

### 3.2 暂不增加消费记录表

现阶段只在 `users.credits` 保存当前余额，不建立 reservation 或 ledger 表。

接受的边界是：如果 Worker 在预扣之后、执行补回之前被强制终止，可能偶发损失 1 额度；数据库提交结果未知时也可能出现极少量误差。对于当前免费赠送的 100 次体验额度，这个风险低于引入一整套预占、结算、回收状态机的复杂度。

出现以下任一需求时再升级为 reservation/ledger：

- 开始销售额度或需要财务对账；
- 管理员需要查看逐笔消费记录；
- AI 生成转为队列或后台异步任务；
- 不同模型或能力消耗不同额度；
- 业务要求一次额度都不能错账；
- 用户量和并发量显著增加。

### 3.3 兑换码

推荐保留现有兑换码入口，但把“增加天数”改为“增加额度”：

- 将 `access_redemptions` 表重命名为简洁的 `redemptions`；额度字段明确为 `redemptions.credits`，应用层也统一使用 `credits`，不使用 `days` 或 `amount` 别名；
- 管理后台表单、校验、service、repository 和返回结果中的 `days` 全部改名为 `credits`；
- 兑换事务先锁定用户，确保兑换码只使用一次，再原子增加 `users.credits`；
- 现有 20 位签名码 payload 中的 9-bit 数值字段也在代码中改名为 `credits`，编码格式保持不变。

由于签名和二进制布局不变，已经发出但尚未兑换的旧码仍可自然兑换：原 N 天数值按 N 额度处理，例如旧 30 天码增加 30 额度。已经兑换过的码继续由现有 code hash/唯一约束阻止重复使用。

历史兑换记录不参与用户余额初始化，也不需要按新规则回填或重新计算。单次迁移直接将 `access_redemptions` 重命名为 `redemptions`、删除 `days` 并新增可空的 `credits`；历史行的 `credits` 保持为空，所有新兑换记录都写入 `credits`。历史记录仍保留 code hash，因此不影响防止兑换码重复使用。

## 4. 服务端流程

### 4.1 原子预扣

在 `src/lib/server/credits/`（由现有 `access/` 语义化迁移而来）提供额度 repository/service API：

1. 先校验 folio 是否存在/可见；continue 请求还要校验 run 属于当前用户；
2. 执行单条原子条件更新，仅当余额大于 0 时扣除 1 并返回最新余额；
3. 没有返回记录时，不创建 run、不调用模型，抛出 `CreditsExhaustedError`；
4. start 请求在预扣成功后创建 run；如果创建失败，进入统一补回流程。

核心 SQL 语义如下：

```sql
UPDATE users
SET credits = credits - 1
WHERE id = $1 AND credits > 0
RETURNING credits;
```

检查和扣减发生在同一条语句中，因此余额为 1 时，即使两个请求并发到达，也严格只有一个请求能够成功。

路由将余额不足统一转换为 HTTP 403：

```json
{ "code": "CREDITS_EXHAUSTED", "message": "Your AI credits have been used up." }
```

### 4.2 成功完成

保留现有 `completeFolioRunTurn` 数据库事务，使它一次性完成：

- 锁定并确认 run 属于当前用户；
- 插入 user message（继续对话时）和 assistant message；
- 执行现有上下文压缩与 run 更新时间更新。

余额在请求开始时已经预扣，成功保存后不再重复扣减。message 事务提交后立即将本次请求的内存状态标记为 `completed`，然后再发送 SSE `done`。即使之后客户端断开或发送 `done` 失败，也不应补回额度，因为 assistant message 已经成功生成并保存。

### 4.3 失败补回

stream service 使用局部状态记录本次请求是否已经预扣、是否已经成功保存。只有“已经预扣且尚未成功保存”时才执行一次：

```sql
UPDATE users
SET credits = credits + 1
WHERE id = $1;
```

需要补回的情况包括：

- 模型 API 报错；
- 模型响应格式校验失败；
- user/assistant message 或 run 状态保存失败；
- 用户在消息保存完成前主动停止；
- start 创建 run 失败。

补回失败必须记录包含 user ID、folio ID、run ID 和错误信息的结构化日志，但不能掩盖原始生成错误。start 失败时可在补回后继续删除空 run。

局部状态能够避免同一个请求在多个 catch/finally 分支中重复补回。它不能覆盖 Worker 被强制终止等进程级故障，这是本阶段明确接受的简化边界。

## 5. API 与流式响应调整

涉及接口：

- `POST /api/folio/[id]/experience/start`
- `POST /api/folio/[id]/experience/messages`

调整建议：

- 删除基于 `getAccessStatus(locals.user.accessExpiresAt)` 的时间检查；
- service 在返回 stream 前完成原子预扣，因此余额不足可直接返回 403；
- `ready`/`done` 事件不携带余额，体验页不维护或展示剩余额度；
- `done` 必须在消息事务提交之后发送；
- 失败并完成补回后，`error` 事件只返回公开错误信息，不同步余额；
- 历史列表和已保存 run 的 GET 接口不做额度拦截。

## 6. 前端状态与交互

### 6.1 体验页

体验页不读取、不维护也不显示具体余额，只保留请求后的额度耗尽状态：

- 没有当前 run 时仍自动请求生成开场消息，由服务端原子预扣额度；
- 收到 `CREDITS_EXHAUSTED` 后把本页生成能力关闭；
- 额度耗尽时隐藏或禁用继续生成和“新的开始”，但继续展示已有消息与历史；
- 将“使用期已结束 / 去兑换”改为“AI 额度已用完 / 获取额度”。

### 6.2 账户页与管理后台

- 账户页把日期和 `Clock3` 展示改为整数余额，例如“AI 额度 / 100 次”；
- 兑换成功后显示“已增加 N 额度”，并刷新余额；
- 管理后台将天数快捷选项、范围校验和文案改为额度数量；建议快捷值为 10、50、100，自定义范围保持 1–511（受现有码 payload 限制）；
- 所有语言文件同步替换 access period/expired/days 相关文案和参数。

实施阶段需对每个修改过的 `.svelte` 和 `.svelte.ts` 文件运行 `svelte-autofixer`，之后再执行项目级检查。

## 7. 数据库迁移与发布顺序

使用一个 migration 一次性完成 schema 切换，不为旧 Worker 保留兼容窗口：

1. 在 `users` 新增 `credits`，默认 100、非空、带非负约束；
2. 显式执行 `UPDATE users SET credits = 100`，确保所有存量账户统一为 100，不继承原使用期限；
3. 将 `access_redemptions` 重命名为 `redemptions`，删除 `days`，新增可空的 `credits`，不回填历史兑换记录；
4. 删除 `users.access_expires_at`；
5. 使用 `bun run db:generate` 生成并人工审查 migration；
6. 使用 `bun run db:migrate:local` 在本地数据库执行 migration 测试；
7. 迁移后校验：用户数与 `credits = 100` 的用户数一致、不存在负余额，并且 `redemptions` 的历史 code hash 仍完整保留；
8. 部署新额度逻辑后关注 AI 生成及额度回退的异常日志。

## 8. 预计修改范围

- `src/lib/server/auth/schema.ts`：增加 `credits` 及数据库约束；
- `src/lib/server/auth/index.ts`：Better Auth additional field 默认值；
- `src/lib/server/credits/schema.ts`：定义 `redemptions` 额度兑换记录表；
- `src/lib/server/credits/repository.ts`：原子预扣、失败补回和充值；
- `src/lib/server/credits/service.ts`：领域错误和业务编排；
- `src/lib/server/db/schema.ts`：聚合新 schema；
- `src/lib/server/folio/experience/repository.ts`：保持 message/run 原子保存；
- `src/lib/server/folio/experience/service.ts`：生成前预扣、失败补回、成功后发送 SSE done；
- 两个 experience POST route：额度错误响应；
- experience page/state/types/components：仅保留额度耗尽交互，不读取或展示余额；
- account page/server 与兑换组件：余额展示和充值结果；
- admin codes page/server：从天数码改为额度码；
- `messages/*.json`：全部语言的额度文案；
- `drizzle/`：由 Drizzle Kit 生成并审查的迁移。

## 9. 测试方案与验收标准

### 单元与 repository 测试

- 新用户默认余额为 100；
- 存量用户迁移后无论原期限是否过期，余额都恰好为 100；
- 余额为 1 时两个并发预扣，严格只有一个成功，最终余额为 0；
- 余额为 0 时预扣失败，且不创建 run、不调用模型；
- 成功保存一条 assistant message 只消费一次；
- 模型异常、格式解析异常、数据库异常和 AbortSignal 取消都会补回额度；
- 成功保存 message 后，即使 SSE `done` 发送失败也不会补回额度；
- 兑换码只可使用一次，兑换 N 后余额原子增加 N；
- 旧未兑换码因编码布局不变而增加同数值额度；历史兑换记录无需回填，且仍能阻止同一 code hash 重复兑换。

### API/流测试

- start 成功生成开场 assistant message：100 → 99；
- continue 成功生成一条 assistant message：再减 1；
- 重试失败不扣，随后重试成功只扣 1；
- 最后 1 额度被预扣后，其他并发请求立即得到 `CREDITS_EXHAUSTED`；
- SSE `done` 只出现在数据库提交之后；
- 余额为 0 时仍能读取当前 run 和历史记录。

### UI 与项目级验证

- 账户页正确展示数据库中的最新余额；
- 成功、失败、停止、耗尽和兑换后的文案及按钮状态正确；
- 光明/深色主题、移动端/桌面端布局正常；
- 所有 locale key 完整且参数一致；
- 对修改过的 Svelte 文件运行 `svelte-autofixer`；
- 执行 `bun run check`、`bun run test`、`bun run lint` 和 `bun run build`。

## 10. 上线观测与回滚

正常的额度预扣、消费和补回不记录日志。仅在 AI 调用、响应解析、消息持久化、额度补回或失败清理发生异常时记录错误日志。`users.credits < 0` 作为数据库约束和按需排查项，理论上必须始终为 0。

回滚时不要直接恢复基于日期的业务判断，因为新系统运行期间已经产生额度消费，且单次迁移已删除 `access_expires_at`，二者无法无损互换。若需紧急回滚，先关闭 AI 写接口，再优先修复新逻辑；只有从迁移前备份恢复整库时，才恢复旧期限逻辑，避免双重计费。

## 11. 实施前默认采用的产品决策

1. “无法使用”仅指不能继续生成 AI message，浏览与历史读取不受影响；
2. 自动开场 assistant message 计费 1 额度；
3. 管理员同样初始化为 100 且同样扣费，不提供隐藏的无限额度特权；
4. 旧 N 天未兑换码向后兼容为 N 额度；
5. 新额度没有时间有效期，只有余额为 0 才停止生成；
6. 当前使用轻量的原子预扣/失败补回，不建立 reservation 表。
