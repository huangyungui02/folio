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
	import { saveWithoutNavigation } from '../save-with-toast';
	import type { PageData } from './$types';
	import { Textarea } from '$lib/components/ui/textarea';

	let { data }: { data: PageData } = $props();

	const translation = <T extends { lang: ContentLanguage }>(items: T[], lang: ContentLanguage) =>
		items.find((item) => item.lang === lang);
	const soulerName = (souler: PageData['soulers'][number]) =>
		translation(souler.translations, 'zh-Hans')?.name ??
		translation(souler.translations, 'en')?.name ??
		souler.wikiId ??
		'未命名思想家';
	let selectedSouler = $derived(data.soulers.find((souler) => souler.id === data.selectedId));
</script>

<svelte:head>
	<title>思想家 · Folio 工作室</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<section class="flex h-full min-h-0 w-72 shrink-0 flex-col border-r border-border/30 bg-card/5">
	<div class="shrink-0 p-6 pb-3">
		<Button
			class="h-9 w-full justify-start gap-2 rounded-xl border border-dashed border-border/60 bg-transparent text-xs text-muted-foreground transition-all duration-200 hover:bg-accent/40 hover:text-foreground"
			variant="outline"
			href={resolve('/admin/soulers')}
		>
			<span>+ 新建思想家</span>
		</Button>
	</div>
	<div class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-y-contain px-6 pb-6">
		{#each data.soulers as souler (souler.id)}
			<a
				class={[
					'flex flex-col gap-0.5 rounded-xl px-3 py-2.5 transition-all duration-200',
					selectedSouler?.id === souler.id
						? 'bg-accent/60 font-medium text-accent-foreground'
						: 'text-muted-foreground hover:bg-accent/30 hover:text-foreground'
				]}
				href={resolve(`/admin/soulers?id=${souler.id}` as Pathname)}
			>
				<strong class="text-sm font-medium">{soulerName(souler)}</strong>
				<small class="text-[10px] tracking-wider text-muted-foreground/80 uppercase">
					{souler.checked ? '已确认' : '草稿'}
				</small>
			</a>
		{/each}
		{#if data.soulers.length === 0}
			<p class="py-4 text-xs text-muted-foreground">这里暂时没有内容，创建第一项内容来开始吧。</p>
		{/if}
	</div>
</section>

<section class="h-full min-w-0 flex-1 overflow-y-auto overscroll-y-contain bg-background p-10">
	<div class="max-w-4xl">
		{@render SoulerEditor(selectedSouler)}
	</div>
</section>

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
					!confirm('确定删除这个思想家吗？已关联的 Folio 会保留并解除关联。') &&
					event.preventDefault()}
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
