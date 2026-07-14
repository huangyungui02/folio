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
	import { Button } from '$lib/components/ui/button';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const publicSiteHref = resolve(localizeHref('/', { locale: 'zh-Hans' }) as Pathname);

	const languageLabels: Record<ContentLanguage, string> = { 'zh-Hans': '简体中文', en: '英文' };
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
			<a class="folio-serif text-4xl font-semibold" href={publicSiteHref}>Folio</a>
			<p class="mt-7 max-w-40 text-sm leading-7 text-muted-foreground">
				为思想构建一个安静的双语空间。
			</p>
			<nav class="mt-10 flex flex-col gap-2" aria-label="内容分区">
				<a
					class:active={data.section === 'themes'}
					class="nav-link"
					href={resolve('/admin?section=themes')}
					><LayoutGrid />主题 <span>{data.themes.length}</span></a
				>
				<a
					class:active={data.section === 'soulers'}
					class="nav-link"
					href={resolve('/admin?section=soulers')}
					><UserRound />思想家 <span>{data.soulers.length}</span></a
				>
				<a
					class:active={data.section === 'folios'}
					class="nav-link"
					href={resolve('/admin?section=folios')}
					><BookOpen />Folios <span>{data.folios.length}</span></a
				>
			</nav>
			<div class="mt-auto flex items-center justify-between border-t pt-5">
				<Button variant="ghost" size="sm" href={publicSiteHref}
					><ArrowLeft data-icon="inline-start" />查看网站</Button
				><ThemeToggle toLightLabel="切换到日间模式" toDarkLabel="切换到夜间模式" />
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
					<h1 class="folio-serif mt-1 text-3xl font-semibold">Folio 工作室</h1>
				</div>
				<Button variant="ghost" size="sm" class="lg:hidden" href={publicSiteHref}>查看网站</Button>
			</header>

			<section class="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
				<aside class="rounded-2xl border bg-card/70 p-3 shadow-sm backdrop-blur">
					{#if data.section === 'themes'}
						<a class="new-link" href={resolve('/admin?section=themes')}>+ 新建主题</a>
						<div class="list">
							{#each data.themes as theme (theme.id)}
								<a
									class:selected={selectedTheme?.id === theme.id}
									href={resolve(`/admin?section=themes&id=${theme.id}` as Pathname)}
								>
									<strong>{themeName(theme)}</strong><small>{theme.key}</small>
								</a>
							{/each}
							{#if data.themes.length === 0}<p class="empty">
									这里暂时没有内容，创建第一项内容来开始吧。
								</p>{/if}
						</div>
					{:else if data.section === 'soulers'}
						<a class="new-link" href={resolve('/admin?section=soulers')}>+ 新建思想家</a>
						<div class="list">
							{#each data.soulers as souler (souler.id)}
								<a
									class:selected={selectedSouler?.id === souler.id}
									href={resolve(`/admin?section=soulers&id=${souler.id}` as Pathname)}
								>
									<strong>{soulerName(souler)}</strong>
									<small>{souler.checked ? '已确认' : '草稿'}</small>
								</a>
							{/each}
							{#if data.soulers.length === 0}<p class="empty">
									这里暂时没有内容，创建第一项内容来开始吧。
								</p>{/if}
						</div>
					{:else}
						<a class="new-link" href={resolve('/admin?section=folios')}>+ 新建 Folio</a>
						<div class="list">
							{#each data.folios as folio (folio.id)}
								<a
									class:selected={selectedFolio?.id === folio.id}
									href={resolve(`/admin?section=folios&id=${folio.id}` as Pathname)}
								>
									<strong>{folioTitle(folio)}</strong>
									<small>{folio.isPublic ? '已发布' : '草稿'}</small>
								</a>
							{/each}
							{#if data.folios.length === 0}<p class="empty">
									这里暂时没有内容，创建第一项内容来开始吧。
								</p>{/if}
						</div>
					{/if}
				</aside>

				<div class="editor rounded-2xl border bg-card/70 p-6 shadow-sm backdrop-blur">
					{#if data.section === 'themes'}
						{@render ThemeEditor(selectedTheme)}
					{:else if data.section === 'soulers'}
						{@render SoulerEditor(selectedSouler)}
					{:else}
						{@render FolioEditor(selectedFolio)}
					{/if}
				</div>
			</section>
		</div>
	</div>
</main>

{#snippet ThemeEditor(theme: PageData['themes'][number] | undefined)}
	<h2>{theme ? `编辑 ${themeName(theme)}` : '新建主题'}</h2>
	<p class="lead">主题需要完整的中英文内容，才能用于公开的 Folio。</p>
	<form
		method="POST"
		action="?/saveThemeBase"
		class="form-grid"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={theme?.id ?? ''} />
		<label
			>标识 <input
				name="key"
				value={theme?.key ?? ''}
				placeholder="existentialism"
				required
			/></label
		>
		<button type="submit">{theme ? '保存标识' : '创建主题'}</button>
	</form>
	{#if theme}
		<div class="two-columns">
			{#each CONTENT_LANGUAGES as lang (lang)}
				{@const current = translation(theme.translations, lang)}
				<form
					method="POST"
					action="?/saveThemeTranslation"
					class="panel"
					use:enhance={saveWithoutNavigation}
				>
					<input type="hidden" name="id" value={theme.id} />
					<input type="hidden" name="lang" value={lang} />
					<h3>{languageLabels[lang]}</h3>
					<label>名称 <input name="name" value={current?.name ?? ''} required /></label>
					<button type="submit">保存{languageLabels[lang]}</button>
				</form>
			{/each}
		</div>
		<form
			method="POST"
			action="?/deleteTheme"
			class="danger"
			onsubmit={(event) => !confirm('确定删除这个主题吗？') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={theme.id} /><button type="submit">删除主题</button>
		</form>
	{/if}
{/snippet}

{#snippet SoulerEditor(souler: PageData['soulers'][number] | undefined)}
	<h2>{souler ? `编辑 ${soulerName(souler)}` : '新建思想家'}</h2>
	<p class="lead">请先创建记录，再补全中英文内容并确认发布。</p>
	<form
		method="POST"
		action="?/saveSoulerBase"
		enctype="multipart/form-data"
		class="form-grid"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={souler?.id ?? ''} />
		<label>Wiki ID <input name="wiki_id" value={souler?.wikiId ?? ''} maxlength="32" /></label>
		<label
			>头像 <input name="avatar_file" type="file" accept="image/png,image/jpeg,image/webp" /></label
		>
		{#if souler?.avatarUrl}<img
				class="preview avatar"
				src={souler.avatarUrl}
				alt="思想家头像"
			/>{/if}
		<label class="check"
			><input name="checked" type="checkbox" checked={souler?.checked ?? false} /> 已确认</label
		>
		<button type="submit">{souler ? '保存思想家' : '创建思想家'}</button>
	</form>
	{#if souler}
		<form
			method="POST"
			action="?/saveSoulerAliases"
			class="panel"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={souler.id} />
			<label
				>别名（每行一个）<textarea name="aliases" rows="4"
					>{souler.aliases.map((alias) => alias.alias).join('\n')}</textarea
				></label
			>
			<button type="submit">保存别名</button>
		</form>
		<div class="two-columns">
			{#each CONTENT_LANGUAGES as lang (lang)}
				{@const current = translation(souler.translations, lang)}
				<form
					method="POST"
					action="?/saveSoulerTranslation"
					class="panel"
					use:enhance={saveWithoutNavigation}
				>
					<input type="hidden" name="id" value={souler.id} />
					<input type="hidden" name="lang" value={lang} />
					<h3>{languageLabels[lang]}</h3>
					<label>名称 <input name="name" value={current?.name ?? ''} required /></label>
					<label
						>简介 <textarea name="introduction" rows="8">{current?.introduction ?? ''}</textarea
						></label
					>
					<button type="submit">保存{languageLabels[lang]}</button>
				</form>
			{/each}
		</div>
		<form
			method="POST"
			action="?/deleteSouler"
			class="danger"
			onsubmit={(event) =>
				!confirm('确定删除这个思想家及其全部 Folio 吗？') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={souler.id} /><button type="submit">删除思想家</button>
		</form>
	{/if}
{/snippet}

{#snippet FolioEditor(folio: PageData['folios'][number] | undefined)}
	{@const selectedThemeIds = new Set(folio?.themes.map((theme) => theme.themeId) ?? [])}
	{@const prompt = folio?.prompts.find((item) => item.isActive)}
	<h2>{folio ? `编辑 ${folioTitle(folio)}` : '新建 Folio'}</h2>
	<p class="lead">公开 Folio 前，需要补全 Folio、思想家和主题的中英文内容。</p>
	<form
		method="POST"
		action="?/saveFolioBase"
		enctype="multipart/form-data"
		class="form-grid"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={folio?.id ?? ''} />
		<label
			>思想家
			<select name="souler_id" required>
				<option value="">选择思想家</option>
				{#each data.soulers as souler (souler.id)}<option
						value={souler.id}
						selected={souler.id === folio?.soulerId}>{soulerName(souler)}</option
					>{/each}
			</select>
		</label>
		<label
			>封面图片 <input
				name="cover_file"
				type="file"
				accept="image/png,image/jpeg,image/webp"
			/></label
		>
		{#if folio?.coverImageUrl}<img
				class="preview"
				src={folio.coverImageUrl}
				alt="Folio 封面"
			/>{/if}
		<div class="checks">
			<label class="check"
				><input name="featured" type="checkbox" checked={folio?.featured ?? false} /> 精选</label
			><label class="check"
				><input name="is_public" type="checkbox" checked={folio?.isPublic ?? false} /> 已发布</label
			>
		</div>
		<button type="submit">{folio ? '保存 Folio' : '创建 Folio'}</button>
	</form>
	{#if folio}
		<div class="two-columns">
			{#each CONTENT_LANGUAGES as lang (lang)}
				{@const current = translation(folio.translations, lang)}
				<form
					method="POST"
					action="?/saveFolioTranslation"
					class="panel"
					use:enhance={saveWithoutNavigation}
				>
					<input type="hidden" name="id" value={folio.id} /><input
						type="hidden"
						name="lang"
						value={lang}
					/>
					<h3>{languageLabels[lang]}</h3>
					<label>标题 <input name="title" value={current?.title ?? ''} required /></label>
					<label>副标题 <input name="subtitle" value={current?.subtitle ?? ''} /></label>
					<label
						>描述 <textarea name="description" rows="7">{current?.description ?? ''}</textarea
						></label
					>
					<button type="submit">保存{languageLabels[lang]}</button>
				</form>
			{/each}
		</div>
		<form
			method="POST"
			action="?/saveFolioThemes"
			class="panel"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={folio.id} />
			<h3>主题</h3>
			<div class="theme-checks">
				{#each data.themes as theme (theme.id)}<label class="check"
						><input
							name="theme_ids"
							type="checkbox"
							value={theme.id}
							checked={selectedThemeIds.has(theme.id)}
						/>
						{themeName(theme)}</label
					>{/each}
			</div>
			<button type="submit">保存主题</button>
		</form>
		<form
			method="POST"
			action="?/saveFolioPrompt"
			class="panel"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={folio.id} /><label
				>当前系统提示词 <textarea name="content" rows="8">{prompt?.content ?? ''}</textarea></label
			><button type="submit">保存提示词</button>
		</form>
		<form
			method="POST"
			action="?/deleteFolio"
			class="danger"
			onsubmit={(event) =>
				!confirm('确定删除这个 Folio 及其全部体验记录吗？') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={folio.id} /><button type="submit">删除 Folio</button>
		</form>
	{/if}
{/snippet}

<style>
	.folio-serif {
		font-family: var(--font-serif), Georgia, 'Times New Roman', serif;
	}
	h2 {
		font-family: var(--font-serif), Georgia, 'Times New Roman', serif;
		font-size: 1.7rem;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	h3 {
		font-size: 0.95rem;
		font-weight: 650;
	}
	.lead {
		margin: 0.5rem 0 1.5rem;
		color: var(--muted-foreground);
		font-size: 0.9rem;
	}
	.nav-link {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		border-radius: 999px;
		padding: 0.72rem 0.9rem;
		color: var(--muted-foreground);
		font-size: 0.9rem;
	}
	.nav-link span {
		margin-left: auto;
		color: var(--muted-foreground);
		font-size: 0.75rem;
	}
	.nav-link.active {
		background: var(--sidebar-accent);
		color: var(--sidebar-accent-foreground);
	}
	.new-link {
		display: block;
		border-radius: 0.75rem;
		padding: 0.7rem 0.8rem;
		background: var(--secondary);
		font-size: 0.9rem;
		font-family: var(--font-serif), Georgia, 'Times New Roman', serif;
		font-weight: 600;
	}
	.list {
		display: grid;
		gap: 0.25rem;
		margin-top: 0.75rem;
	}
	.list a {
		display: grid;
		gap: 0.15rem;
		border-radius: 0.75rem;
		padding: 0.7rem 0.8rem;
	}
	.list a:hover,
	.list a.selected {
		background: var(--accent);
	}
	.list strong {
		font-size: 0.9rem;
		font-weight: 600;
	}
	.list small {
		color: var(--muted-foreground);
		font-size: 0.75rem;
	}
	.empty {
		padding: 1rem 0.75rem;
		color: #78716c;
		font-size: 0.85rem;
	}
	.form-grid,
	.panel {
		display: grid;
		gap: 1rem;
	}
	.form-grid {
		padding-bottom: 1.5rem;
		border-bottom: 1px solid var(--border);
	}
	.panel {
		margin-top: 1.5rem;
		padding: 1.25rem;
		border: 1px solid var(--border);
		border-radius: 0.9rem;
		background: color-mix(in oklab, var(--card) 72%, transparent);
	}
	.two-columns {
		display: grid;
		gap: 1rem;
		margin-top: 1.5rem;
	}
	@media (min-width: 700px) {
		.two-columns {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	label {
		display: grid;
		gap: 0.4rem;
		color: var(--foreground);
		font-size: 0.85rem;
		font-weight: 550;
	}
	input:not([type='checkbox']),
	select,
	textarea {
		width: 100%;
		border: 1px solid var(--input);
		border-radius: 0.55rem;
		padding: 0.65rem 0.7rem;
		background: var(--background);
		color: var(--foreground);
		font: inherit;
		font-weight: 400;
	}
	textarea {
		resize: vertical;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 500;
	}
	.checks,
	.theme-checks {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}
	button {
		width: fit-content;
		border-radius: 0.55rem;
		background: var(--primary);
		padding: 0.6rem 0.85rem;
		color: white;
		font-size: 0.85rem;
		font-weight: 600;
	}
	.preview {
		max-height: 15rem;
		border-radius: 0.75rem;
		object-fit: cover;
	}
	.preview.avatar {
		width: 8rem;
		aspect-ratio: 1;
	}
	.danger {
		margin-top: 2rem;
	}
	.danger button {
		background: var(--destructive);
	}
</style>
