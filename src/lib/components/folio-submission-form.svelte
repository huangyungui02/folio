<script lang="ts">
	import { enhance } from '$app/forms';
	import Send from '@lucide/svelte/icons/send';
	import Save from '@lucide/svelte/icons/save';
	import { toast } from 'svelte-sonner';
	import { flushSync, untrack } from 'svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Button } from '$lib/components/ui/button';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import { Spinner } from '$lib/components/ui/spinner';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';

	type SubmissionFormData = {
		primaryLocale: ContentLanguage;
		translations: Partial<
			Record<ContentLanguage, { title: string; subtitle: string; introduction: string }>
		>;
		themes: string[];
		instructions: string;
		relatedPerson: string | null;
		publishOnApproval: boolean;
		imageLandscapeUrl: string | null;
		imagePortraitUrl: string | null;
		bgmUrl: string | null;
	};

	let { submission }: { submission: SubmissionFormData } = $props();
	let selectedLanguage = $state<ContentLanguage>(untrack(() => submission.primaryLocale));
	let primaryLocale = $state<ContentLanguage>(untrack(() => submission.primaryLocale));
	let submittingAction = $state<'save' | 'submit' | null>(null);
	const tabLanguages = $derived([
		primaryLocale,
		...CONTENT_LANGUAGES.filter((lang) => lang !== primaryLocale)
	]);

	function translation(lang: ContentLanguage) {
		return submission.translations[lang];
	}

	function selectPrimaryLocale() {
		selectedLanguage = primaryLocale;
	}

	function prepareReview(event: MouseEvent) {
		const form = (event.currentTarget as HTMLButtonElement).form;
		if (!form) return;
		for (const lang of tabLanguages) {
			const fields = ['title', 'subtitle', 'introduction'].map(
				(field) =>
					form.elements.namedItem(`${field}_${lang}`) as HTMLInputElement | HTMLTextAreaElement
			);
			if (lang !== primaryLocale && fields.every((field) => !field.value.trim())) continue;
			const missing = fields.find((field) => !field.value.trim());
			if (!missing) continue;

			event.preventDefault();
			flushSync(() => {
				selectedLanguage = lang;
			});
			toast.error(`请完整填写「${localeNames[lang]}」的标题、副标题和简介。`);
			missing.focus({ preventScroll: true });
			missing.scrollIntoView({ block: 'center', inline: 'nearest' });
			return;
		}
	}

	const saveWithToast: SubmitFunction = ({ formElement, submitter }) => {
		submittingAction = submitter?.hasAttribute('formaction') ? 'submit' : 'save';
		return async ({ result, update }) => {
			if (result.type === 'success') {
				for (const input of formElement.querySelectorAll<HTMLInputElement>('input[type=file]')) {
					input.value = '';
				}
				toast.success(result.data?.message ?? '操作成功。');
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? '操作失败。');
			}
			await update({ reset: false });
			submittingAction = null;
		};
	};
</script>

<form
	method="POST"
	action="?/save"
	enctype="multipart/form-data"
	use:enhance={saveWithToast}
	class="flex flex-col gap-5 pb-28"
>
	<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
		<div class="mb-7 flex items-start gap-4">
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
				>1</span
			>
			<h2 class="font-serif text-xl">基础信息</h2>
		</div>

		<Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel for="submission-primary-locale">
					主要语言 <span class="text-destructive" aria-hidden="true">*</span>
					<span class="sr-only">必填</span>
				</Field.FieldLabel>
				<NativeSelect
					id="submission-primary-locale"
					name="primary_locale"
					bind:value={primaryLocale}
					onchange={selectPrimaryLocale}
					class="w-full max-w-xs"
				>
					{#each CONTENT_LANGUAGES as lang (lang)}
						<option value={lang}>{localeNames[lang]}</option>
					{/each}
				</NativeSelect>
			</Field.Field>

			<Tabs.Root bind:value={selectedLanguage} class="w-full min-w-0">
				<div class="overflow-x-auto overscroll-x-contain">
					<Tabs.List variant="line">
						{#each tabLanguages as lang (lang)}
							<Tabs.Trigger value={lang}>{localeNames[lang]}</Tabs.Trigger>
						{/each}
					</Tabs.List>
				</div>
				{#each CONTENT_LANGUAGES as lang (lang)}
					{@const content = translation(lang)}
					<Tabs.Content value={lang} class="pt-6">
						<Field.FieldGroup>
							<Field.Field>
								<Field.FieldLabel for={`submission-title-${lang}`}>
									标题
									{#if lang === primaryLocale}
										<span class="text-destructive" aria-hidden="true">*</span>
										<span class="sr-only">必填</span>
									{/if}
								</Field.FieldLabel>
								<Input
									id={`submission-title-${lang}`}
									name={`title_${lang}`}
									value={content?.title ?? ''}
									maxlength={128}
									required={lang === primaryLocale}
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel for={`submission-subtitle-${lang}`}>
									副标题
									{#if lang === primaryLocale}
										<span class="text-destructive" aria-hidden="true">*</span>
										<span class="sr-only">必填</span>
									{/if}
								</Field.FieldLabel>
								<Input
									id={`submission-subtitle-${lang}`}
									name={`subtitle_${lang}`}
									value={content?.subtitle ?? ''}
									maxlength={500}
									required={lang === primaryLocale}
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel for={`submission-introduction-${lang}`}>
									简介
									{#if lang === primaryLocale}
										<span class="text-destructive" aria-hidden="true">*</span>
										<span class="sr-only">必填</span>
									{/if}
								</Field.FieldLabel>
								<Textarea
									id={`submission-introduction-${lang}`}
									name={`introduction_${lang}`}
									value={content?.introduction ?? ''}
									rows={7}
									required={lang === primaryLocale}
								/>
							</Field.Field>
						</Field.FieldGroup>
					</Tabs.Content>
				{/each}
			</Tabs.Root>
		</Field.FieldGroup>
	</section>

	<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
		<div class="mb-7 flex items-start gap-4">
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground"
				>2</span
			>
			<h2 class="font-serif text-xl">提示词</h2>
		</div>
		<Field.Field>
			<Field.FieldLabel for="submission-instructions">
				行为指令 <span class="text-destructive" aria-hidden="true">*</span>
				<span class="sr-only">必填</span>
			</Field.FieldLabel>
			<Textarea
				id="submission-instructions"
				name="instructions"
				value={submission.instructions}
				rows={6}
				required
			/>
		</Field.Field>
	</section>

	<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
		<div class="mb-7 flex items-start gap-4">
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground"
				>3</span
			>
			<div>
				<h2 class="font-serif text-xl">图片与声音</h2>
				<p class="mt-1 text-sm text-muted-foreground">单个文件须小于 5 MB。</p>
			</div>
		</div>
		<div class="grid gap-6 md:grid-cols-2">
			<Field.Field>
				<Field.FieldLabel for="submission-landscape">
					4:3 图片 <span class="text-destructive" aria-hidden="true">*</span>
					<span class="sr-only">必填</span>
				</Field.FieldLabel>
				<Input
					id="submission-landscape"
					name="image_landscape_file"
					type="file"
					accept="image/png,image/jpeg,image/webp"
					required={!submission.imageLandscapeUrl}
				/>
				{#if submission.imageLandscapeUrl}
					<img
						class="aspect-[4/3] w-40 rounded-lg object-cover"
						src={submission.imageLandscapeUrl}
						alt="当前 4:3 投稿图片"
					/>
				{/if}
			</Field.Field>
			<Field.Field>
				<Field.FieldLabel for="submission-portrait">3:4 图片</Field.FieldLabel>
				<Input
					id="submission-portrait"
					name="image_portrait_file"
					type="file"
					accept="image/png,image/jpeg,image/webp"
				/>
				{#if submission.imagePortraitUrl}
					<img
						class="aspect-[3/4] w-28 rounded-lg object-cover"
						src={submission.imagePortraitUrl}
						alt="当前 3:4 投稿图片"
					/>
					<Field.Field orientation="horizontal">
						<Checkbox id="remove-image-portrait" name="remove_image_portrait" />
						<Field.FieldLabel for="remove-image-portrait">移除当前 3:4 图片</Field.FieldLabel>
					</Field.Field>
				{/if}
			</Field.Field>
			<Field.Field class="md:col-span-2">
				<Field.FieldLabel for="submission-bgm">背景音乐</Field.FieldLabel>
				<Input
					id="submission-bgm"
					name="bgm_file"
					type="file"
					accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.m4a"
				/>
				{#if submission.bgmUrl}
					<audio controls preload="metadata" src={submission.bgmUrl} class="w-full"
						><track kind="captions" /></audio
					>
					<Field.Field orientation="horizontal">
						<Checkbox id="remove-bgm" name="remove_bgm" />
						<Field.FieldLabel for="remove-bgm">移除当前背景音乐</Field.FieldLabel>
					</Field.Field>
				{/if}
			</Field.Field>
		</div>
	</section>

	<section class="rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7">
		<div class="mb-7 flex items-start gap-4">
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted-foreground"
				>4</span
			>
			<div>
				<h2 class="font-serif text-xl">其他信息</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					以下信息仅供审核参考，审核员可能做出一定修改。
				</p>
			</div>
		</div>
		<Field.FieldGroup>
			<Field.FieldGroup class="grid gap-4 md:grid-cols-3">
				{#each [0, 1, 2] as index (index)}
					<Field.Field>
						<Field.FieldLabel for={`submission-theme-${index}`}>
							主题词 {index + 1}
							{#if index === 0}
								<span class="text-destructive" aria-hidden="true">*</span>
								<span class="sr-only">必填</span>
							{/if}
						</Field.FieldLabel>
						<Input
							id={`submission-theme-${index}`}
							name="theme_names"
							value={submission.themes[index] ?? ''}
							maxlength={128}
							required={index === 0}
						/>
					</Field.Field>
				{/each}
			</Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel for="submission-related-person">相关人物</Field.FieldLabel>
				<Input
					id="submission-related-person"
					name="related_person"
					value={submission.relatedPerson ?? ''}
					maxlength={128}
				/>
			</Field.Field>
			<Field.Field orientation="horizontal">
				<Checkbox
					id="submission-publish-on-approval"
					name="publish_on_approval"
					checked={submission.publishOnApproval}
				/>
				<Field.FieldContent>
					<Field.FieldLabel for="submission-publish-on-approval"
						>审核通过后立即发布</Field.FieldLabel
					>
				</Field.FieldContent>
			</Field.Field>
		</Field.FieldGroup>
	</section>

	<div
		class="pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-30"
	>
		<div class="mx-auto flex w-full max-w-4xl justify-end gap-3 px-5 sm:px-8 lg:px-12">
			<Button
				type="submit"
				variant="secondary"
				class="pointer-events-auto rounded-full shadow-lg"
				formnovalidate
				disabled={submittingAction !== null}
			>
				{#if submittingAction === 'save'}
					<Spinner data-icon="inline-start" />保存中…
				{:else}
					<Save data-icon="inline-start" />保存草稿
				{/if}
			</Button>
			<Button
				type="submit"
				formaction="?/saveAndSubmit"
				onclick={prepareReview}
				class="pointer-events-auto rounded-full shadow-lg"
				disabled={submittingAction !== null}
			>
				{#if submittingAction === 'submit'}
					<Spinner data-icon="inline-start" />提交中…
				{:else}
					<Send data-icon="inline-start" />提交审核
				{/if}
			</Button>
		</div>
	</div>
</form>
