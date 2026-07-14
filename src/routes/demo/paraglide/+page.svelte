<script lang="ts">
	import { setLocale } from '$lib/paraglide/runtime';
	import { m } from '$lib/paraglide/messages.js';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
</script>

<main class="grid min-h-screen place-items-center bg-background p-6 text-foreground">
	<Card.Root class="w-full max-w-md">
		<Card.Header>
			<Card.Title class="font-serif text-2xl">{m.site_tagline()}</Card.Title>
			<Card.Description>切换语言以验证 Paraglide 配置。</Card.Description>
		</Card.Header>
		<Card.Content class="flex gap-3">
			<Button variant="outline" onclick={() => setLocale('en')}>English</Button>
			<Button variant="outline" onclick={() => setLocale('zh-Hans')}>简体中文</Button>
		</Card.Content>
		<Card.Footer class="text-sm text-muted-foreground">
			<a
				class="underline underline-offset-4"
				href="https://marketplace.visualstudio.com/items?itemName=inlang.vs-code-extension"
				target="_blank"
				rel="noreferrer">Sherlock i18n extension</a
			>
		</Card.Footer>
	</Card.Root>
</main>
