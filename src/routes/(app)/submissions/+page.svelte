<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import Plus from '@lucide/svelte/icons/plus';
	import Send from '@lucide/svelte/icons/send';
	import { toast } from 'svelte-sonner';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Empty from '$lib/components/ui/empty';
	import { localizeHref } from '$lib/paraglide/runtime';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const statusLabel = {
		draft: '草稿',
		submitted: '审核中',
		approved: '已通过',
		rejected: '已拒绝'
	} as const;

	const title = (submission: PageData['submissions'][number]) =>
		submission.translations.find((item) => item.lang === submission.currentLanguage)?.title ??
		submission.translations[0]?.title ??
		'未命名 Folio';

	const actionWithToast: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update({ reset: false });
			if (result.type === 'success') toast.success(result.data?.message ?? '操作成功。');
			else if (result.type === 'failure') toast.error(result.data?.message ?? '操作失败。');
		};
	};
</script>

<section class="min-w-0 flex-1 overflow-y-auto px-5 pt-8 pb-28 sm:px-8 lg:px-12 lg:py-12">
	<div class="mx-auto grid max-w-6xl gap-8 xl:grid-cols-[17rem_minmax(0,1fr)]">
		<aside class="flex flex-col gap-5">
			<div class="flex items-center justify-between gap-4">
				<div>
					<p class="text-xs tracking-[0.18em] text-muted-foreground uppercase">Your work</p>
					<h1 class="mt-2 font-serif text-2xl">我的投稿</h1>
				</div>
				<form method="POST" action="?/create">
					<Button type="submit" size="icon" aria-label="创建投稿"><Plus /></Button>
				</form>
			</div>

			{#if data.submissions.length}
				<nav class="flex flex-col gap-2" aria-label="投稿列表">
					{#each data.submissions as submission (submission.id)}
						<a
							href={resolve(localizeHref(`/submissions?id=${submission.id}`) as Pathname)}
							class={[
								'flex flex-col gap-2 rounded-xl border px-4 py-3 transition-colors',
								data.selected?.id === submission.id
									? 'border-primary/25 bg-card shadow-xs'
									: 'border-transparent hover:bg-card/60'
							]}
						>
							<span class="truncate font-serif text-sm">{title(submission)}</span>
							<span class="flex items-center gap-2">
								<Badge variant="secondary">{statusLabel[submission.status]}</Badge>
								{#if submission.folio?.isPublic}<Badge>已发布</Badge>{/if}
							</span>
						</a>
					{/each}
				</nav>
			{:else}
				<p class="text-sm leading-6 text-muted-foreground">
					还没有投稿。创建一份草稿，让想法慢慢成形。
				</p>
			{/if}
		</aside>

		<div class="min-w-0">
			{#if data.selected}
				{@const submission = data.selected}
				<div class="flex flex-col gap-6">
					<div class="flex flex-wrap items-start justify-between gap-4">
						<div>
							<div class="flex items-center gap-2">
								<Badge variant="secondary">{statusLabel[submission.status]}</Badge>
								{#if submission.folio?.isPublic}<Badge>已发布</Badge>{/if}
							</div>
							<h2 class="mt-3 font-serif text-3xl">{title(submission)}</h2>
							<p class="mt-2 text-sm text-muted-foreground">投稿 ID · {submission.id}</p>
						</div>

						{#if submission.status === 'approved'}
							<div class="flex flex-wrap gap-2">
								<form method="POST" action="?/publication" use:enhance={actionWithToast}>
									<input type="hidden" name="id" value={submission.id} />
									<input
										type="hidden"
										name="public"
										value={submission.folio?.isPublic ? 'false' : 'true'}
									/>
									<Button type="submit" variant="outline">
										{submission.folio?.isPublic ? '取消发布' : '发布'}
									</Button>
								</form>
								<form method="POST" action="?/edit" use:enhance={actionWithToast}>
									<input type="hidden" name="id" value={submission.id} />
									<Button type="submit" variant="outline">
										<FilePenLine data-icon="inline-start" />再次编辑
									</Button>
								</form>
							</div>
						{:else if submission.status === 'rejected'}
							<form method="POST" action="?/edit" use:enhance={actionWithToast}>
								<input type="hidden" name="id" value={submission.id} />
								<Button type="submit"><FilePenLine data-icon="inline-start" />修改投稿</Button>
							</form>
						{/if}
					</div>

					{#if submission.reviewMessage}
						<Alert.Root variant={submission.status === 'rejected' ? 'destructive' : 'default'}>
							<Alert.Title>审核意见</Alert.Title>
							<Alert.Description>{submission.reviewMessage}</Alert.Description>
						</Alert.Root>
					{/if}

					<Card.Root>
						<Card.Header>
							<Card.Title>Folio 内容</Card.Title>
							<Card.Description>
								{submission.status === 'draft'
									? '保存草稿后再提交审核。'
									: '当前状态下内容仅供查看。'}
							</Card.Description>
						</Card.Header>
						<Card.Content>
							{#if submission.status === 'draft'}
								<form
									method="POST"
									action="?/save"
									enctype="multipart/form-data"
									use:enhance={actionWithToast}
									class="flex flex-col gap-8"
								>
									<input type="hidden" name="id" value={submission.id} />
									<FolioSubmissionFields {submission} />
									<div class="flex flex-wrap gap-2">
										<Button type="submit" variant="outline">保存草稿</Button>
										<Button type="submit" formaction="?/saveAndSubmit">
											<Send data-icon="inline-start" />保存并提交审核
										</Button>
									</div>
								</form>
							{:else}
								<FolioSubmissionFields {submission} editable={false} />
							{/if}
						</Card.Content>
					</Card.Root>
				</div>
			{:else}
				<Empty.Root class="min-h-[28rem] border">
					<Empty.Header>
						<Empty.Media variant="icon"><FilePenLine /></Empty.Media>
						<Empty.Title>写下你的第一份 Folio</Empty.Title>
						<Empty.Description>从一份安静的草稿开始，完成后提交给管理员审核。</Empty.Description>
					</Empty.Header>
					<Empty.Content>
						<form method="POST" action="?/create">
							<Button type="submit"><Plus data-icon="inline-start" />创建投稿</Button>
						</form>
					</Empty.Content>
				</Empty.Root>
			{/if}
		</div>
	</div>
</section>
