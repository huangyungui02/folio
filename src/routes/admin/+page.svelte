<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Separator } from '$lib/components/ui/separator';
	import * as Tabs from '$lib/components/ui/tabs';
	import { Textarea } from '$lib/components/ui/textarea';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const publicSiteHref = resolve(localizeHref('/', { locale: 'zh-Hans' }) as Pathname);

	const translation = <T extends { lang: ContentLanguage }>(items: T[], lang: ContentLanguage) =>
		items.find((item) => item.lang === lang);
	const themeName = (theme: PageData['themes'][number]) =>
		translation(theme.translations, 'zh-Hans')?.name ??
		translation(theme.translations, 'en')?.name ??
		theme.key;
	const soulerName = (souler: PageData['soulers'][number]) =>
		translation(souler.translations, 'zh-Hans')?.name ??
		translation(souler.translations, 'en')?.name ??
		souler.wikiId ??
		'未命名思想家';
	const folioTitle = (folio: PageData['folios'][number]) =>
		translation(folio.translations, 'zh-Hans')?.title ??
		translation(folio.translations, 'en')?.title ??
		'未命名 Folio';

	let selectedTheme = $derived(data.themes.find((theme) => theme.id === data.selectedId));
	let selectedSouler = $derived(data.soulers.find((souler) => souler.id === data.selectedId));
	let selectedFolio = $derived(data.folios.find((folio) => folio.id === data.selectedId));

	const saveWithoutNavigation: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update({ reset: false, invalidateAll: false });
			if (result.type === 'success') {
				toast.success(result.data?.message ?? '已保存。');
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? '无法保存更改。');
			}
		};
	};
</script>

<svelte:head><title>Folio 工作室 · Folio</title></svelte:head>

<main class="min-h-screen bg-background text-foreground">
	<div class="mx-auto flex min-h-screen max-w-[1720px]">
		<aside class="hidden w-64 shrink-0 border-r bg-sidebar/90 px-6 py-10 lg:flex lg:flex-col">
			<a class="font-serif text-4xl font-semibold" href={publicSiteHref}>Folio</a>
			<p class="mt-7 max-w-40 text-sm leading-7 text-muted-foreground">
				为思想构建一个安静的双语空间。
			</p>
			<nav class="mt-10 flex flex-col gap-2" aria-label="内容分区">
				<a
					class={[
						'flex items-center gap-3 rounded-full px-4 py-3 text-sm transition-colors',
						data.section === 'themes'
							? 'bg-sidebar-accent text-sidebar-accent-foreground'
							: 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
					]}
					href={resolve('/admin?section=themes')}
					><LayoutGrid />主题 <Badge class="ml-auto" variant="secondary">{data.themes.length}</Badge
					></a
				>
				<a
					class={[
						'flex items-center gap-3 rounded-full px-4 py-3 text-sm transition-colors',
						data.section === 'soulers'
							? 'bg-sidebar-accent text-sidebar-accent-foreground'
							: 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
					]}
					href={resolve('/admin?section=soulers')}
					><UserRound />思想家 <Badge class="ml-auto" variant="secondary"
						>{data.soulers.length}</Badge
					></a
				>
				<a
					class={[
						'flex items-center gap-3 rounded-full px-4 py-3 text-sm transition-colors',
						data.section === 'folios'
							? 'bg-sidebar-accent text-sidebar-accent-foreground'
							: 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground'
					]}
					href={resolve('/admin?section=folios')}
					><BookOpen />Folios <Badge class="ml-auto" variant="secondary">{data.folios.length}</Badge
					></a
				>
			</nav>
			<Separator class="mt-auto bg-border/40" />
			<div class="flex items-center gap-2 pt-6">
				<Button
					variant="outline"
					size="sm"
					href={publicSiteHref}
					class="flex-1 gap-2 rounded-xl border border-border/20 bg-secondary/25 hover:bg-secondary/40 text-muted-foreground hover:text-foreground text-xs transition-all duration-300 h-9"
				>
					<ArrowLeft class="size-3.5" strokeWidth={1.8} />
					<span>查看网站</span>
				</Button>
				<ThemeToggle
					class="shrink-0 size-9 rounded-xl border border-border/20 bg-secondary/25 hover:bg-secondary/40 transition-all duration-300 [&_svg]:size-4"
					toLightLabel="切换到日间模式"
					toDarkLabel="切换到夜间模式"
				/>
			</div>
		</aside>

		<div class="min-w-0 flex-1 px-4 py-4 sm:px-6 lg:px-8 lg:py-8">
			<header
				class="mb-6 flex items-center justify-between rounded-2xl border bg-card/70 px-5 py-4 backdrop-blur"
			>
				<div>
					<p class="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
						Echoversa
					</p>
					<h1 class="mt-1 font-serif text-3xl font-semibold">Folio 工作室</h1>
				</div>
				<Button variant="ghost" size="sm" class="lg:hidden" href={publicSiteHref}>查看网站</Button>
			</header>

			<section class="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
				<Card.Root class="h-fit py-3 backdrop-blur">
					{#if data.section === 'themes'}
						<Button
							class="mx-3 w-[calc(100%-1.5rem)] justify-start"
							variant="secondary"
							href={resolve('/admin?section=themes')}>+ 新建主题</Button
						>
						<div class="mt-3 flex flex-col gap-1 px-3">
							{#each data.themes as theme (theme.id)}
								<a
									class={[
										'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent',
										selectedTheme?.id === theme.id && 'bg-accent'
									]}
									href={resolve(`/admin?section=themes&id=${theme.id}` as Pathname)}
								>
									<strong class="text-sm font-semibold">{themeName(theme)}</strong><small
										class="text-xs text-muted-foreground">{theme.key}</small
									>
								</a>
							{/each}
							{#if data.themes.length === 0}<p class="px-3 py-4 text-sm text-muted-foreground">
									这里暂时没有内容，创建第一项内容来开始吧。
								</p>{/if}
						</div>
					{:else if data.section === 'soulers'}
						<Button
							class="mx-3 w-[calc(100%-1.5rem)] justify-start"
							variant="secondary"
							href={resolve('/admin?section=soulers')}>+ 新建思想家</Button
						>
						<div class="mt-3 flex flex-col gap-1 px-3">
							{#each data.soulers as souler (souler.id)}
								<a
									class={[
										'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent',
										selectedSouler?.id === souler.id && 'bg-accent'
									]}
									href={resolve(`/admin?section=soulers&id=${souler.id}` as Pathname)}
								>
									<strong class="text-sm font-semibold">{soulerName(souler)}</strong>
									<small class="text-xs text-muted-foreground"
										>{souler.checked ? '已确认' : '草稿'}</small
									>
								</a>
							{/each}
							{#if data.soulers.length === 0}<p class="px-3 py-4 text-sm text-muted-foreground">
									这里暂时没有内容，创建第一项内容来开始吧。
								</p>{/if}
						</div>
					{:else}
						<Button
							class="mx-3 w-[calc(100%-1.5rem)] justify-start"
							variant="secondary"
							href={resolve('/admin?section=folios')}>+ 新建 Folio</Button
						>
						<div class="mt-3 flex flex-col gap-1 px-3">
							{#each data.folios as folio (folio.id)}
								<a
									class={[
										'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-colors hover:bg-accent',
										selectedFolio?.id === folio.id && 'bg-accent'
									]}
									href={resolve(`/admin?section=folios&id=${folio.id}` as Pathname)}
								>
									<strong class="text-sm font-semibold">{folioTitle(folio)}</strong>
									<small class="text-xs text-muted-foreground"
										>{folio.isPublic ? '已发布' : '草稿'}</small
									>
								</a>
							{/each}
							{#if data.folios.length === 0}<p class="px-3 py-4 text-sm text-muted-foreground">
									这里暂时没有内容，创建第一项内容来开始吧。
								</p>{/if}
						</div>
					{/if}
				</Card.Root>

				<Card.Root class="p-6 backdrop-blur">
					{#if data.section === 'themes'}
						{@render ThemeEditor(selectedTheme)}
					{:else if data.section === 'soulers'}
						{@render SoulerEditor(selectedSouler)}
					{:else}
						{@render FolioEditor(selectedFolio)}
					{/if}
				</Card.Root>
			</section>
		</div>
	</div>
</main>

{#snippet ThemeEditor(theme: PageData['themes'][number] | undefined)}
	<h2 class="font-serif text-2xl font-semibold tracking-tight">
		{theme ? `编辑 ${themeName(theme)}` : '新建主题'}
	</h2>
	<p class="mt-2 text-sm text-muted-foreground">主题需要完整的中英文内容，才能用于公开的 Folio。</p>
	<form
		method="POST"
		action="?/saveThemeBase"
		class="mt-6 flex flex-col gap-4"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={theme?.id ?? ''} />
		<Field.Field>
			<Field.FieldLabel for="theme-key">标识</Field.FieldLabel>
			<Input
				id="theme-key"
				name="key"
				value={theme?.key ?? ''}
				placeholder="existentialism"
				required
			/>
		</Field.Field>
		<Button type="submit" class="self-start">{theme ? '保存标识' : '创建主题'}</Button>
	</form>
	{#if theme}
		<Separator class="my-6" />
		<Tabs.Root value="zh-Hans" class="mt-4">
			<Tabs.List class="w-full justify-start overflow-x-auto">
				{#each CONTENT_LANGUAGES as lang (lang)}
					<Tabs.Trigger value={lang} class="flex-none">{localeNames[lang]}</Tabs.Trigger>
				{/each}
			</Tabs.List>
			{#each CONTENT_LANGUAGES as lang (lang)}
				{@const current = translation(theme.translations, lang)}
				<Tabs.Content value={lang}>
					<Card.Root class="mt-2">
						<form method="POST" action="?/saveThemeTranslation" use:enhance={saveWithoutNavigation}>
							<input type="hidden" name="id" value={theme.id} />
							<input type="hidden" name="lang" value={lang} />
							<Card.Header><Card.Title>{localeNames[lang]}</Card.Title></Card.Header>
							<Card.Content>
								<Field.Field>
									<Field.FieldLabel for={`theme-name-${lang}`}>名称</Field.FieldLabel>
									<Input
										id={`theme-name-${lang}`}
										name="name"
										value={current?.name ?? ''}
										required
									/>
								</Field.Field>
							</Card.Content>
							<Card.Footer><Button type="submit">保存{localeNames[lang]}</Button></Card.Footer>
						</form>
					</Card.Root>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
		<form
			method="POST"
			action="?/deleteTheme"
			class="mt-8"
			onsubmit={(event) => !confirm('确定删除这个主题吗？') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={theme.id} /><Button type="submit" variant="destructive"
				>删除主题</Button
			>
		</form>
	{/if}
{/snippet}

{#snippet SoulerEditor(souler: PageData['soulers'][number] | undefined)}
	<h2 class="font-serif text-2xl font-semibold tracking-tight">
		{souler ? `编辑 ${soulerName(souler)}` : '新建思想家'}
	</h2>
	<p class="mt-2 text-sm text-muted-foreground">请先创建记录，再补全中英文内容并确认发布。</p>
	<form
		method="POST"
		action="?/saveSoulerBase"
		enctype="multipart/form-data"
		class="mt-6 flex flex-col gap-4"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={souler?.id ?? ''} />
		<Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel for="souler-wiki-id">Wiki ID</Field.FieldLabel>
				<Input id="souler-wiki-id" name="wiki_id" value={souler?.wikiId ?? ''} maxlength={32} />
			</Field.Field>
			<Field.Field>
				<Field.FieldLabel for="souler-avatar">头像</Field.FieldLabel>
				<Input
					id="souler-avatar"
					name="avatar_file"
					type="file"
					accept="image/png,image/jpeg,image/webp"
				/>
			</Field.Field>
		</Field.FieldGroup>
		{#if souler?.avatarUrl}<img
				class="aspect-square w-32 rounded-xl object-cover"
				src={souler.avatarUrl}
				alt="思想家头像"
			/>{/if}
		<label class="flex items-center gap-2 text-sm font-medium"
			><input
				class="size-4 accent-primary"
				name="checked"
				type="checkbox"
				checked={souler?.checked ?? false}
			/> 已确认</label
		>
		<Button type="submit" class="self-start">{souler ? '保存思想家' : '创建思想家'}</Button>
	</form>
	{#if souler}
		<Separator class="my-6" />
		<Card.Root>
			<form method="POST" action="?/saveSoulerAliases" use:enhance={saveWithoutNavigation}>
				<input type="hidden" name="id" value={souler.id} />
				<Card.Header>
					<Card.Title>别名</Card.Title>
					<Card.Description>每行填写一个别名。</Card.Description>
				</Card.Header>
				<Card.Content>
					<Field.Field>
						<Field.FieldLabel class="sr-only" for="souler-aliases">别名</Field.FieldLabel>
						<Textarea
							id="souler-aliases"
							name="aliases"
							rows={4}
							value={souler.aliases.map((alias) => alias.alias).join('\n')}
						/>
					</Field.Field>
				</Card.Content>
				<Card.Footer><Button type="submit">保存别名</Button></Card.Footer>
			</form>
		</Card.Root>
		<Tabs.Root value="zh-Hans" class="mt-4">
			<Tabs.List class="w-full justify-start overflow-x-auto">
				{#each CONTENT_LANGUAGES as lang (lang)}
					<Tabs.Trigger value={lang} class="flex-none">{localeNames[lang]}</Tabs.Trigger>
				{/each}
			</Tabs.List>
			{#each CONTENT_LANGUAGES as lang (lang)}
				{@const current = translation(souler.translations, lang)}
				<Tabs.Content value={lang}>
					<Card.Root class="mt-2">
						<form
							method="POST"
							action="?/saveSoulerTranslation"
							use:enhance={saveWithoutNavigation}
						>
							<input type="hidden" name="id" value={souler.id} />
							<input type="hidden" name="lang" value={lang} />
							<Card.Header><Card.Title>{localeNames[lang]}</Card.Title></Card.Header>
							<Card.Content>
								<Field.FieldGroup>
									<Field.Field>
										<Field.FieldLabel for={`souler-name-${lang}`}>名称</Field.FieldLabel>
										<Input
											id={`souler-name-${lang}`}
											name="name"
											value={current?.name ?? ''}
											required
										/>
									</Field.Field>
									<Field.Field>
										<Field.FieldLabel for={`souler-introduction-${lang}`}>简介</Field.FieldLabel>
										<Textarea
											id={`souler-introduction-${lang}`}
											name="introduction"
											rows={8}
											value={current?.introduction ?? ''}
										/>
									</Field.Field>
								</Field.FieldGroup>
							</Card.Content>
							<Card.Footer><Button type="submit">保存{localeNames[lang]}</Button></Card.Footer>
						</form>
					</Card.Root>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
		<form
			method="POST"
			action="?/deleteSouler"
			class="mt-8"
			onsubmit={(event) =>
				!confirm('确定删除这个思想家及其全部 Folio 吗？') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={souler.id} /><Button type="submit" variant="destructive"
				>删除思想家</Button
			>
		</form>
	{/if}
{/snippet}

{#snippet FolioEditor(folio: PageData['folios'][number] | undefined)}
	{@const selectedThemeIds = new Set(folio?.themes.map((theme) => theme.themeId) ?? [])}
	{@const prompt = folio?.prompts.find((item) => item.isActive)}
	<h2 class="font-serif text-2xl font-semibold tracking-tight">
		{folio ? `编辑 ${folioTitle(folio)}` : '新建 Folio'}
	</h2>
	<p class="mt-2 text-sm text-muted-foreground">
		公开 Folio 前，需要补全 Folio、思想家和主题的中英文内容。
	</p>
	<form
		method="POST"
		action="?/saveFolioBase"
		enctype="multipart/form-data"
		class="mt-6 flex flex-col gap-4"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={folio?.id ?? ''} />
		<Field.FieldGroup>
			<Field.Field>
				<Field.FieldLabel for="folio-souler">思想家</Field.FieldLabel>
				<select
					id="folio-souler"
					class="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border px-2.5 text-sm shadow-xs outline-none focus-visible:ring-3"
					name="souler_id"
					required
				>
					<option value="">选择思想家</option>
					{#each data.soulers as souler (souler.id)}<option
							value={souler.id}
							selected={souler.id === folio?.soulerId}>{soulerName(souler)}</option
						>{/each}
				</select>
			</Field.Field>
			<Field.Field>
				<Field.FieldLabel for="folio-cover">封面图片</Field.FieldLabel>
				<Input
					id="folio-cover"
					name="cover_file"
					type="file"
					accept="image/png,image/jpeg,image/webp"
				/>
			</Field.Field>
		</Field.FieldGroup>
		{#if folio?.coverImageUrl}<img
				class="max-h-60 rounded-xl object-cover"
				src={folio.coverImageUrl}
				alt="Folio 封面"
			/>{/if}
		<Field.FieldSet>
			<Field.FieldLegend variant="label">发布设置</Field.FieldLegend>
			<Field.FieldGroup class="flex-row gap-5">
				<label class="flex items-center gap-2 text-sm font-medium"
					><input
						class="size-4 accent-primary"
						name="featured"
						type="checkbox"
						checked={folio?.featured ?? false}
					/> 精选</label
				><label class="flex items-center gap-2 text-sm font-medium"
					><input
						class="size-4 accent-primary"
						name="is_public"
						type="checkbox"
						checked={folio?.isPublic ?? false}
					/> 已发布</label
				>
			</Field.FieldGroup>
		</Field.FieldSet>
		<Button type="submit" class="self-start">{folio ? '保存 Folio' : '创建 Folio'}</Button>
	</form>
	{#if folio}
		<Separator class="my-6" />
		<Tabs.Root value="zh-Hans">
			<Tabs.List class="w-full justify-start overflow-x-auto">
				{#each CONTENT_LANGUAGES as lang (lang)}
					<Tabs.Trigger value={lang} class="flex-none">{localeNames[lang]}</Tabs.Trigger>
				{/each}
			</Tabs.List>
			{#each CONTENT_LANGUAGES as lang (lang)}
				{@const current = translation(folio.translations, lang)}
				<Tabs.Content value={lang}>
					<Card.Root class="mt-2">
						<form method="POST" action="?/saveFolioTranslation" use:enhance={saveWithoutNavigation}>
							<input type="hidden" name="id" value={folio.id} /><input
								type="hidden"
								name="lang"
								value={lang}
							/>
							<Card.Header><Card.Title>{localeNames[lang]}</Card.Title></Card.Header>
							<Card.Content>
								<Field.FieldGroup>
									<Field.Field>
										<Field.FieldLabel for={`folio-title-${lang}`}>标题</Field.FieldLabel>
										<Input
											id={`folio-title-${lang}`}
											name="title"
											value={current?.title ?? ''}
											required
										/>
									</Field.Field>
									<Field.Field>
										<Field.FieldLabel for={`folio-subtitle-${lang}`}>副标题</Field.FieldLabel>
										<Input
											id={`folio-subtitle-${lang}`}
											name="subtitle"
											value={current?.subtitle ?? ''}
										/>
									</Field.Field>
									<Field.Field>
										<Field.FieldLabel for={`folio-description-${lang}`}>描述</Field.FieldLabel>
										<Textarea
											id={`folio-description-${lang}`}
											name="description"
											rows={7}
											value={current?.description ?? ''}
										/>
									</Field.Field>
								</Field.FieldGroup>
							</Card.Content>
							<Card.Footer><Button type="submit">保存{localeNames[lang]}</Button></Card.Footer>
						</form>
					</Card.Root>
				</Tabs.Content>
			{/each}
		</Tabs.Root>
		<Card.Root class="mt-4">
			<form method="POST" action="?/saveFolioThemes" use:enhance={saveWithoutNavigation}>
				<input type="hidden" name="id" value={folio.id} />
				<Card.Header>
					<Card.Title>主题</Card.Title>
					<Card.Description>选择这个 Folio 关联的主题。</Card.Description>
				</Card.Header>
				<Card.Content>
					<Field.FieldSet>
						<Field.FieldLegend class="sr-only">主题</Field.FieldLegend>
						<Field.FieldGroup class="flex-row flex-wrap gap-4">
							{#each data.themes as theme (theme.id)}<label
									class="flex items-center gap-2 text-sm font-medium"
									><input
										class="size-4 accent-primary"
										name="theme_ids"
										type="checkbox"
										value={theme.id}
										checked={selectedThemeIds.has(theme.id)}
									/>
									{themeName(theme)}</label
								>{/each}
						</Field.FieldGroup>
					</Field.FieldSet>
				</Card.Content>
				<Card.Footer><Button type="submit">保存主题</Button></Card.Footer>
			</form>
		</Card.Root>
		<Card.Root class="mt-4">
			<form method="POST" action="?/saveFolioPrompt" use:enhance={saveWithoutNavigation}>
				<input type="hidden" name="id" value={folio.id} />
				<Card.Header>
					<Card.Title>系统提示词</Card.Title>
					<Card.Description>用于引导 Folio 体验的当前提示词。</Card.Description>
				</Card.Header>
				<Card.Content>
					<Field.Field>
						<Field.FieldLabel class="sr-only" for="folio-prompt">当前系统提示词</Field.FieldLabel>
						<Textarea id="folio-prompt" name="content" rows={8} value={prompt?.content ?? ''} />
					</Field.Field>
				</Card.Content>
				<Card.Footer><Button type="submit">保存提示词</Button></Card.Footer>
			</form>
		</Card.Root>
		<form
			method="POST"
			action="?/deleteFolio"
			class="mt-8"
			onsubmit={(event) =>
				!confirm('确定删除这个 Folio 及其全部体验记录吗？') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={folio.id} /><Button type="submit" variant="destructive"
				>删除 Folio</Button
			>
		</form>
	{/if}
{/snippet}
