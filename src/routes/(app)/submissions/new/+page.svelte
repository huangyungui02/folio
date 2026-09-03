<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Button } from '$lib/components/ui/button';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import { Textarea } from '$lib/components/ui/textarea';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let primaryLocale = $state<ContentLanguage>(untrack(() => data.primaryLocale));

	const createSubmission: SubmitFunction = () => {
		return async ({ result, update }) => {
			if (result.type === 'failure') toast.error(result.data?.message ?? '无法创建草稿。');
			await update({ reset: false });
		};
	};
</script>

<svelte:head>
	<title>新建投稿 · Folio</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="min-w-0 flex-1 overflow-y-auto px-5 pt-8 pb-28 sm:px-8 lg:px-12 lg:py-12">
	<div class="mx-auto w-full max-w-3xl">
		<Button href={resolve('/submissions')} variant="ghost" class="-ml-2 text-muted-foreground">
			<ArrowLeft data-icon="inline-start" />返回投稿
		</Button>

		<form method="POST" use:enhance={createSubmission} class="mt-10 flex flex-col gap-8">
			<Field.Field>
				<Field.FieldLabel for="new-submission-language">
					主要语言 <span class="text-destructive" aria-hidden="true">*</span>
					<span class="sr-only">必填</span>
				</Field.FieldLabel>
				<NativeSelect
					id="new-submission-language"
					name="primary_locale"
					bind:value={primaryLocale}
					class="w-full max-w-xs"
				>
					{#each CONTENT_LANGUAGES as lang (lang)}
						<option value={lang}>{localeNames[lang]}</option>
					{/each}
				</NativeSelect>
			</Field.Field>

			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="new-submission-title">
						标题 <span class="text-destructive" aria-hidden="true">*</span>
						<span class="sr-only">必填</span>
					</Field.FieldLabel>
					<Input
						id="new-submission-title"
						name={`title_${primaryLocale}`}
						maxlength={128}
						required
						autofocus
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="new-submission-subtitle">
						副标题 <span class="text-destructive" aria-hidden="true">*</span>
						<span class="sr-only">必填</span>
					</Field.FieldLabel>
					<Input
						id="new-submission-subtitle"
						name={`subtitle_${primaryLocale}`}
						maxlength={500}
						required
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="new-submission-introduction">
						简介 <span class="text-destructive" aria-hidden="true">*</span>
						<span class="sr-only">必填</span>
					</Field.FieldLabel>
					<Textarea
						id="new-submission-introduction"
						name={`introduction_${primaryLocale}`}
						rows={8}
						required
					/>
				</Field.Field>
			</Field.FieldGroup>

			<div class="flex justify-end border-t border-border/50 pt-6">
				<Button type="submit" size="lg">下一步<ArrowRight data-icon="inline-end" /></Button>
			</div>
		</form>
	</div>
</section>
