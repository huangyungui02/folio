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

	let {
		submission,
		editable = false,
		primaryLocale = $bindable(submission.primaryLocale),
		selectedLanguage = $bindable(submission.primaryLocale)
	}: {
		submission: SubmissionFormData;
		editable?: boolean;
		primaryLocale?: ContentLanguage;
		selectedLanguage?: ContentLanguage;
	} = $props();

	const tabLanguages = $derived([
		primaryLocale,
		...CONTENT_LANGUAGES.filter((lang) => lang !== primaryLocale)
	]);
</script>

<div class="flex min-w-0 flex-col gap-5">
	<section
		class={editable ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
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
				<div class="overflow-x-auto overscroll-x-contain">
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
		class={editable ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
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
		class={editable ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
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
					/>
				{/if}
				{#if submission.imageLandscapeUrl}
					<img
						class="aspect-[4/3] w-40 rounded-lg object-cover"
						src={submission.imageLandscapeUrl}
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
					/>
				{/if}
				{#if submission.imagePortraitUrl}
					<img
						class="aspect-[3/4] w-28 rounded-lg object-cover"
						src={submission.imagePortraitUrl}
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
					/>
				{/if}
				{#if submission.bgmUrl}
					<audio controls preload="metadata" src={submission.bgmUrl} class="w-full"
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
		class={editable ? 'rounded-2xl border border-border/50 bg-card/20 p-5 sm:p-7' : undefined}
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
			{#if editable}
				<Field.Field orientation="horizontal">
					<Checkbox
						id="submission-publish-on-approval"
						name="publish_on_approval"
						checked={submission.publishOnApproval}
					/>
					<Field.FieldContent>
						<Field.FieldLabel for="submission-publish-on-approval"
							>{m.submission_auto_publish()}</Field.FieldLabel
						>
					</Field.FieldContent>
				</Field.Field>
			{/if}
		</Field.FieldGroup>
	</section>
</div>
