<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';
	import { onDestroy } from 'svelte';

	type SubmissionFormData = {
		primaryLocale: ContentLanguage;
		translations: Partial<
			Record<ContentLanguage, { title: string; subtitle: string; introduction: string }>
		>;
		themes: string[];
		instructions: string;
		relatedPerson: string | null;
		imageLandscapeUrl: string | null;
		imagePortraitUrl: string | null;
		bgmUrl: string | null;
	};

	let {
		submission,
		editable = false,
		sectioned = editable,
		primaryLocale = $bindable(submission.primaryLocale),
		selectedLanguage = $bindable(submission.primaryLocale)
	}: {
		submission: SubmissionFormData;
		editable?: boolean;
		sectioned?: boolean;
		primaryLocale?: ContentLanguage;
		selectedLanguage?: ContentLanguage;
	} = $props();

	const tabLanguages = $derived([
		primaryLocale,
		...CONTENT_LANGUAGES.filter((lang) => lang !== primaryLocale)
	]);
	let landscapePreviewUrl = $state<string | null>(null);
	let portraitPreviewUrl = $state<string | null>(null);
	let bgmPreviewUrl = $state<string | null>(null);
	const displayedLandscapeUrl = $derived(landscapePreviewUrl ?? submission.imageLandscapeUrl);
	const displayedPortraitUrl = $derived(portraitPreviewUrl ?? submission.imagePortraitUrl);
	const displayedBgmUrl = $derived(bgmPreviewUrl ?? submission.bgmUrl);

	function replacePreview(currentUrl: string | null, file: File | undefined) {
		if (!file) return currentUrl;
		if (currentUrl) URL.revokeObjectURL(currentUrl);
		return URL.createObjectURL(file);
	}

	function previewLandscape(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		landscapePreviewUrl = replacePreview(landscapePreviewUrl, input.files?.[0]);
	}

	function previewPortrait(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		portraitPreviewUrl = replacePreview(portraitPreviewUrl, input.files?.[0]);
	}

	function previewBgm(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		bgmPreviewUrl = replacePreview(bgmPreviewUrl, input.files?.[0]);
	}

	onDestroy(() => {
		if (landscapePreviewUrl) URL.revokeObjectURL(landscapePreviewUrl);
		if (portraitPreviewUrl) URL.revokeObjectURL(portraitPreviewUrl);
		if (bgmPreviewUrl) URL.revokeObjectURL(bgmPreviewUrl);
	});
</script>

<div class="flex min-w-0 flex-col gap-5">
	<section
		class={sectioned ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
	>
		<h2 class="mb-7 font-serif text-xl">{m.submission_basic()}</h2>

		<Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel for="submission-primary-locale">
					{m.submission_primary_locale()} <span class="text-destructive" aria-hidden="true">*</span>
					<span class="sr-only">{m.submission_required()}</span>
				</Field.FieldLabel>
				<NativeSelect
					id="submission-primary-locale"
					name="primary_locale"
					bind:value={primaryLocale}
					onchange={() => (selectedLanguage = primaryLocale)}
					disabled={!editable}
					class="w-full max-w-xs"
				>
					{#each CONTENT_LANGUAGES as lang (lang)}
						<option value={lang}>{localeNames[lang]}</option>
					{/each}
				</NativeSelect>
			</Field.Field>

			<Tabs.Root bind:value={selectedLanguage} class="w-full min-w-0">
				<div
					class="overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					<Tabs.List variant="line">
						{#each tabLanguages as lang (lang)}
							<Tabs.Trigger value={lang}>{localeNames[lang]}</Tabs.Trigger>
						{/each}
					</Tabs.List>
				</div>
				{#each CONTENT_LANGUAGES as lang (lang)}
					{@const content = submission.translations[lang]}
					<Tabs.Content value={lang} class="pt-6">
						<Field.FieldGroup>
							<Field.Field>
								<Field.FieldLabel for={`submission-title-${lang}`}>
									{m.submission_title()}
									{#if lang === primaryLocale}
										<span class="text-destructive" aria-hidden="true">*</span>
										<span class="sr-only">{m.submission_required()}</span>
									{/if}
								</Field.FieldLabel>
								<Input
									id={`submission-title-${lang}`}
									name={`title_${lang}`}
									value={content?.title ?? ''}
									maxlength={128}
									required={editable && lang === primaryLocale}
									readonly={!editable}
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel for={`submission-subtitle-${lang}`}>
									{m.submission_subtitle()}
									{#if lang === primaryLocale}
										<span class="text-destructive" aria-hidden="true">*</span>
										<span class="sr-only">{m.submission_required()}</span>
									{/if}
								</Field.FieldLabel>
								<Input
									id={`submission-subtitle-${lang}`}
									name={`subtitle_${lang}`}
									value={content?.subtitle ?? ''}
									maxlength={500}
									required={editable && lang === primaryLocale}
									readonly={!editable}
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel for={`submission-introduction-${lang}`}>
									{m.submission_introduction()}
									{#if lang === primaryLocale}
										<span class="text-destructive" aria-hidden="true">*</span>
										<span class="sr-only">{m.submission_required()}</span>
									{/if}
								</Field.FieldLabel>
								<Textarea
									id={`submission-introduction-${lang}`}
									name={`introduction_${lang}`}
									value={content?.introduction ?? ''}
									rows={7}
									required={editable && lang === primaryLocale}
									readonly={!editable}
								/>
							</Field.Field>
						</Field.FieldGroup>
					</Tabs.Content>
				{/each}
			</Tabs.Root>
		</Field.FieldGroup>
	</section>

	<section
		class={sectioned ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
	>
		<h2 class="mb-7 font-serif text-xl">{m.submission_prompts()}</h2>
		<Field.Field>
			<Field.FieldLabel for="submission-instructions">
				{m.submission_instructions()} <span class="text-destructive" aria-hidden="true">*</span>
				<span class="sr-only">{m.submission_required()}</span>
			</Field.FieldLabel>
			<Textarea
				id="submission-instructions"
				name="instructions"
				value={submission.instructions}
				rows={6}
				required={editable}
				readonly={!editable}
			/>
		</Field.Field>
	</section>

	<section
		class={sectioned ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
	>
		<h2 class="mb-7 font-serif text-xl">{m.submission_media()}</h2>
		<div class="grid gap-6 md:grid-cols-2">
			<Field.Field>
				<Field.FieldLabel for="submission-landscape">
					{m.submission_landscape()} <span class="text-destructive" aria-hidden="true">*</span>
					<span class="sr-only">{m.submission_required()}</span>
				</Field.FieldLabel>
				{#if editable}
					<Input
						id="submission-landscape"
						name="image_landscape_file"
						type="file"
						class="text-transparent"
						accept="image/png,image/jpeg,image/webp"
						required={!submission.imageLandscapeUrl}
						onchange={previewLandscape}
					/>
				{/if}
				{#if displayedLandscapeUrl}
					<img
						class="aspect-[4/3] w-40 rounded-lg object-cover"
						src={displayedLandscapeUrl}
						alt={m.submission_landscape_alt()}
					/>
				{/if}
			</Field.Field>
			<Field.Field>
				<Field.FieldLabel for="submission-portrait">{m.submission_portrait()}</Field.FieldLabel>
				{#if editable}
					<Input
						id="submission-portrait"
						name="image_portrait_file"
						type="file"
						class="text-transparent"
						accept="image/png,image/jpeg,image/webp"
						onchange={previewPortrait}
					/>
				{/if}
				{#if displayedPortraitUrl}
					<img
						class="aspect-[3/4] w-28 rounded-lg object-cover"
						src={displayedPortraitUrl}
						alt={m.submission_portrait_alt()}
					/>
					{#if editable}
						<Field.Field orientation="horizontal">
							<Checkbox id="remove-image-portrait" name="remove_image_portrait" />
							<Field.FieldLabel for="remove-image-portrait"
								>{m.submission_remove_portrait()}</Field.FieldLabel
							>
						</Field.Field>
					{/if}
				{/if}
			</Field.Field>
			<Field.Field class="md:col-span-2">
				<Field.FieldLabel for="submission-bgm">{m.submission_bgm()}</Field.FieldLabel>
				{#if editable}
					<Input
						id="submission-bgm"
						name="bgm_file"
						type="file"
						class="text-transparent"
						accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.m4a"
						onchange={previewBgm}
					/>
				{/if}
				{#if displayedBgmUrl}
					<audio controls preload="metadata" src={displayedBgmUrl} class="w-full"
						><track kind="captions" /></audio
					>
					{#if editable}
						<Field.Field orientation="horizontal">
							<Checkbox id="remove-bgm" name="remove_bgm" />
							<Field.FieldLabel for="remove-bgm">{m.submission_remove_bgm()}</Field.FieldLabel>
						</Field.Field>
					{/if}
				{/if}
			</Field.Field>
		</div>
	</section>

	<section
		class={sectioned ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
	>
		<div class="mb-7">
			<h2 class="font-serif text-xl">{m.submission_other()}</h2>
			<p class="mt-1 text-sm text-muted-foreground">{m.submission_reference_hint()}</p>
		</div>
		<Field.FieldGroup>
			<Field.FieldGroup class="grid gap-4 md:grid-cols-3">
				{#each [0, 1, 2] as index (index)}
					<Field.Field>
						<Field.FieldLabel for={`submission-theme-${index}`}>
							{m.submission_theme_number({ number: index + 1 })}
							{#if index === 0}
								<span class="text-destructive" aria-hidden="true">*</span>
								<span class="sr-only">{m.submission_required()}</span>
							{/if}
						</Field.FieldLabel>
						<Input
							id={`submission-theme-${index}`}
							name="theme_names"
							value={submission.themes[index] ?? ''}
							maxlength={128}
							required={editable && index === 0}
							readonly={!editable}
						/>
					</Field.Field>
				{/each}
			</Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel for="submission-related-person">{m.submission_person()}</Field.FieldLabel>
				<Input
					id="submission-related-person"
					name="related_person"
					value={submission.relatedPerson ?? ''}
					readonly={!editable}
					maxlength={128}
				/>
			</Field.Field>
		</Field.FieldGroup>
	</section>
</div>
