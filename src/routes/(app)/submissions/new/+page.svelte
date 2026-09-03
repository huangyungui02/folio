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

		<header class="mt-8 mb-10">
			<p class="text-xs tracking-[0.22em] text-muted-foreground/70 uppercase">New folio</p>
			<h1 class="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">从文字开始</h1>
			<p class="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
				选择主要语言，并完整填写该语言的标题、副标题与简介。点击下一步后，才会创建这份草稿。
			</p>
		</header>

		<form method="POST" use:enhance={createSubmission} class="flex flex-col gap-8">
			<Field.Field>
				<Field.FieldLabel for="new-submission-language">主要语言</Field.FieldLabel>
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
				<Field.FieldDescription>草稿创建后，主要语言不可更改。</Field.FieldDescription>
			</Field.Field>

			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="new-submission-title">标题</Field.FieldLabel>
					<Input
						id="new-submission-title"
						name={`title_${primaryLocale}`}
						maxlength={128}
						required
						autofocus
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="new-submission-subtitle">副标题</Field.FieldLabel>
					<Input
						id="new-submission-subtitle"
						name={`subtitle_${primaryLocale}`}
						maxlength={500}
						required
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="new-submission-introduction">简介</Field.FieldLabel>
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
