<script lang="ts">
	import { Checkbox } from '$lib/components/ui/checkbox';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { NativeSelect } from '$lib/components/ui/native-select';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';

	type Translation = {
		lang: ContentLanguage;
		title: string;
		subtitle: string;
		introduction: string;
	};

	type Submission = {
		currentLanguage: ContentLanguage;
		direction: string | null;
		rules: string | null;
		relatedPerson: string | null;
		publishOnApproval: boolean;
		imageLandscapeUrl: string | null;
		imagePortraitUrl: string | null;
		bgmUrl: string | null;
		translations: Translation[];
		themes: Array<{ name: string }>;
	};

	let {
		submission,
		editable = true
	}: {
		submission: Submission;
		editable?: boolean;
	} = $props();

	const translation = (lang: ContentLanguage) =>
		submission.translations.find((item) => item.lang === lang);
	let selectedLanguage = $derived(submission.currentLanguage);
	let selectedCurrentLanguage = $derived(submission.currentLanguage);
</script>

<Field.FieldGroup>
	<Field.Field>
		<Field.FieldLabel for="submission-current-language">当前内容语言</Field.FieldLabel>
		<NativeSelect
			id="submission-current-language"
			name="current_language"
			bind:value={selectedCurrentLanguage}
			disabled={!editable}
			class="w-full max-w-xs"
		>
			{#each CONTENT_LANGUAGES as lang (lang)}
				<option value={lang}>{localeNames[lang]}</option>
			{/each}
		</NativeSelect>
		<Field.FieldDescription>
			当前语言的标题、副标题和简介必须完整填写；其他语言留空即可。
		</Field.FieldDescription>
	</Field.Field>

	<Tabs.Root bind:value={selectedLanguage} class="w-full">
		<Tabs.List variant="line">
			{#each CONTENT_LANGUAGES as lang (lang)}
				<Tabs.Trigger value={lang}>{localeNames[lang]}</Tabs.Trigger>
			{/each}
		</Tabs.List>
		{#each CONTENT_LANGUAGES as lang (lang)}
			{@const current = translation(lang)}
			<Tabs.Content value={lang} class="pt-6">
				<Field.FieldGroup>
					<Field.Field>
						<Field.FieldLabel for={`submission-title-${lang}`}>标题</Field.FieldLabel>
						<Input
							id={`submission-title-${lang}`}
							name={`title_${lang}`}
							value={current?.title ?? ''}
							maxlength={128}
							required={editable && lang === selectedCurrentLanguage}
							readonly={!editable}
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for={`submission-subtitle-${lang}`}>副标题</Field.FieldLabel>
						<Input
							id={`submission-subtitle-${lang}`}
							name={`subtitle_${lang}`}
							value={current?.subtitle ?? ''}
							maxlength={500}
							required={editable && lang === selectedCurrentLanguage}
							readonly={!editable}
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for={`submission-introduction-${lang}`}>简介</Field.FieldLabel>
						<Textarea
							id={`submission-introduction-${lang}`}
							name={`introduction_${lang}`}
							value={current?.introduction ?? ''}
							rows={7}
							required={editable && lang === selectedCurrentLanguage}
							readonly={!editable}
						/>
					</Field.Field>
				</Field.FieldGroup>
			</Tabs.Content>
		{/each}
	</Tabs.Root>

	<div class="grid gap-6 md:grid-cols-2">
		<Field.Field>
			<Field.FieldLabel for="submission-direction">行为引导（可选）</Field.FieldLabel>
			<Textarea
				id="submission-direction"
				name="direction"
				value={submission.direction ?? ''}
				rows={5}
				readonly={!editable}
			/>
		</Field.Field>
		<Field.Field>
			<Field.FieldLabel for="submission-rules">规则限制（可选）</Field.FieldLabel>
			<Textarea
				id="submission-rules"
				name="rules"
				value={submission.rules ?? ''}
				rows={5}
				readonly={!editable}
			/>
		</Field.Field>
	</div>

	<Field.FieldSet>
		<Field.FieldLegend variant="label">投稿主题词</Field.FieldLegend>
		<Field.FieldDescription>
			提交审核前填写一到三个自由主题词，仅作为管理员审核参考，不会自动关联正式主题。
		</Field.FieldDescription>
		<Field.FieldGroup class="grid gap-4 md:grid-cols-3">
			{#each [0, 1, 2] as index (index)}
				<Field.Field>
					<Field.FieldLabel for={`submission-theme-${index}`}>主题词 {index + 1}</Field.FieldLabel>
					<Input
						id={`submission-theme-${index}`}
						name="theme_names"
						value={submission.themes[index]?.name ?? ''}
						maxlength={128}
						readonly={!editable}
					/>
				</Field.Field>
			{/each}
		</Field.FieldGroup>
	</Field.FieldSet>

	<Field.Field>
		<Field.FieldLabel for="submission-related-person">相关人物（可选）</Field.FieldLabel>
		<Input
			id="submission-related-person"
			name="related_person"
			value={submission.relatedPerson ?? ''}
			maxlength={128}
			readonly={!editable}
		/>
		<Field.FieldDescription>自由填写，最多一位，仅作为审核参考。</Field.FieldDescription>
	</Field.Field>

	{#if editable}
		<Field.FieldSet>
			<Field.FieldLegend variant="label">媒体</Field.FieldLegend>
			<Field.FieldDescription>每个文件必须严格小于 5 MB。</Field.FieldDescription>
			<Field.FieldGroup class="grid gap-4 md:grid-cols-3">
				<Field.Field>
					<Field.FieldLabel for="submission-landscape">4:3 图片（提交时必填）</Field.FieldLabel>
					<Input
						id="submission-landscape"
						name="image_landscape_file"
						type="file"
						accept="image/png,image/jpeg,image/webp"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="submission-portrait">3:4 图片（可选）</Field.FieldLabel>
					<Input
						id="submission-portrait"
						name="image_portrait_file"
						type="file"
						accept="image/png,image/jpeg,image/webp"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="submission-bgm">背景音乐（可选）</Field.FieldLabel>
					<Input
						id="submission-bgm"
						name="bgm_file"
						type="file"
						accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.m4a"
					/>
				</Field.Field>
			</Field.FieldGroup>
		</Field.FieldSet>
		{#if submission.imagePortraitUrl || submission.bgmUrl}
			<Field.FieldSet>
				<Field.FieldLegend variant="label">移除可选媒体</Field.FieldLegend>
				<Field.FieldGroup class="gap-3">
					{#if submission.imagePortraitUrl}
						<Field.Field orientation="horizontal">
							<Checkbox id="remove-image-portrait" name="remove_image_portrait" />
							<Field.FieldLabel for="remove-image-portrait">移除当前 3:4 图片</Field.FieldLabel>
						</Field.Field>
					{/if}
					{#if submission.bgmUrl}
						<Field.Field orientation="horizontal">
							<Checkbox id="remove-bgm" name="remove_bgm" />
							<Field.FieldLabel for="remove-bgm">移除当前背景音乐</Field.FieldLabel>
						</Field.Field>
					{/if}
				</Field.FieldGroup>
			</Field.FieldSet>
		{/if}
	{/if}

	{#if submission.imageLandscapeUrl || submission.imagePortraitUrl || submission.bgmUrl}
		<div class="grid gap-4 md:grid-cols-2">
			{#if submission.imageLandscapeUrl}
				<figure class="flex flex-col gap-2">
					<figcaption class="text-sm text-muted-foreground">4:3 图片</figcaption>
					<img
						class="max-h-64 rounded-xl object-cover"
						src={submission.imageLandscapeUrl}
						alt="投稿 4:3 图片"
					/>
				</figure>
			{/if}
			{#if submission.imagePortraitUrl}
				<figure class="flex flex-col gap-2">
					<figcaption class="text-sm text-muted-foreground">3:4 图片</figcaption>
					<img
						class="max-h-64 rounded-xl object-cover"
						src={submission.imagePortraitUrl}
						alt="投稿 3:4 图片"
					/>
				</figure>
			{/if}
			{#if submission.bgmUrl}
				<div class="flex flex-col gap-2 md:col-span-2">
					<p class="text-sm text-muted-foreground">背景音乐</p>
					<audio controls preload="metadata" src={submission.bgmUrl} class="w-full">
						<track kind="captions" />
					</audio>
				</div>
			{/if}
		</div>
	{/if}

	{#if editable}
		<Field.Field orientation="horizontal">
			<Checkbox
				id="submission-publish-on-approval"
				name="publish_on_approval"
				checked={submission.publishOnApproval}
			/>
			<Field.FieldContent>
				<Field.FieldLabel for="submission-publish-on-approval">审核通过后立即发布</Field.FieldLabel>
				<Field.FieldDescription>默认开启；关闭后可在通过审核后手动发布。</Field.FieldDescription>
			</Field.FieldContent>
		</Field.Field>
	{/if}
</Field.FieldGroup>
