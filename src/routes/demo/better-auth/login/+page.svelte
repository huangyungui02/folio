<script lang="ts">
	import { enhance } from '$app/forms';
	import * as Alert from '$lib/components/ui/alert';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<main class="grid min-h-screen place-items-center bg-background p-6 text-foreground">
	<Card.Root class="w-full max-w-md">
		<Card.Header>
			<Card.Title class="font-serif text-2xl">Account demo</Card.Title>
			<Card.Description>验证邮箱登录与注册流程。</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-5">
			{#if form?.message}
				<Alert.Root variant="destructive">
					<Alert.Title>Authentication failed</Alert.Title>
					<Alert.Description>{form.message}</Alert.Description>
				</Alert.Root>
			{/if}
			<form method="post" action="?/signInEmail" use:enhance>
				<Field.FieldGroup>
					<Field.Field data-invalid={form?.message ? true : undefined}>
						<Field.FieldLabel for="demo-email">Email</Field.FieldLabel>
						<Input
							id="demo-email"
							type="email"
							name="email"
							required
							aria-invalid={form?.message ? true : undefined}
						/>
					</Field.Field>
					<Field.Field data-invalid={form?.message ? true : undefined}>
						<Field.FieldLabel for="demo-password">Password</Field.FieldLabel>
						<Input
							id="demo-password"
							type="password"
							name="password"
							required
							aria-invalid={form?.message ? true : undefined}
						/>
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="demo-name">Name (for registration)</Field.FieldLabel>
						<Input id="demo-name" name="name" />
					</Field.Field>
					<div class="flex gap-3">
						<Button type="submit">Login</Button>
						<Button type="submit" formaction="?/signUpEmail" variant="outline">Register</Button>
					</div>
				</Field.FieldGroup>
			</form>
		</Card.Content>
	</Card.Root>
</main>
