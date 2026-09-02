<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import FilePenLine from '@lucide/svelte/icons/file-pen-line';
	import Send from '@lucide/svelte/icons/send';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import FolioSubmissionFields from '$lib/components/folio-submission-fields.svelte';
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let stage = $state(untrack(() => (data.submission.imageLandscapeUrl ? 4 : 2)));
	let selectedLanguage = $state<ContentLanguage>(untrack(() => data.submission.currentLanguage));
	let currentLanguage = $state<ContentLanguage>(untrack(() => data.submission.currentLanguage));
	let deleteDialogOpen = $state(false);

	const statusLabel = {
		draft: '草稿',
		submitted: '审核中',
		approved: '已通过',
		rejected: '已拒绝'
	} as const;

	const currentTranslation = $derived(
		data.submission.translations[data.submission.currentLanguage] ??
			Object.values(data.submission.translations)[0]
	);

	function translation(lang: ContentLanguage) {
		return data.submission.translations[lang];
	}

	function selectCurrentLanguage(event: Event) {
		currentLanguage = (event.currentTarget as HTMLSelectElement).value as ContentLanguage;
		selectedLanguage = currentLanguage;
	}

	const saveWithToast: SubmitFunction = ({ formElement }) => {
		return async ({ result, update }) => {
			if (result.type === 'success') {
				for (const input of formElement.querySelectorAll<HTMLInputElement>('input[type=file]')) {
					input.value = '';
				}
				const nextStep = result.data?.nextStep;
				if (typeof nextStep === 'number') stage = nextStep;
				toast.success(result.data?.message ?? '操作成功。');
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? '操作失败。');
			}
			await update({ reset: false });
		};
	};
</script>

<svelte:head>
	<title>{currentTranslation?.title ?? '投稿'} · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="min-w-0 flex-1 overflow-y-auto px-5 pt-8 pb-28 sm:px-8 lg:px-12 lg:py-12">
	<div class="mx-auto w-full max-w-4xl">
		<Button href={resolve('/submissions')} variant="ghost" class="-ml-2 text-muted-foreground">
			<ArrowLeft data-icon="inline-start" />返回投稿
		</Button>

		<header class="mt-7 mb-9 flex flex-wrap items-start justify-between gap-5">
			<div class="min-w-0">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant="secondary">{statusLabel[data.submission.status]}</Badge>
					{#if data.submission.folio?.isPublic}<Badge variant="outline">已发布</Badge>{/if}
				</div>
				<h1 class="mt-3 truncate font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
					{currentTranslation?.title ?? '未命名 Folio'}
				</h1>
				{#if currentTranslation?.subtitle}
					<p class="mt-2 text-sm leading-6 text-muted-foreground">{currentTranslation.subtitle}</p>
				{/if}
			</div>

			<div class="flex flex-wrap gap-2">
				{#if data.submission.status === 'approved'}
					<form method="POST" action="?/publication" use:enhance={saveWithToast}>
						<input
							name="public"
							type="hidden"
							value={data.submission.folio?.isPublic ? 'false' : 'true'}
						/>
						<Button type="submit" variant="outline">
							{data.submission.folio?.isPublic ? '取消发布' : '发布'}
						</Button>
					</form>
					<form method="POST" action="?/edit" use:enhance={saveWithToast}>
						<Button type="submit" variant="outline"
							><FilePenLine data-icon="inline-start" />再次编辑</Button
						>
					</form>
				{:else if data.submission.status === 'rejected'}
					<form method="POST" action="?/edit" use:enhance={saveWithToast}>
						<Button type="submit"><FilePenLine data-icon="inline-start" />修改投稿</Button>
					</form>
				{/if}
				<Button variant="destructive" onclick={() => (deleteDialogOpen = true)}>
					<Trash2 data-icon="inline-start" />删除
				</Button>
			</div>
		</header>

		<Dialog.Root bind:open={deleteDialogOpen}>
			<Dialog.Content class="sm:max-w-sm" closeLabel="关闭">
				<Dialog.Header>
					<Dialog.Title>删除这篇投稿？</Dialog.Title>
					<Dialog.Description>
						{#if data.submission.folio}
							这将同时删除已创建的正式 Folio 及其相关记录。此操作无法撤销。
						{:else}
							这将删除当前草稿及已上传的媒体。此操作无法撤销。
						{/if}
					</Dialog.Description>
				</Dialog.Header>
				<Dialog.Footer>
					<Button type="button" variant="outline" onclick={() => (deleteDialogOpen = false)}>
						取消
					</Button>
					<form method="POST" action="?/delete">
						<Button type="submit" variant="destructive">确认删除</Button>
					</form>
				</Dialog.Footer>
			</Dialog.Content>
		</Dialog.Root>

		{#if data.submission.status === 'draft'}
			<form
				method="POST"
				action="?/save"
				enctype="multipart/form-data"
				use:enhance={saveWithToast}
				class="flex flex-col gap-5"
			>
				<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
					<div class="mb-7 flex items-start gap-4">
						<span
							class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
							>1</span
						>
						<div>
							<h2 class="font-serif text-xl">基础内容</h2>
							<p class="mt-1 text-sm text-muted-foreground">
								当前语言的标题、副标题和简介均为必填。
							</p>
						</div>
					</div>

					<Field.FieldGroup>
						<Field.Field>
							<Field.FieldLabel for="submission-current-language">当前内容语言</Field.FieldLabel>
							<NativeSelect
								id="submission-current-language"
								name="current_language"
								value={currentLanguage}
								onchange={selectCurrentLanguage}
								class="w-full max-w-xs"
							>
								{#each CONTENT_LANGUAGES as lang (lang)}
									<option value={lang}>{localeNames[lang]}</option>
								{/each}
							</NativeSelect>
						</Field.Field>

						<Tabs.Root bind:value={selectedLanguage} class="w-full">
							<Tabs.List variant="line">
								{#each CONTENT_LANGUAGES as lang (lang)}
									<Tabs.Trigger value={lang}>{localeNames[lang]}</Tabs.Trigger>
								{/each}
							</Tabs.List>
							{#each CONTENT_LANGUAGES as lang (lang)}
								{@const content = translation(lang)}
								<Tabs.Content value={lang} class="pt-6">
									<Field.FieldGroup>
										<Field.Field>
											<Field.FieldLabel for={`submission-title-${lang}`}>标题</Field.FieldLabel>
											<Input
												id={`submission-title-${lang}`}
												name={`title_${lang}`}
												value={content?.title ?? ''}
												maxlength={128}
											/>
										</Field.Field>
										<Field.Field>
											<Field.FieldLabel for={`submission-subtitle-${lang}`}>副标题</Field.FieldLabel
											>
											<Input
												id={`submission-subtitle-${lang}`}
												name={`subtitle_${lang}`}
												value={content?.subtitle ?? ''}
												maxlength={500}
											/>
										</Field.Field>
										<Field.Field>
											<Field.FieldLabel for={`submission-introduction-${lang}`}
												>简介</Field.FieldLabel
											>
											<Textarea
												id={`submission-introduction-${lang}`}
												name={`introduction_${lang}`}
												value={content?.introduction ?? ''}
												rows={7}
											/>
										</Field.Field>
									</Field.FieldGroup>
								</Tabs.Content>
							{/each}
						</Tabs.Root>
					</Field.FieldGroup>
				</section>

				{#if stage >= 2}
					<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
						<div class="mb-7 flex items-start gap-4">
							<span
								class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground"
								>2</span
							>
							<div>
								<h2 class="font-serif text-xl">体验提示</h2>
								<p class="mt-1 text-sm text-muted-foreground">
									两项都可以留空，管理员会按投稿原文审核。
								</p>
							</div>
						</div>
						<div class="flex flex-col gap-6">
							<Field.Field>
								<Field.FieldLabel for="submission-direction">行为引导（可选）</Field.FieldLabel>
								<Textarea
									id="submission-direction"
									name="direction"
									value={data.submission.direction ?? ''}
									rows={6}
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel for="submission-rules">规则限制（可选）</Field.FieldLabel>
								<Textarea
									id="submission-rules"
									name="rules"
									value={data.submission.rules ?? ''}
									rows={6}
								/>
							</Field.Field>
						</div>
						{#if stage === 2}
							<div class="mt-7 flex justify-end border-t border-border/50 pt-5">
								<Button type="submit" name="next_step" value="3"
									>下一步<ArrowRight data-icon="inline-end" /></Button
								>
							</div>
						{/if}
					</section>
				{/if}

				{#if stage >= 3}
					<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
						<div class="mb-7 flex items-start gap-4">
							<span
								class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground"
								>3</span
							>
							<div>
								<h2 class="font-serif text-xl">图片与声音</h2>
								<p class="mt-1 text-sm text-muted-foreground">
									单个文件须小于 5 MB，4:3 图片为必填。
								</p>
							</div>
						</div>
						<div class="grid gap-6 md:grid-cols-2">
							<Field.Field>
								<Field.FieldLabel for="submission-landscape">4:3 图片（必填）</Field.FieldLabel>
								<Input
									id="submission-landscape"
									name="image_landscape_file"
									type="file"
									accept="image/png,image/jpeg,image/webp"
									required={!data.submission.imageLandscapeUrl}
								/>
								{#if data.submission.imageLandscapeUrl}
									<img
										class="aspect-[4/3] w-40 rounded-lg object-cover"
										src={data.submission.imageLandscapeUrl}
										alt="当前 4:3 投稿图片"
									/>
								{/if}
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel for="submission-portrait">3:4 图片（可选）</Field.FieldLabel>
								<Input
									id="submission-portrait"
									name="image_portrait_file"
									type="file"
									accept="image/png,image/jpeg,image/webp"
								/>
								{#if data.submission.imagePortraitUrl}
									<img
										class="aspect-[3/4] w-28 rounded-lg object-cover"
										src={data.submission.imagePortraitUrl}
										alt="当前 3:4 投稿图片"
									/>
									<Field.Field orientation="horizontal">
										<Checkbox id="remove-image-portrait" name="remove_image_portrait" />
										<Field.FieldLabel for="remove-image-portrait"
											>移除当前 3:4 图片</Field.FieldLabel
										>
									</Field.Field>
								{/if}
							</Field.Field>
							<Field.Field class="md:col-span-2">
								<Field.FieldLabel for="submission-bgm">背景音乐（可选）</Field.FieldLabel>
								<Input
									id="submission-bgm"
									name="bgm_file"
									type="file"
									accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.m4a"
								/>
								{#if data.submission.bgmUrl}
									<audio controls preload="metadata" src={data.submission.bgmUrl} class="w-full"
										><track kind="captions" /></audio
									>
									<Field.Field orientation="horizontal">
										<Checkbox id="remove-bgm" name="remove_bgm" />
										<Field.FieldLabel for="remove-bgm">移除当前背景音乐</Field.FieldLabel>
									</Field.Field>
								{/if}
							</Field.Field>
						</div>
						{#if stage === 3}
							<div class="mt-7 flex justify-end border-t border-border/50 pt-5">
								<Button type="submit" name="next_step" value="4"
									>下一步<ArrowRight data-icon="inline-end" /></Button
								>
							</div>
						{/if}
					</section>
				{/if}

				{#if stage >= 4}
					<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
						<div class="mb-7 flex items-start gap-4">
							<span
								class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground"
								>4</span
							>
							<div>
								<h2 class="font-serif text-xl">投稿参考</h2>
								<p class="mt-1 text-sm text-muted-foreground">
									主题词填写一到三个；相关人物最多一位，均仅供管理员参考。
								</p>
							</div>
						</div>
						<Field.FieldGroup>
							<Field.FieldSet>
								<Field.FieldLegend variant="label">主题词</Field.FieldLegend>
								<Field.FieldGroup class="grid gap-4 md:grid-cols-3">
									{#each [0, 1, 2] as index (index)}
										<Field.Field>
											<Field.FieldLabel for={`submission-theme-${index}`}
												>主题词 {index + 1}</Field.FieldLabel
											>
											<Input
												id={`submission-theme-${index}`}
												name="theme_names"
												value={data.submission.themes[index] ?? ''}
												maxlength={128}
												required={index === 0}
											/>
										</Field.Field>
									{/each}
								</Field.FieldGroup>
							</Field.FieldSet>
							<Field.Field>
								<Field.FieldLabel for="submission-related-person">相关人物（可选）</Field.FieldLabel
								>
								<Input
									id="submission-related-person"
									name="related_person"
									value={data.submission.relatedPerson ?? ''}
									maxlength={128}
								/>
							</Field.Field>
							<Field.Field orientation="horizontal">
								<Checkbox
									id="submission-publish-on-approval"
									name="publish_on_approval"
									checked={data.submission.publishOnApproval}
								/>
								<Field.FieldContent>
									<Field.FieldLabel for="submission-publish-on-approval"
										>审核通过后立即发布</Field.FieldLabel
									>
									<Field.FieldDescription
										>默认开启；关闭后可在审核通过后手动发布。</Field.FieldDescription
									>
								</Field.FieldContent>
							</Field.Field>
						</Field.FieldGroup>
					</section>
				{:else}
					{#each data.submission.themes as theme (theme)}<input
							type="hidden"
							name="theme_names"
							value={theme}
						/>{/each}
					<input type="hidden" name="related_person" value={data.submission.relatedPerson ?? ''} />
					{#if data.submission.publishOnApproval}<input
							type="hidden"
							name="publish_on_approval"
							value="on"
						/>{/if}
				{/if}

				{#if stage === 4}
					<div class="flex flex-wrap justify-end gap-2 border-t border-border/50 pt-6">
						<Button type="submit" variant="outline">保存草稿</Button>
						<Button type="submit" formaction="?/saveAndSubmit"
							><Send data-icon="inline-start" />提交审核</Button
						>
					</div>
				{/if}
			</form>
		{:else}
			<div class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
				<FolioSubmissionFields submission={data.submission} editable={false} />
			</div>
		{/if}

		{#if data.submission.reviewMessage}
			<Alert.Root
				class="mt-8"
				variant={data.submission.status === 'rejected' ? 'destructive' : 'default'}
			>
				<Alert.Title>审核意见</Alert.Title>
				<Alert.Description>{data.submission.reviewMessage}</Alert.Description>
			</Alert.Root>
		{/if}
	</div>
</section>
