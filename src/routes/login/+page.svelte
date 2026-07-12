<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Sign in · Echoversa</title></svelte:head>

<main class="grid min-h-screen place-items-center bg-stone-50 p-5 text-stone-900">
	<section class="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-7 shadow-sm">
		<p class="text-xs font-semibold tracking-[0.18em] text-stone-500 uppercase">Echoversa</p>
		<h1 class="mt-2 text-2xl font-semibold tracking-tight">Welcome</h1>
		<p class="mt-2 text-sm text-stone-600">Sign in or create an email/password account.</p>
		{#if form?.message}<p class="mt-4 text-sm text-red-700" role="alert">{form.message}</p>{/if}
		<form method="POST" action="?/signIn" class="mt-6 grid gap-4">
			<input type="hidden" name="redirectTo" value={data.redirectTo} />
			<label>Email <input name="email" type="email" autocomplete="email" required /></label>
			<label
				>Password <input
					name="password"
					type="password"
					autocomplete="current-password"
					required
				/></label
			>
			<button type="submit">Sign in</button>
		</form>
		<form method="POST" action="?/signUp" class="mt-7 grid gap-4 border-t border-stone-200 pt-6">
			<input type="hidden" name="redirectTo" value={data.redirectTo} />
			<h2 class="font-semibold">New here?</h2>
			<label>Name <input name="name" autocomplete="name" required /></label>
			<label>Email <input name="email" type="email" autocomplete="email" required /></label>
			<label
				>Password <input
					name="password"
					type="password"
					autocomplete="new-password"
					required
				/></label
			>
			<button type="submit">Create account</button>
		</form>
	</section>
</main>

<style>
	label {
		display: grid;
		gap: 0.4rem;
		color: #44403c;
		font-size: 0.85rem;
		font-weight: 550;
	}
	input {
		width: 100%;
		border: 1px solid #d6d3d1;
		border-radius: 0.55rem;
		padding: 0.65rem 0.7rem;
		color: #1c1917;
		font: inherit;
		font-weight: 400;
	}
	button {
		border-radius: 0.55rem;
		background: #292524;
		padding: 0.65rem 0.85rem;
		color: white;
		font-size: 0.9rem;
		font-weight: 600;
	}
</style>
