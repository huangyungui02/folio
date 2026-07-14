<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import type { PageServerData } from './$types';

	let { data }: { data: PageServerData } = $props();
</script>

<main class="grid min-h-screen place-items-center bg-background p-6 text-foreground">
	<Card.Root class="w-full max-w-md">
		<Card.Header>
			<Card.Title class="font-serif text-2xl">Hi, {data.user.name}!</Card.Title>
			<Card.Description>Your user ID is {data.user.id}.</Card.Description>
		</Card.Header>
		<Card.Footer>
			<form method="post" action="?/signOut" use:enhance>
				<Button type="submit" variant="outline">Sign out</Button>
			</form>
		</Card.Footer>
	</Card.Root>
</main>
