<script lang="ts">
	import { resolve } from '$app/paths';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const translation = <T extends { lang: string }>(items: T[], lang: 'zh' | 'en') =>
		items.find((item) => item.lang === lang);
	const themeName = (theme: PageData['themes'][number]) =>
		translation(theme.translations, 'zh')?.name ??
		translation(theme.translations, 'en')?.name ??
		theme.key;
	const soulerName = (souler: PageData['soulers'][number]) =>
		translation(souler.translations, 'zh')?.name ??
		translation(souler.translations, 'en')?.name ??
		souler.wikiId ??
		'Untitled Souler';
	const folioTitle = (folio: PageData['folios'][number]) =>
		translation(folio.translations, 'zh')?.title ??
		translation(folio.translations, 'en')?.title ??
		'Untitled Folio';

	let selectedTheme = $derived(data.themes.find((theme) => theme.id === data.selectedId));
	let selectedSouler = $derived(data.soulers.find((souler) => souler.id === data.selectedId));
	let selectedFolio = $derived(data.folios.find((folio) => folio.id === data.selectedId));
</script>

<svelte:head><title>Folio admin</title></svelte:head>

<main class="min-h-screen bg-stone-50 text-stone-900">
	<header class="border-b border-stone-200 bg-white">
		<div class="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
			<div>
				<p class="text-xs font-semibold tracking-[0.18em] text-stone-500 uppercase">Echoversa</p>
				<h1 class="mt-1 text-2xl font-semibold tracking-tight">Folio content</h1>
			</div>
			<a class="text-sm text-stone-600 underline underline-offset-4" href={resolve('/')}
				>View site</a
			>
		</div>
	</header>

	<nav class="mx-auto flex max-w-7xl gap-2 px-5 pt-6" aria-label="Content sections">
		<a
			class:active={data.section === 'themes'}
			class="nav-link"
			href={resolve('/admin?section=themes')}>Themes <span>{data.themes.length}</span></a
		>
		<a
			class:active={data.section === 'soulers'}
			class="nav-link"
			href={resolve('/admin?section=soulers')}>Soulers <span>{data.soulers.length}</span></a
		>
		<a
			class:active={data.section === 'folios'}
			class="nav-link"
			href={resolve('/admin?section=folios')}>Folios <span>{data.folios.length}</span></a
		>
	</nav>

	{#if form?.message}
		<p class:error={!form.success} class="notice mx-auto mt-5 max-w-7xl px-5" role="status">
			{form.message}
		</p>
	{/if}

	<section class="mx-auto grid max-w-7xl gap-6 px-5 py-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
		<aside class="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm">
			{#if data.section === 'themes'}
				<a class="new-link" href={resolve('/admin?section=themes')}>+ New Theme</a>
				<div class="list">
					{#each data.themes as theme (theme.id)}
						<a
							class:selected={selectedTheme?.id === theme.id}
							href={resolve(`/admin?section=themes&id=${theme.id}`)}
						>
							<strong>{themeName(theme)}</strong><small>{theme.key}</small>
						</a>
					{/each}
					{#if data.themes.length === 0}<p class="empty">Create your first Theme.</p>{/if}
				</div>
			{:else if data.section === 'soulers'}
				<a class="new-link" href={resolve('/admin?section=soulers')}>+ New Souler</a>
				<div class="list">
					{#each data.soulers as souler (souler.id)}
						<a
							class:selected={selectedSouler?.id === souler.id}
							href={resolve(`/admin?section=soulers&id=${souler.id}`)}
						>
							<strong>{soulerName(souler)}</strong>
							<small>{souler.checked ? 'Approved' : 'Draft'}</small>
						</a>
					{/each}
					{#if data.soulers.length === 0}<p class="empty">Create your first Souler.</p>{/if}
				</div>
			{:else}
				<a class="new-link" href={resolve('/admin?section=folios')}>+ New Folio</a>
				<div class="list">
					{#each data.folios as folio (folio.id)}
						<a
							class:selected={selectedFolio?.id === folio.id}
							href={resolve(`/admin?section=folios&id=${folio.id}`)}
						>
							<strong>{folioTitle(folio)}</strong>
							<small>{folio.isPublic ? 'Published' : 'Draft'}</small>
						</a>
					{/each}
					{#if data.folios.length === 0}<p class="empty">Create your first Folio.</p>{/if}
				</div>
			{/if}
		</aside>

		<div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
			{#if data.section === 'themes'}
				{@render ThemeEditor(selectedTheme)}
			{:else if data.section === 'soulers'}
				{@render SoulerEditor(selectedSouler)}
			{:else}
				{@render FolioEditor(selectedFolio)}
			{/if}
		</div>
	</section>
</main>

{#snippet ThemeEditor(theme: PageData['themes'][number] | undefined)}
	{@const zh = theme ? translation(theme.translations, 'zh') : undefined}
	{@const en = theme ? translation(theme.translations, 'en') : undefined}
	<h2>{theme ? `Edit ${themeName(theme)}` : 'New Theme'}</h2>
	<p class="lead">A Theme needs both translations before it can be used on a public Folio.</p>
	<form method="POST" action="?/saveThemeBase" class="form-grid">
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
			{#each ['zh', 'en'] as lang (lang)}
				{@const current = lang === 'zh' ? zh : en}
				<form method="POST" action="?/saveThemeTranslation" class="panel">
					<input type="hidden" name="id" value={theme.id} />
					<input type="hidden" name="lang" value={lang} />
					<h3>{lang === 'zh' ? '中文' : 'English'}</h3>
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
	{@const zh = souler ? translation(souler.translations, 'zh') : undefined}
	{@const en = souler ? translation(souler.translations, 'en') : undefined}
	<h2>{souler ? `Edit ${soulerName(souler)}` : 'New Souler'}</h2>
	<p class="lead">Create the record first, then save both translations before approving it.</p>
	<form method="POST" action="?/saveSoulerBase" enctype="multipart/form-data" class="form-grid">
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
		<form method="POST" action="?/saveSoulerAliases" class="panel">
			<input type="hidden" name="id" value={souler.id} />
			<label
				>Aliases (one per line)<textarea name="aliases" rows="4"
					>{souler.aliases.map((alias) => alias.alias).join('\n')}</textarea
				></label
			>
			<button type="submit">Save aliases</button>
		</form>
		<div class="two-columns">
			{#each ['zh', 'en'] as lang (lang)}
				{@const current = lang === 'zh' ? zh : en}
				<form method="POST" action="?/saveSoulerTranslation" class="panel">
					<input type="hidden" name="id" value={souler.id} />
					<input type="hidden" name="lang" value={lang} />
					<h3>{lang === 'zh' ? '中文' : 'English'}</h3>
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
	{@const zh = folio ? translation(folio.translations, 'zh') : undefined}
	{@const en = folio ? translation(folio.translations, 'en') : undefined}
	{@const selectedThemeIds = new Set(folio?.themes.map((theme) => theme.themeId) ?? [])}
	{@const prompt = folio?.prompts.find((item) => item.isActive)}
	<h2>{folio ? `Edit ${folioTitle(folio)}` : 'New Folio'}</h2>
	<p class="lead">A public Folio requires bilingual Folio, Souler, and Theme content.</p>
	<form method="POST" action="?/saveFolioBase" enctype="multipart/form-data" class="form-grid">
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
			{#each ['zh', 'en'] as lang (lang)}
				{@const current = lang === 'zh' ? zh : en}
				<form method="POST" action="?/saveFolioTranslation" class="panel">
					<input type="hidden" name="id" value={folio.id} /><input
						type="hidden"
						name="lang"
						value={lang}
					/>
					<h3>{lang === 'zh' ? '中文' : 'English'}</h3>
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
		<form method="POST" action="?/saveFolioThemes" class="panel">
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
		<form method="POST" action="?/saveFolioPrompt" class="panel">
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
	:global(*) {
		box-sizing: border-box;
	}
	h2 {
		font-size: 1.5rem;
		font-weight: 650;
		letter-spacing: -0.025em;
	}
	h3 {
		font-size: 0.95rem;
		font-weight: 650;
	}
	.lead {
		margin: 0.5rem 0 1.5rem;
		color: #78716c;
		font-size: 0.9rem;
	}
	.nav-link {
		border-radius: 999px;
		padding: 0.55rem 0.9rem;
		color: #57534e;
		font-size: 0.9rem;
	}
	.nav-link span {
		margin-left: 0.35rem;
		color: #a8a29e;
		font-size: 0.75rem;
	}
	.nav-link.active {
		background: #292524;
		color: white;
	}
	.new-link {
		display: block;
		border-radius: 0.75rem;
		padding: 0.7rem 0.8rem;
		background: #f5f5f4;
		font-size: 0.9rem;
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
		background: #f5f5f4;
	}
	.list strong {
		font-size: 0.9rem;
		font-weight: 600;
	}
	.list small {
		color: #78716c;
		font-size: 0.75rem;
	}
	.empty {
		padding: 1rem 0.75rem;
		color: #78716c;
		font-size: 0.85rem;
	}
	.notice {
		border-radius: 0.75rem;
		color: #166534;
		font-size: 0.9rem;
	}
	.notice.error {
		color: #b91c1c;
	}
	.form-grid,
	.panel {
		display: grid;
		gap: 1rem;
	}
	.form-grid {
		padding-bottom: 1.5rem;
		border-bottom: 1px solid #e7e5e4;
	}
	.panel {
		margin-top: 1.5rem;
		padding: 1.25rem;
		border: 1px solid #e7e5e4;
		border-radius: 0.9rem;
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
		color: #44403c;
		font-size: 0.85rem;
		font-weight: 550;
	}
	input:not([type='checkbox']),
	select,
	textarea {
		width: 100%;
		border: 1px solid #d6d3d1;
		border-radius: 0.55rem;
		padding: 0.65rem 0.7rem;
		background: white;
		color: #1c1917;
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
		background: #292524;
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
		background: #b91c1c;
	}
</style>
