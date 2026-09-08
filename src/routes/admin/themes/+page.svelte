<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { Button } from '$lib/components/ui/button';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import * as Tabs from '$lib/components/ui/tabs';
	import { CONTENT_LANGUAGES, type ContentLanguage } from '$lib/content-language';
	import { localeNames } from '$lib/language';
	import { m } from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { saveWithoutNavigation } from '../save-with-toast';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const translation = <T extends { lang: ContentLanguage }>(items: T[], lang: ContentLanguage) =>
		items.find((item) => item.lang === lang);
	const themeName = (theme: PageData['themes'][number]) =>
		translation(theme.translations, getLocale())?.name ??
		translation(theme.translations, 'zh-CN')?.name ??
		translation(theme.translations, 'en')?.name ??
		theme.key;
	let selectedTheme = $derived(data.themes.find((theme) => theme.id === data.selectedId));
</script>

<svelte:head>
	<title>{m.admin_themes()} · {m.admin_studio()}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="flex h-full min-h-0 w-72 shrink-0 flex-col border-r border-border/30 bg-card/5">
	<div class="shrink-0 p-6 pb-3">
		<Button
			class="h-9 w-full justify-start gap-2 rounded-xl border border-dashed border-border/60 bg-transparent text-xs text-muted-foreground transition-all duration-200 hover:bg-accent/40 hover:text-foreground"
			variant="outline"
			href={resolve('/admin/themes')}
		>
			<span>+ {m.admin_new_theme()}</span>
		</Button>
	</div>
	<div class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-y-contain px-6 pb-6">
		{#each data.themes as theme (theme.id)}
			<a
				class={[
					'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-all duration-200',
					selectedTheme?.id === theme.id
						? 'bg-accent/60 font-medium text-accent-foreground'
						: 'text-muted-foreground hover:bg-accent/30 hover:text-foreground'
				]}
				href={resolve(`/admin/themes?id=${theme.id}` as Pathname)}
			>
				<strong class="text-sm font-medium">{themeName(theme)}</strong>
				<small class="text-[10px] tracking-wider text-muted-foreground/80 uppercase"
					>{theme.key}</small
				>
			</a>
		{/each}
		{#if data.themes.length === 0}
			<p class="py-4 text-xs text-muted-foreground">{m.admin_empty_content()}</p>
		{/if}
	</div>
</section>

<section class="h-full min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-background p-10">
	<div class="max-w-4xl">
		{@render ThemeEditor(selectedTheme)}
	</div>
</section>

{#snippet ThemeEditor(theme: PageData['themes'][number] | undefined)}
	<div class="space-y-1 mb-6">
		<h2 class="font-serif text-2xl font-normal text-foreground">
			{theme ? m.admin_edit_named({ name: themeName(theme) }) : m.admin_new_theme()}
		</h2>
	</div>

	<div class="space-y-6 mt-8">
		<div class="border-b border-border/30 pb-2">
			<h3 class="font-serif text-lg font-medium text-foreground/90">{m.admin_base_settings()}</h3>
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
					>{m.admin_key()}</Field.FieldLabel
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
				{theme ? m.admin_save_key() : m.admin_create_theme()}
			</Button>
		</form>
	</div>

	{#if theme}
		<div class="space-y-6 mt-12">
			<div class="border-b border-border/30 pb-2">
				<h3 class="font-serif text-lg font-medium text-foreground/90">
					{m.admin_name_translations()}
				</h3>
			</div>

			<Tabs.Root value="zh-CN" class="w-full">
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
									>{m.admin_display_name()}</Field.FieldLabel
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
								{m.admin_save_language({ language: localeNames[lang] })}
							</Button>
						</form>
					</Tabs.Content>
				{/each}
			</Tabs.Root>
		</div>

		<div class="mt-16 pt-6 border-t border-destructive/20 space-y-4">
			<div>
				<h3 class="text-sm font-semibold text-destructive/80">{m.admin_danger_zone()}</h3>
			</div>
			<form
				method="POST"
				action="?/deleteTheme"
				onsubmit={(event) => !confirm(m.admin_delete_theme_confirm()) && event.preventDefault()}
			>
				<input type="hidden" name="id" value={theme.id} />
				<Button
					type="submit"
					variant="destructive"
					size="sm"
					class="rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/25 transition-all text-xs"
				>
					{m.admin_delete_theme()}
				</Button>
			</form>
		</div>
	{/if}
{/snippet}
