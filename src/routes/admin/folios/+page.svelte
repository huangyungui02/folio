<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Check from '@lucide/svelte/icons/check';
	import Inbox from '@lucide/svelte/icons/inbox';
	import X from '@lucide/svelte/icons/x';
	import { toast } from 'svelte-sonner';
	import type { SubmitFunction } from '@sveltejs/kit';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Empty from '$lib/components/ui/empty';
	import * as Field from '$lib/components/ui/field';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import { Separator } from '$lib/components/ui/separator';
	import { Textarea } from '$lib/components/ui/textarea';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const statusLabel = {
		draft: '草稿',
		submitted: '待审核',
		approved: '已通过',
		rejected: '已拒绝'
	} as const;

	const title = (submission: PageData['submissions'][number]) =>
		submission.translations.find((item) => item.lang === submission.currentLanguage)?.title ??
		submission.translations[0]?.title ??
		'未命名 Folio';

	const themeName = (theme: PageData['themes'][number]) =>
		theme.translations.find((translation) => translation.lang === 'zh-Hans')?.name ??
		theme.translations[0]?.name ??
		theme.key;

	const soulerName = (souler: PageData['soulers'][number]) =>
		souler.translations.find((translation) => translation.lang === 'zh-Hans')?.name ??
		souler.translations[0]?.name ??
		souler.wikiId ??
		souler.id;

	const selectedThemeIds = $derived(
		new Set(data.selected?.folio?.themes.map((theme) => theme.themeId) ?? [])
	);

	const reviewWithToast: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update({ reset: false });
			if (result.type === 'success') toast.success(result.data?.message ?? '审核完成。');
			else if (result.type === 'failure') toast.error(result.data?.message ?? '审核失败。');
		};
	};
</script>

<main class="min-w-0 flex-1 overflow-y-auto bg-background px-6 py-10 text-foreground lg:px-12">
	<div class="mx-auto grid max-w-7xl gap-8 xl:grid-cols-[18rem_minmax(0,1fr)]">
		<aside class="flex flex-col gap-5">
			<div>
				<p class="text-xs tracking-[0.18em] text-muted-foreground uppercase">Review queue</p>
				<h1 class="mt-2 font-serif text-2xl">Folio 投稿审核</h1>
				<p class="mt-2 text-sm leading-6 text-muted-foreground">正式 Folio 统一由投稿审核生成。</p>
			</div>
			<nav class="flex flex-col gap-2" aria-label="投稿审核列表">
				{#each data.submissions as submission (submission.id)}
					<a
						href={resolve(`/admin/folios?id=${submission.id}`)}
						class={[
							'flex flex-col gap-2 rounded-xl border px-4 py-3 transition-colors',
							data.selected?.id === submission.id
								? 'border-primary/25 bg-card shadow-xs'
								: 'border-transparent hover:bg-card/60'
						]}
					>
						<span class="truncate font-serif text-sm">{title(submission)}</span>
						<span class="flex flex-wrap items-center gap-2">
							<Badge variant={submission.status === 'submitted' ? 'default' : 'secondary'}>
								{statusLabel[submission.status]}
							</Badge>
							{#if submission.folio?.isPublic}<Badge variant="outline">公开中</Badge>{/if}
						</span>
						<span class="truncate text-xs text-muted-foreground">{submission.user.email}</span>
					</a>
				{/each}
			</nav>
		</aside>

		<section class="min-w-0">
			{#if data.selected}
				{@const submission = data.selected}
				<div class="flex flex-col gap-6">
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div>
							<div class="flex items-center gap-2">
								<Badge variant={submission.status === 'submitted' ? 'default' : 'secondary'}>
									{statusLabel[submission.status]}
								</Badge>
								{#if submission.folio?.isPublic}<Badge variant="outline">正式版公开中</Badge>{/if}
							</div>
							<h2 class="mt-3 font-serif text-3xl">{title(submission)}</h2>
							<p class="mt-2 text-sm text-muted-foreground">
								投稿人：{submission.user.name} · {submission.user.id}
							</p>
						</div>
					</div>

					{#if submission.reviewMessage}
						<Alert.Root variant={submission.status === 'rejected' ? 'destructive' : 'default'}>
							<Alert.Title>最近审核意见</Alert.Title>
							<Alert.Description>{submission.reviewMessage}</Alert.Description>
						</Alert.Root>
					{/if}

					<Card.Root>
						<Card.Header>
							<Card.Title>投稿内容</Card.Title>
							<Card.Description>标题、正文、方向和规则按投稿原文只读展示。</Card.Description>
						</Card.Header>
						<Card.Content>
							<FolioSubmissionFields {submission} editable={false} />
						</Card.Content>
					</Card.Root>

					<Card.Root>
						<Card.Header>
							<Card.Title>正式关联与审核</Card.Title>
							<Card.Description>
								投稿主题和相关人物只作参考；下面的选择才会写入正式 Folio。
							</Card.Description>
						</Card.Header>
						<Card.Content class="flex flex-col gap-8">
							<Alert.Root>
								<Alert.Title>投稿参考</Alert.Title>
								<Alert.Description>
									主题：{submission.themes.map((theme) => theme.name).join('、') || '未填写'}<br />
									相关人物：{submission.relatedPerson || '未填写'}
								</Alert.Description>
							</Alert.Root>

							{#if submission.status === 'submitted'}
								<form
									method="POST"
									action="?/approve"
									use:enhance={reviewWithToast}
									class="flex flex-col gap-7"
								>
									<input type="hidden" name="id" value={submission.id} />
									<Field.Field>
										<Field.FieldLabel for="review-souler">正式相关人物</Field.FieldLabel>
										<NativeSelect
											id="review-souler"
											name="souler_id"
											value={submission.folio?.soulerId ?? ''}
											class="w-full"
										>
											<option value="">不关联</option>
											{#each data.soulers as souler (souler.id)}
												<option value={souler.id}>{soulerName(souler)}</option>
											{/each}
										</NativeSelect>
									</Field.Field>

									<Field.FieldSet>
										<Field.FieldLegend variant="label">正式主题</Field.FieldLegend>
										<Field.FieldDescription
											>可自由选择，不受投稿参考词数量限制。</Field.FieldDescription
										>
										<Field.FieldGroup class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
											{#each data.themes as theme (theme.id)}
												<Field.Field orientation="horizontal">
													<Checkbox
														id={`review-theme-${theme.id}`}
														name="theme_ids"
														value={theme.id}
														checked={selectedThemeIds.has(theme.id)}
													/>
													<Field.FieldLabel for={`review-theme-${theme.id}`}>
														{themeName(theme)}
													</Field.FieldLabel>
												</Field.Field>
											{/each}
										</Field.FieldGroup>
									</Field.FieldSet>

									<Field.Field orientation="horizontal">
										<Checkbox
											id="review-publish-on-approval"
											name="publish_on_approval"
											checked={submission.publishOnApproval}
										/>
										<Field.FieldContent>
											<Field.FieldLabel for="review-publish-on-approval">
												审核通过后立即发布
											</Field.FieldLabel>
										</Field.FieldContent>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="approval-message">通过消息（可选）</Field.FieldLabel>
										<Textarea id="approval-message" name="review_message" rows={4} />
									</Field.Field>
									<Button type="submit" class="self-start">
										<Check data-icon="inline-start" />通过投稿
									</Button>
								</form>

								<Separator />

								<form
									method="POST"
									action="?/reject"
									use:enhance={reviewWithToast}
									class="flex flex-col gap-4"
								>
									<input type="hidden" name="id" value={submission.id} />
									<Field.Field>
										<Field.FieldLabel for="rejection-message">拒绝原因</Field.FieldLabel>
										<Textarea id="rejection-message" name="review_message" rows={4} required />
										<Field.FieldDescription>请清楚说明需要投稿者修改的内容。</Field.FieldDescription
										>
									</Field.Field>
									<Button type="submit" variant="destructive" class="self-start">
										<X data-icon="inline-start" />拒绝投稿
									</Button>
								</form>
							{:else}
								<p class="text-sm leading-6 text-muted-foreground">
									只有待审核状态可以通过或拒绝。
								</p>
							{/if}
						</Card.Content>
					</Card.Root>
				</div>
			{:else}
				<Empty.Root class="min-h-[32rem] border">
					<Empty.Header>
						<Empty.Media variant="icon"><Inbox /></Empty.Media>
						<Empty.Title>暂无投稿</Empty.Title>
						<Empty.Description>用户提交 Folio 后会出现在这里。</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{/if}
		</section>
	</div>
</main>
