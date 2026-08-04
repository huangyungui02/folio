<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import KeyRound from '@lucide/svelte/icons/key-round';
	import UserRound from '@lucide/svelte/icons/user-round';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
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

<main class="h-screen w-screen overflow-hidden bg-background text-foreground flex">
	<!-- Panel 1: Sidebar -->
	<aside
		class="hidden w-64 shrink-0 border-r border-border/30 bg-sidebar/50 px-6 py-10 lg:flex lg:flex-col backdrop-blur-xs h-full justify-between"
	>
		<div class="flex flex-col flex-1 min-h-0">
			<a
				class="font-serif text-3xl font-normal tracking-tight text-foreground shrink-0"
				href={publicSiteHref}>Folio</a
			>
			<p class="mt-4 max-w-40 text-xs leading-5 text-muted-foreground/80 shrink-0">
				为思想构建一个安静的双语空间。
			</p>
			<nav class="mt-10 flex flex-col gap-1.5 overflow-y-auto pr-1" aria-label="内容分区">
				<a
					class={[
						'flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 shrink-0',
						data.section === 'themes'
							? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-2xs'
							: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
					]}
					href={resolve('/admin?section=themes')}
				>
					<LayoutGrid class="size-4" />
					<span>主题</span>
					<Badge
						class="ml-auto rounded-md px-1.5 py-0.5 text-[10px] font-normal"
						variant="secondary">{data.themes.length}</Badge
					>
				</a>
				<a
					class={[
						'flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 shrink-0',
						data.section === 'soulers'
							? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-2xs'
							: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
					]}
					href={resolve('/admin?section=soulers')}
				>
					<UserRound class="size-4" />
					<span>思想家</span>
					<Badge
						class="ml-auto rounded-md px-1.5 py-0.5 text-[10px] font-normal"
						variant="secondary">{data.soulers.length}</Badge
					>
				</a>
				<a
					class={[
						'flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 shrink-0',
						data.section === 'folios'
							? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-2xs'
							: 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground'
					]}
					href={resolve('/admin?section=folios')}
				>
					<BookOpen class="size-4" />
					<span>Folios</span>
					<Badge
						class="ml-auto rounded-md px-1.5 py-0.5 text-[10px] font-normal"
						variant="secondary">{data.folios.length}</Badge
					>
				</a>
			</nav>
		</div>
		<div class="mt-auto pt-6 flex flex-col gap-4 shrink-0">
			<Separator class="bg-border/30" />
			<Button variant="ghost" size="sm" href={resolve('/admin/codes')} class="justify-start">
				<KeyRound data-icon="inline-start" />
				<span>生成兑换码</span>
			</Button>
			<div class="flex items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					href={publicSiteHref}
					class="flex-1 gap-2 rounded-xl border border-border/30 bg-secondary/15 hover:bg-secondary/30 text-muted-foreground hover:text-foreground text-xs transition-all duration-300 h-9"
				>
					<ArrowLeft class="size-3.5" strokeWidth={1.8} />
					<span>查看网站</span>
				</Button>
				<ThemeToggle
					class="shrink-0 size-9 rounded-xl border border-border/30 bg-secondary/15 hover:bg-secondary/30 transition-all duration-300 [&_svg]:size-4"
					toLightLabel="切换到日间模式"
					toDarkLabel="切换到夜间模式"
				/>
			</div>
		</div>
	</aside>

	<!-- Panel 2: List Column -->
	<section class="w-72 shrink-0 border-r border-border/30 bg-card/5 flex flex-col h-full min-h-0">
		<div class="p-6 pb-3 shrink-0">
			{#if data.section === 'themes'}
				<Button
					class="w-full justify-start gap-2 border border-dashed border-border/60 bg-transparent hover:bg-accent/40 text-muted-foreground hover:text-foreground rounded-xl transition-all duration-200 text-xs h-9"
					variant="outline"
					href={resolve('/admin?section=themes')}
				>
					<span>+ 新建主题</span>
				</Button>
			{:else if data.section === 'soulers'}
				<Button
					class="w-full justify-start gap-2 border border-dashed border-border/60 bg-transparent hover:bg-accent/40 text-muted-foreground hover:text-foreground rounded-xl transition-all duration-200 text-xs h-9"
					variant="outline"
					href={resolve('/admin?section=soulers')}
				>
					<span>+ 新建思想家</span>
				</Button>
			{:else}
				<Button
					class="w-full justify-start gap-2 border border-dashed border-border/60 bg-transparent hover:bg-accent/40 text-muted-foreground hover:text-foreground rounded-xl transition-all duration-200 text-xs h-9"
					variant="outline"
					href={resolve('/admin?section=folios')}
				>
					<span>+ 新建 Folio</span>
				</Button>
			{/if}
		</div>

		<div class="flex-1 overflow-y-auto px-6 pb-6 space-y-1">
			{#if data.section === 'themes'}
				{#each data.themes as theme (theme.id)}
					<a
						class={[
							'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-all duration-200',
							selectedTheme?.id === theme.id
								? 'bg-accent/60 text-accent-foreground font-medium'
								: 'text-muted-foreground hover:bg-accent/30 hover:text-foreground'
						]}
						href={resolve(`/admin?section=themes&id=${theme.id}` as Pathname)}
					>
						<strong class="text-sm font-medium">{themeName(theme)}</strong>
						<small class="text-[10px] uppercase tracking-wider text-muted-foreground/80"
							>{theme.key}</small
						>
					</a>
				{/each}
				{#if data.themes.length === 0}
					<p class="py-4 text-xs text-muted-foreground">
						这里暂时没有内容，创建第一项内容来开始吧。
					</p>
				{/if}
			{:else if data.section === 'soulers'}
				{#each data.soulers as souler (souler.id)}
					<a
						class={[
							'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-all duration-200',
							selectedSouler?.id === souler.id
								? 'bg-accent/60 text-accent-foreground font-medium'
								: 'text-muted-foreground hover:bg-accent/30 hover:text-foreground'
						]}
						href={resolve(`/admin?section=soulers&id=${souler.id}` as Pathname)}
					>
						<strong class="text-sm font-medium">{soulerName(souler)}</strong>
						<small class="text-[10px] uppercase tracking-wider text-muted-foreground/80">
							{souler.checked ? '已确认' : '草稿'}
						</small>
					</a>
				{/each}
				{#if data.soulers.length === 0}
					<p class="py-4 text-xs text-muted-foreground">
						这里暂时没有内容，创建第一项内容来开始吧。
					</p>
				{/if}
			{:else}
				{#each data.folios as folio (folio.id)}
					<a
						class={[
							'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-all duration-200',
							selectedFolio?.id === folio.id
								? 'bg-accent/60 text-accent-foreground font-medium'
								: 'text-muted-foreground hover:bg-accent/30 hover:text-foreground'
						]}
						href={resolve(`/admin?section=folios&id=${folio.id}` as Pathname)}
					>
						<strong class="text-sm font-medium">{folioTitle(folio)}</strong>
						<small class="text-[10px] uppercase tracking-wider text-muted-foreground/80 font-mono">
							{folio.isPublic ? '已发布' : '草稿'}
						</small>
					</a>
				{/each}
				{#if data.folios.length === 0}
					<p class="py-4 text-xs text-muted-foreground">
						这里暂时没有内容，创建第一项内容来开始吧。
					</p>
				{/if}
			{/if}
		</div>
	</section>

	<!-- Panel 3: Editor Column -->
	<section class="flex-1 h-full overflow-y-auto p-10 bg-background min-w-0">
		<div class="max-w-4xl">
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
	<div class="space-y-1 mb-6">
		<h2 class="font-serif text-2xl font-normal text-foreground">
			{theme ? `编辑 ${themeName(theme)}` : '新建主题'}
		</h2>
	</div>

	<div class="space-y-6 mt-8">
		<div class="border-b border-border/30 pb-2">
			<h3 class="font-serif text-lg font-medium text-foreground/90">基础配置</h3>
		</div>
		<form
			method="POST"
			action="?/saveThemeBase"
			class="space-y-4 max-w-md"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={theme?.id ?? ''} />
			<Field.Field>
				<Field.FieldLabel
					for="theme-key"
					class="text-xs text-muted-foreground uppercase tracking-wider"
					>标识 (Key)</Field.FieldLabel
				>
				<Input
					id="theme-key"
					name="key"
					value={theme?.key ?? ''}
					placeholder="existentialism"
					required
					class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors"
				/>
			</Field.Field>
			<Button
				type="submit"
				size="sm"
				class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
			>
				{theme ? '保存标识' : '创建主题'}
			</Button>
		</form>
	</div>

	{#if theme}
		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">名称翻译</h3>
			</div>

			<Tabs.Root value="zh-Hans" class="w-full">
				<Tabs.List
					variant="line"
					class="border-b border-border/30 bg-transparent rounded-none w-full justify-start gap-6 h-auto p-0 pb-1"
				>
					{#each CONTENT_LANGUAGES as lang (lang)}
						<Tabs.Trigger
							value={lang}
							class="rounded-none border-none p-0 pb-2 text-xs font-medium hover:text-foreground data-[state=active]:after:bottom-[-2px] relative"
						>
							{localeNames[lang]}
						</Tabs.Trigger>
					{/each}
				</Tabs.List>
				{#each CONTENT_LANGUAGES as lang (lang)}
					{@const current = translation(theme.translations, lang)}
					<Tabs.Content value={lang} class="outline-none pt-5">
						<form
							method="POST"
							action="?/saveThemeTranslation"
							use:enhance={saveWithoutNavigation}
							class="space-y-4 max-w-md"
						>
							<input type="hidden" name="id" value={theme.id} />
							<input type="hidden" name="lang" value={lang} />
							<Field.Field>
								<Field.FieldLabel
									for={`theme-name-${lang}`}
									class="text-xs text-muted-foreground uppercase tracking-wider"
									>显示名称</Field.FieldLabel
								>
								<Input
									id={`theme-name-${lang}`}
									name="name"
									value={current?.name ?? ''}
									required
									class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors"
								/>
							</Field.Field>
							<Button
								type="submit"
								size="sm"
								class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
							>
								保存 {localeNames[lang]}
							</Button>
						</form>
					</Tabs.Content>
				{/each}
			</Tabs.Root>
		</div>

		<div class="mt-16 pt-6 border-t border-destructive/20 space-y-4">
			<div>
				<h3 class="text-sm font-semibold text-destructive/80">危险区域</h3>
			</div>
			<form
				method="POST"
				action="?/deleteTheme"
				onsubmit={(event) => !confirm('确定删除这个主题吗？') && event.preventDefault()}
			>
				<input type="hidden" name="id" value={theme.id} />
				<Button
					type="submit"
					variant="destructive"
					size="sm"
					class="rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/25 transition-all text-xs"
				>
					删除主题
				</Button>
			</form>
		</div>
	{/if}
{/snippet}

{#snippet SoulerEditor(souler: PageData['soulers'][number] | undefined)}
	<div class="space-y-1 mb-6">
		<h2 class="font-serif text-2xl font-normal text-foreground">
			{souler ? `编辑 ${soulerName(souler)}` : '新建思想家'}
		</h2>
	</div>

	<div class="space-y-6 mt-8">
		<div class="border-b border-border/30 pb-2">
			<h3 class="font-serif text-lg font-medium text-foreground/90">基础信息</h3>
		</div>
		<form
			method="POST"
			action="?/saveSoulerBase"
			enctype="multipart/form-data"
			class="space-y-6 max-w-xl"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={souler?.id ?? ''} />
			<div class="grid gap-4 sm:grid-cols-2">
				<Field.Field>
					<Field.FieldLabel
						for="souler-wiki-id"
						class="text-xs text-muted-foreground uppercase tracking-wider">Wiki ID</Field.FieldLabel
					>
					<Input
						id="souler-wiki-id"
						name="wiki_id"
						value={souler?.wikiId ?? ''}
						maxlength={32}
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel
						for="souler-avatar"
						class="text-xs text-muted-foreground uppercase tracking-wider"
						>头像图片</Field.FieldLabel
					>
					<Input
						id="souler-avatar"
						name="avatar_file"
						type="file"
						accept="image/png,image/jpeg,image/webp"
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors cursor-pointer file:text-xs file:font-medium file:border-0 file:bg-transparent file:text-foreground"
					/>
				</Field.Field>
			</div>
			{#if souler?.avatarUrl}
				<div class="relative group w-32 aspect-square">
					<img
						class="aspect-square w-32 rounded-xl object-cover border border-border/40 shadow-sm"
						src={souler.avatarUrl}
						alt="思想家头像"
					/>
				</div>
			{/if}
			<div class="flex items-center gap-2">
				<input
					class="size-4 rounded border-border/60 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
					name="checked"
					id="souler-checked"
					type="checkbox"
					checked={souler?.checked ?? false}
				/>
				<label
					for="souler-checked"
					class="text-sm font-medium text-foreground/80 cursor-pointer select-none"
				>
					已确认发布
				</label>
			</div>
			<Button
				type="submit"
				size="sm"
				class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
			>
				{souler ? '保存思想家' : '创建思想家'}
			</Button>
		</form>
	</div>

	{#if souler}
		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">别名设置</h3>
			</div>
			<form
				method="POST"
				action="?/saveSoulerAliases"
				use:enhance={saveWithoutNavigation}
				class="space-y-4 max-w-xl"
			>
				<input type="hidden" name="id" value={souler.id} />
				<Field.Field>
					<Field.FieldLabel class="sr-only" for="souler-aliases">别名</Field.FieldLabel>
					<Textarea
						id="souler-aliases"
						name="aliases"
						rows={4}
						value={souler.aliases.map((alias) => alias.alias).join('\n')}
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors font-mono text-sm leading-relaxed"
						placeholder="每行输入一个别名..."
					/>
				</Field.Field>
				<Button
					type="submit"
					size="sm"
					class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
				>
					保存别名
				</Button>
			</form>
		</div>

		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">详细介绍</h3>
			</div>
			<Tabs.Root value="zh-Hans" class="w-full">
				<Tabs.List
					variant="line"
					class="border-b border-border/30 bg-transparent rounded-none w-full justify-start gap-6 h-auto p-0 pb-1"
				>
					{#each CONTENT_LANGUAGES as lang (lang)}
						<Tabs.Trigger
							value={lang}
							class="rounded-none border-none p-0 pb-2 text-xs font-medium hover:text-foreground data-[state=active]:after:bottom-[-2px] relative"
						>
							{localeNames[lang]}
						</Tabs.Trigger>
					{/each}
				</Tabs.List>
				{#each CONTENT_LANGUAGES as lang (lang)}
					{@const current = translation(souler.translations, lang)}
					<Tabs.Content value={lang} class="outline-none pt-5">
						<form
							method="POST"
							action="?/saveSoulerTranslation"
							use:enhance={saveWithoutNavigation}
							class="space-y-5 max-w-xl"
						>
							<input type="hidden" name="id" value={souler.id} />
							<input type="hidden" name="lang" value={lang} />
							<Field.Field>
								<Field.FieldLabel
									for={`souler-name-${lang}`}
									class="text-xs text-muted-foreground uppercase tracking-wider"
									>显示名称</Field.FieldLabel
								>
								<Input
									id={`souler-name-${lang}`}
									name="name"
									value={current?.name ?? ''}
									required
									class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors"
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel
									for={`souler-introduction-${lang}`}
									class="text-xs text-muted-foreground uppercase tracking-wider"
									>生平简介</Field.FieldLabel
								>
								<Textarea
									id={`souler-introduction-${lang}`}
									name="introduction"
									rows={8}
									value={current?.introduction ?? ''}
									class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors leading-relaxed"
								/>
							</Field.Field>
							<Button
								type="submit"
								size="sm"
								class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
							>
								保存 {localeNames[lang]}
							</Button>
						</form>
					</Tabs.Content>
				{/each}
			</Tabs.Root>
		</div>

		<div class="mt-16 pt-6 border-t border-destructive/20 space-y-4">
			<div>
				<h3 class="text-sm font-semibold text-destructive/80">危险区域</h3>
			</div>
			<form
				method="POST"
				action="?/deleteSouler"
				onsubmit={(event) =>
					!confirm('确定删除这个思想家及其全部 Folio 吗？') && event.preventDefault()}
			>
				<input type="hidden" name="id" value={souler.id} />
				<Button
					type="submit"
					variant="destructive"
					size="sm"
					class="rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/25 transition-all text-xs"
				>
					删除思想家
				</Button>
			</form>
		</div>
	{/if}
{/snippet}

{#snippet FolioEditor(folio: PageData['folios'][number] | undefined)}
	{@const selectedThemeIds = new Set(folio?.themes.map((theme) => theme.themeId) ?? [])}
	{@const prompt = folio?.prompts.find((item) => item.isActive)}
	<div class="space-y-1 mb-6">
		<h2 class="font-serif text-2xl font-normal text-foreground">
			{folio ? `编辑 ${folioTitle(folio)}` : '新建 Folio'}
		</h2>
	</div>

	<div class="space-y-6 mt-8">
		<div class="border-b border-border/30 pb-2">
			<h3 class="font-serif text-lg font-medium text-foreground/90">基础信息</h3>
		</div>
		<form
			method="POST"
			action="?/saveFolioBase"
			enctype="multipart/form-data"
			class="space-y-6 max-w-xl"
			use:enhance={saveWithoutNavigation}
		>
			<input type="hidden" name="id" value={folio?.id ?? ''} />
			<div class="grid gap-4 sm:grid-cols-2">
				<Field.Field>
					<Field.FieldLabel
						for="folio-souler"
						class="text-xs text-muted-foreground uppercase tracking-wider"
						>关联思想家</Field.FieldLabel
					>
					<select
						id="folio-souler"
						class="border border-border/50 bg-card/30 hover:bg-card/50 focus:border-ring/60 focus:ring-ring/25 h-9 w-full rounded-md px-2.5 text-sm shadow-xs outline-none focus-visible:ring-3 transition-all cursor-pointer"
						name="souler_id"
						required
					>
						<option value="">选择思想家</option>
						{#each data.soulers as souler (souler.id)}
							<option value={souler.id} selected={souler.id === folio?.soulerId}
								>{soulerName(souler)}</option
							>
						{/each}
					</select>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel
						for="folio-cover"
						class="text-xs text-muted-foreground uppercase tracking-wider"
						>封面图片</Field.FieldLabel
					>
					<Input
						id="folio-cover"
						name="cover_file"
						type="file"
						accept="image/png,image/jpeg,image/webp"
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors cursor-pointer file:text-xs file:font-medium file:border-0 file:bg-transparent file:text-foreground"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel
						for="folio-background"
						class="text-xs text-muted-foreground uppercase tracking-wider"
						>背景图片</Field.FieldLabel
					>
					<Input
						id="folio-background"
						name="background_file"
						type="file"
						accept="image/png,image/jpeg,image/webp"
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors cursor-pointer file:text-xs file:font-medium file:border-0 file:bg-transparent file:text-foreground"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel
						for="folio-bgm"
						class="text-xs text-muted-foreground uppercase tracking-wider"
						>背景音乐</Field.FieldLabel
					>
					<Input
						id="folio-bgm"
						name="bgm_file"
						type="file"
						accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.m4a"
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors cursor-pointer file:text-xs file:font-medium file:border-0 file:bg-transparent file:text-foreground"
					/>
				</Field.Field>
			</div>
			{#if folio?.coverImageUrl || folio?.backgroundImageUrl || folio?.bgmUrl}
				<div class="grid gap-4 sm:grid-cols-2">
					{#if folio.coverImageUrl}
						<figure class="space-y-2">
							<figcaption class="text-xs text-muted-foreground">当前封面</figcaption>
							<img
								class="max-h-48 rounded-xl object-cover border border-border/40 shadow-sm"
								src={folio.coverImageUrl}
								alt="Folio 封面"
							/>
						</figure>
					{/if}
					{#if folio.backgroundImageUrl}
						<figure class="space-y-2">
							<figcaption class="text-xs text-muted-foreground">当前背景图片</figcaption>
							<img
								class="max-h-48 rounded-xl object-cover border border-border/40 shadow-sm"
								src={folio.backgroundImageUrl}
								alt="Folio 背景"
							/>
						</figure>
					{/if}
					{#if folio.bgmUrl}
						<div class="space-y-2 sm:col-span-2">
							<p class="text-xs text-muted-foreground">当前背景音乐</p>
							<audio class="w-full" controls preload="metadata" src={folio.bgmUrl}>
								<track kind="captions" />
							</audio>
						</div>
					{/if}
				</div>
			{/if}
			<div class="flex items-center gap-6">
				<div class="flex items-center gap-2">
					<input
						class="size-4 rounded border-border/60 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
						name="featured"
						id="folio-featured"
						type="checkbox"
						checked={folio?.featured ?? false}
					/>
					<label
						for="folio-featured"
						class="text-sm font-medium text-foreground/80 cursor-pointer select-none"
					>
						精选推荐
					</label>
				</div>
				<div class="flex items-center gap-2">
					<input
						class="size-4 rounded border-border/60 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
						name="is_public"
						id="folio-public"
						type="checkbox"
						checked={folio?.isPublic ?? false}
					/>
					<label
						for="folio-public"
						class="text-sm font-medium text-foreground/80 cursor-pointer select-none"
					>
						公开已发布
					</label>
				</div>
			</div>
			<Button
				type="submit"
				size="sm"
				class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
			>
				{folio ? '保存 Folio' : '创建 Folio'}
			</Button>
		</form>
	</div>

	{#if folio}
		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">详细内容</h3>
			</div>
			<Tabs.Root value="zh-Hans" class="w-full">
				<Tabs.List
					variant="line"
					class="border-b border-border/30 bg-transparent rounded-none w-full justify-start gap-6 h-auto p-0 pb-1"
				>
					{#each CONTENT_LANGUAGES as lang (lang)}
						<Tabs.Trigger
							value={lang}
							class="rounded-none border-none p-0 pb-2 text-xs font-medium hover:text-foreground data-[state=active]:after:bottom-[-2px] relative"
						>
							{localeNames[lang]}
						</Tabs.Trigger>
					{/each}
				</Tabs.List>
				{#each CONTENT_LANGUAGES as lang (lang)}
					{@const current = translation(folio.translations, lang)}
					<Tabs.Content value={lang} class="outline-none pt-5">
						<form
							method="POST"
							action="?/saveFolioTranslation"
							use:enhance={saveWithoutNavigation}
							class="space-y-5 max-w-xl"
						>
							<input type="hidden" name="id" value={folio.id} />
							<input type="hidden" name="lang" value={lang} />
							<Field.Field>
								<Field.FieldLabel
									for={`folio-title-${lang}`}
									class="text-xs text-muted-foreground uppercase tracking-wider"
									>标题</Field.FieldLabel
								>
								<Input
									id={`folio-title-${lang}`}
									name="title"
									value={current?.title ?? ''}
									required
									class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors"
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel
									for={`folio-subtitle-${lang}`}
									class="text-xs text-muted-foreground uppercase tracking-wider"
									>副标题</Field.FieldLabel
								>
								<Input
									id={`folio-subtitle-${lang}`}
									name="subtitle"
									value={current?.subtitle ?? ''}
									class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors"
								/>
							</Field.Field>
							<Field.Field>
								<Field.FieldLabel
									for={`folio-description-${lang}`}
									class="text-xs text-muted-foreground uppercase tracking-wider"
									>描述介绍</Field.FieldLabel
								>
								<Textarea
									id={`folio-description-${lang}`}
									name="description"
									rows={7}
									value={current?.description ?? ''}
									class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors leading-relaxed"
								/>
							</Field.Field>
							<Button
								type="submit"
								size="sm"
								class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
							>
								保存 {localeNames[lang]}
							</Button>
						</form>
					</Tabs.Content>
				{/each}
			</Tabs.Root>
		</div>

		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">关联主题</h3>
			</div>
			<form
				method="POST"
				action="?/saveFolioThemes"
				use:enhance={saveWithoutNavigation}
				class="space-y-5 max-w-xl"
			>
				<input type="hidden" name="id" value={folio.id} />
				<div class="flex flex-row flex-wrap gap-3 pt-1">
					{#each data.themes as theme (theme.id)}
						<label
							class="flex items-center gap-2 text-xs font-medium text-foreground/80 hover:text-foreground cursor-pointer select-none bg-card/25 hover:bg-card/50 px-3 py-2 rounded-xl border border-border/40 transition-colors"
						>
							<input
								class="size-3.5 rounded border-border/60 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
								name="theme_ids"
								type="checkbox"
								value={theme.id}
								checked={selectedThemeIds.has(theme.id)}
							/>
							<span>{themeName(theme)}</span>
						</label>
					{/each}
				</div>
				<Button
					type="submit"
					size="sm"
					class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
				>
					保存关联主题
				</Button>
			</form>
		</div>

		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">系统提示词</h3>
			</div>
			<form
				method="POST"
				action="?/saveFolioPrompt"
				use:enhance={saveWithoutNavigation}
				class="space-y-4 max-w-xl"
			>
				<input type="hidden" name="id" value={folio.id} />
				<Field.Field>
					<Field.FieldLabel class="sr-only" for="folio-prompt">当前系统提示词</Field.FieldLabel>
					<Textarea
						id="folio-prompt"
						name="content"
						rows={8}
						value={prompt?.content ?? ''}
						class="bg-card/30 border-border/50 hover:bg-card/50 transition-colors font-mono text-sm leading-relaxed"
						placeholder="请输入大语言模型的系统提示指令..."
					/>
				</Field.Field>
				<Button
					type="submit"
					size="sm"
					class="rounded-xl shadow-xs text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
				>
					保存提示词
				</Button>
			</form>
			{#if prompt}
				<div class="mt-8 flex max-w-xl flex-col gap-4 pt-2">
					<Separator />
					<div class="flex flex-col gap-1 pt-4">
						<h4 class="font-serif text-base font-medium text-foreground/90">体验开场白</h4>
						<p class="text-xs leading-relaxed text-muted-foreground">
							按完整 AI 消息格式填写正文，并将 options 与 state 放入 &lt;metadata&gt;
							标签；用户首次输入后才会创建体验记录。
						</p>
					</div>
					<Tabs.Root value="zh-Hans" class="w-full">
						<Tabs.List variant="line" class="h-auto w-full justify-start gap-5 p-0 pb-1">
							{#each CONTENT_LANGUAGES as lang (lang)}
								<Tabs.Trigger value={lang}>
									{localeNames[lang]}
								</Tabs.Trigger>
							{/each}
						</Tabs.List>
						{#each CONTENT_LANGUAGES as lang (lang)}
							<Tabs.Content value={lang} class="pt-4 outline-none">
								<form method="POST" action="?/saveFolioOpening" use:enhance={saveWithoutNavigation}>
									<input type="hidden" name="id" value={folio.id} />
									<input type="hidden" name="lang" value={lang} />
									<Field.FieldGroup>
										<Field.Field>
											<Field.FieldLabel class="sr-only" for={`folio-opening-${lang}`}
												>{localeNames[lang]}开场白</Field.FieldLabel
											>
											<Textarea
												id={`folio-opening-${lang}`}
												name="opening"
												rows={10}
												value={prompt.openings[lang] ?? ''}
												placeholder={`请输入${localeNames[lang]}开场白；留空则首次进入时由 AI 生成。`}
											/>
										</Field.Field>
										<Field.Field orientation="horizontal">
											<Button type="submit" size="sm">
												保存 {localeNames[lang]}开场白
											</Button>
										</Field.Field>
									</Field.FieldGroup>
								</form>
							</Tabs.Content>
						{/each}
					</Tabs.Root>
				</div>
			{/if}
		</div>

		<div class="mt-16 pt-6 border-t border-destructive/20 space-y-4">
			<div>
				<h3 class="text-sm font-semibold text-destructive/80">危险区域</h3>
			</div>
			<form
				method="POST"
				action="?/deleteFolio"
				onsubmit={(event) =>
					!confirm('确定删除这个 Folio 及其全部体验记录吗？') && event.preventDefault()}
			>
				<input type="hidden" name="id" value={folio.id} />
				<Button
					type="submit"
					variant="destructive"
					size="sm"
					class="rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/25 transition-all text-xs"
				>
					删除 Folio
				</Button>
			</form>
		</div>
	{/if}
{/snippet}
