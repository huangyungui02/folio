<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Check from '@lucide/svelte/icons/check';
	import Clipboard from '@lucide/svelte/icons/clipboard';
	import KeyRound from '@lucide/svelte/icons/key-round';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { toast } from 'svelte-sonner';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let days = $state('7');
	let generating = $state(false);

	const generateCode: SubmitFunction = () => {
		generating = true;
		return async ({ result, update }) => {
			generating = false;
			await update({ reset: false, invalidateAll: false });
			if (result.type === 'failure') toast.error(result.data?.message ?? '兑换码生成失败。');
		};
	};

	async function copyCode() {
		if (!form || !('code' in form) || typeof form.code !== 'string') return;
		await navigator.clipboard.writeText(form.code);
		toast.success('兑换码已复制。');
	}
</script>

<svelte:head>
	<title>兑换码 · Folio 工作室</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<main class="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8 sm:py-16">
	<div class="mx-auto flex w-full max-w-2xl flex-col gap-8">
		<header class="flex items-center gap-4">
			<Button variant="ghost" size="icon" href={resolve('/admin')} aria-label="返回工作室">
				<ArrowLeft />
			</Button>
			<div>
				<p class="text-xs tracking-[0.2em] text-muted-foreground uppercase">Folio 工作室</p>
				<h1 class="mt-1 font-serif text-3xl">生成兑换码</h1>
			</div>
		</header>

		<Card.Root>
			<Card.Header>
				<Card.Title>使用天数</Card.Title>
				<Card.Description>兑换码生成时不会写入数据库，成功兑换后才会留下记录。</Card.Description>
			</Card.Header>
			<Card.Content>
				<form method="POST" action="?/generateCode" use:enhance={generateCode}>
					<Field.FieldGroup>
						<Field.Field>
							<Field.FieldLabel>快捷选择</Field.FieldLabel>
							<ToggleGroup.Root type="single" bind:value={days} variant="outline" spacing={2}>
								<ToggleGroup.Item value="7">7 天</ToggleGroup.Item>
								<ToggleGroup.Item value="30">30 天</ToggleGroup.Item>
							</ToggleGroup.Root>
						</Field.Field>
						<Field.Field>
							<Field.FieldLabel for="days">自定义天数</Field.FieldLabel>
							<Input
								id="days"
								name="days"
								type="number"
								min="1"
								max="365"
								step="1"
								bind:value={days}
								required
							/>
							<Field.FieldDescription>可输入 1 到 365 之间的整数。</Field.FieldDescription>
						</Field.Field>
						<Field.Field orientation="horizontal">
							<Button type="submit" disabled={generating}>
								{#if generating}
									<Spinner data-icon="inline-start" />
								{:else}
									<KeyRound data-icon="inline-start" />
								{/if}
								{generating ? '正在生成…' : '生成兑换码'}
							</Button>
						</Field.Field>
					</Field.FieldGroup>
				</form>
			</Card.Content>
		</Card.Root>

		{#if form && 'code' in form && typeof form.code === 'string'}
			<Card.Root>
				<Card.Header>
					<Card.Title>兑换码已生成</Card.Title>
					<Card.Description>{form.days} 天 · 固定 20 位有效字符</Card.Description>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<Alert.Root>
						<Check />
						<Alert.Title>请立即保存</Alert.Title>
						<Alert.Description>此码尚未入库，离开页面后无法再次找回。</Alert.Description>
					</Alert.Root>
					<code class="rounded-lg bg-muted p-4 text-center text-lg tracking-wider">{form.code}</code
					>
				</Card.Content>
				<Card.Footer>
					<Button type="button" variant="outline" onclick={copyCode}>
						<Clipboard data-icon="inline-start" />
						复制兑换码
					</Button>
				</Card.Footer>
			</Card.Root>
		{/if}
	</div>
</main>
