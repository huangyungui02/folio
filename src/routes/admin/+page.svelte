<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Button } from '$lib/components/ui/button';
	import LanguageToggle from '$lib/components/language-toggle.svelte';
	import ThemeToggle from '$lib/components/theme-toggle.svelte';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { toast } from 'svelte-sonner';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const localizedHref = (path: string) => resolve(localizeHref(path) as Pathname);

	const languageLabels: Record<ContentLanguage, string> = { 'zh-Hans': '中文', en: 'English' };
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
		'Untitled Souler';
	const folioTitle = (folio: PageData['folios'][number]) =>
		translation(folio.translations, 'zh-Hans')?.title ??
		translation(folio.translations, 'en')?.title ??
		'Untitled Folio';

	let selectedTheme = $derived(data.themes.find((theme) => theme.id === data.selectedId));
	let selectedSouler = $derived(data.soulers.find((souler) => souler.id === data.selectedId));
	let selectedFolio = $derived(data.folios.find((folio) => folio.id === data.selectedId));

	const saveWithoutNavigation: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update({ reset: false, invalidateAll: false });
			if (result.type === 'success') {
				toast.success(result.data?.message ?? 'Saved.');
			} else if (result.type === 'failure') {
				toast.error(result.data?.message ?? 'Unable to save changes.');
			}
		};
	};
</script>

<svelte:head><title>{m.admin_title()} · Folio</title></svelte:head>

<main class="min-h-screen bg-background text-foreground">
	<div class="mx-auto flex min-h-screen max-w-[1720px]">
		<aside class="hidden w-64 shrink-0 border-r bg-sidebar/90 px-6 py-10 lg:flex lg:flex-col">
			<a class="folio-serif text-4xl font-semibold" href={localizedHref('/')}>Folio</a>
			<p class="mt-7 max-w-40 text-sm leading-7 text-muted-foreground">{m.admin_subtitle()}</p>
			<nav class="mt-10 flex flex-col gap-2" aria-label="Content sections">
				<a
					class:active={data.section === 'themes'}
					class="nav-link"
					href={localizedHref('/admin?section=themes')}
					><LayoutGrid />{m.admin_themes()} <span>{data.themes.length}</span></a
				>
				<a
					class:active={data.section === 'soulers'}
					class="nav-link"
					href={localizedHref('/admin?section=soulers')}
					><UserRound />{m.admin_soulers()} <span>{data.soulers.length}</span></a
				>
				<a
					class:active={data.section === 'folios'}
					class="nav-link"
					href={localizedHref('/admin?section=folios')}
					><BookOpen />{m.admin_folios()} <span>{data.folios.length}</span></a
				>
			</nav>
			<div class="mt-auto flex items-center justify-between border-t pt-5">
				<Button variant="ghost" size="sm" href={localizedHref('/')}
					><ArrowLeft data-icon="inline-start" />{m.admin_view_site()}</Button
				><LanguageToggle /><ThemeToggle />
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
					<h1 class="folio-serif mt-1 text-3xl font-semibold">{m.admin_title()}</h1>
				</div>
				<Button variant="ghost" size="sm" class="lg:hidden" href={localizedHref('/')}
					>{m.admin_view_site()}</Button
				>
			</header>

			<section class="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
				<aside class="rounded-2xl border bg-card/70 p-3 shadow-sm backdrop-blur">
					{#if data.section === 'themes'}
						<a class="new-link" href={localizedHref('/admin?section=themes')}
							>+ {m.admin_new_theme()}</a
						>
						<div class="list">
							{#each data.themes as theme (theme.id)}
								<a
									class:selected={selectedTheme?.id === theme.id}
									href={localizedHref(`/admin?section=themes&id=${theme.id}`)}
								>
									<strong>{themeName(theme)}</strong><small>{theme.key}</small>
								</a>
							{/each}
							{#if data.themes.length === 0}<p class="empty">{m.admin_empty()}</p>{/if}
						</div>
					{:else if data.section === 'soulers'}
						<a class="new-link" href={localizedHref('/admin?section=soulers')}
							>+ {m.admin_new_souler()}</a
						>
						<div class="list">
							{#each data.soulers as souler (souler.id)}
								<a
									class:selected={selectedSouler?.id === souler.id}
									href={localizedHref(`/admin?section=soulers&id=${souler.id}`)}
								>
									<strong>{soulerName(souler)}</strong>
									<small>{souler.checked ? m.admin_approved() : m.admin_draft()}</small>
								</a>
							{/each}
							{#if data.soulers.length === 0}<p class="empty">{m.admin_empty()}</p>{/if}
						</div>
					{:else}
						<a class="new-link" href={localizedHref('/admin?section=folios')}
							>+ {m.admin_new_folio()}</a
						>
						<div class="list">
							{#each data.folios as folio (folio.id)}
								<a
									class:selected={selectedFolio?.id === folio.id}
									href={localizedHref(`/admin?section=folios&id=${folio.id}`)}
								>
									<strong>{folioTitle(folio)}</strong>
									<small>{folio.isPublic ? m.admin_published() : m.admin_draft()}</small>
								</a>
							{/each}
							{#if data.folios.length === 0}<p class="empty">{m.admin_empty()}</p>{/if}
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
	<h2>{theme ? `Edit ${themeName(theme)}` : 'New Theme'}</h2>
	<p class="lead">A Theme needs both translations before it can be used on a public Folio.</p>
	<form
		method="POST"
		action="?/saveThemeBase"
		class="form-grid"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={theme?.id ?? ''} />
		<label
			>Key <input
				name="key"
				value={theme?.key ?? ''}
				placeholder="existentialism"
				required
			/></label
		>
		<button type="submit">{theme ? 'Save key' : 'Create Theme'}</button>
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
					<label>Name <input name="name" value={current?.name ?? ''} required /></label>
					<button type="submit">Save {lang}</button>
				</form>
			{/each}
		</div>
		<form
			method="POST"
			action="?/deleteTheme"
			class="danger"
			onsubmit={(event) => !confirm('Delete this Theme?') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={theme.id} /><button type="submit">Delete Theme</button>
		</form>
	{/if}
{/snippet}

{#snippet SoulerEditor(souler: PageData['soulers'][number] | undefined)}
	<h2>{souler ? `Edit ${soulerName(souler)}` : 'New Souler'}</h2>
	<p class="lead">Create the record first, then save both translations before approving it.</p>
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
			>Avatar <input
				name="avatar_file"
				type="file"
				accept="image/png,image/jpeg,image/webp"
			/></label
		>
		{#if souler?.avatarUrl}<img
				class="preview avatar"
				src={souler.avatarUrl}
				alt="Souler avatar"
			/>{/if}
		<label class="check"
			><input name="checked" type="checkbox" checked={souler?.checked ?? false} /> Approved</label
		>
		<button type="submit">{souler ? 'Save Souler' : 'Create Souler'}</button>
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
				>Aliases (one per line)<textarea name="aliases" rows="4"
					>{souler.aliases.map((alias) => alias.alias).join('\n')}</textarea
				></label
			>
			<button type="submit">Save aliases</button>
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
					<label>Name <input name="name" value={current?.name ?? ''} required /></label>
					<label
						>Introduction <textarea name="introduction" rows="8"
							>{current?.introduction ?? ''}</textarea
						></label
					>
					<button type="submit">Save {lang}</button>
				</form>
			{/each}
		</div>
		<form
			method="POST"
			action="?/deleteSouler"
			class="danger"
			onsubmit={(event) =>
				!confirm('Delete this Souler and all its Folios?') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={souler.id} /><button type="submit">Delete Souler</button
			>
		</form>
	{/if}
{/snippet}

{#snippet FolioEditor(folio: PageData['folios'][number] | undefined)}
	{@const selectedThemeIds = new Set(folio?.themes.map((theme) => theme.themeId) ?? [])}
	{@const prompt = folio?.prompts.find((item) => item.isActive)}
	<h2>{folio ? `Edit ${folioTitle(folio)}` : 'New Folio'}</h2>
	<p class="lead">A public Folio requires bilingual Folio, Souler, and Theme content.</p>
	<form
		method="POST"
		action="?/saveFolioBase"
		enctype="multipart/form-data"
		class="form-grid"
		use:enhance={saveWithoutNavigation}
	>
		<input type="hidden" name="id" value={folio?.id ?? ''} />
		<label
			>Souler
			<select name="souler_id" required>
				<option value="">Select a Souler</option>
				{#each data.soulers as souler (souler.id)}<option
						value={souler.id}
						selected={souler.id === folio?.soulerId}>{soulerName(souler)}</option
					>{/each}
			</select>
		</label>
		<label
			>Cover image <input
				name="cover_file"
				type="file"
				accept="image/png,image/jpeg,image/webp"
			/></label
		>
		{#if folio?.coverImageUrl}<img
				class="preview"
				src={folio.coverImageUrl}
				alt="Folio cover"
			/>{/if}
		<div class="checks">
			<label class="check"
				><input name="featured" type="checkbox" checked={folio?.featured ?? false} /> Featured</label
			><label class="check"
				><input name="is_public" type="checkbox" checked={folio?.isPublic ?? false} /> Published</label
			>
		</div>
		<button type="submit">{folio ? 'Save Folio' : 'Create Folio'}</button>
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
					<label>Title <input name="title" value={current?.title ?? ''} required /></label>
					<label>Subtitle <input name="subtitle" value={current?.subtitle ?? ''} /></label>
					<label
						>Description <textarea name="description" rows="7"
							>{current?.description ?? ''}</textarea
						></label
					>
					<button type="submit">Save {lang}</button>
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
			<h3>Themes</h3>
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
			<button type="submit">Save Themes</button>
		</form>
		<form
			method="POST"
			action="?/saveFolioPrompt"
			class="panel"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={folio.id} /><label
				>Active system prompt <textarea name="content" rows="8">{prompt?.content ?? ''}</textarea
				></label
			><button type="submit">Save prompt</button>
		</form>
		<form
			method="POST"
			action="?/deleteFolio"
			class="danger"
			onsubmit={(event) => !confirm('Delete this Folio and its runs?') && event.preventDefault()}
		>
			<input type="hidden" name="id" value={folio.id} /><button type="submit">Delete Folio</button>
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
