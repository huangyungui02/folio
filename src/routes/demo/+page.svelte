<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
</script>

<main class="grid min-h-screen place-items-center bg-background p-6 text-foreground">
	<Card.Root class="w-full max-w-md">
		<Card.Header>
			<Card.Title class="font-serif text-2xl">Folio demos</Card.Title>
			<Card.Description>用于验证项目基础能力的内部页面。</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-3">
			<Button variant="outline" href={resolve('/demo/better-auth')}>Better Auth</Button>
			<Button variant="outline" href={resolve('/demo/paraglide')}>Paraglide</Button>
		</Card.Content>
	</Card.Root>
</main>
