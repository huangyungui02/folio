<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { SubmitFunction } from '@sveltejs/kit';
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import { toast } from 'svelte-sonner';
	import { m } from '$lib/paraglide/messages.js';
	import { cn } from '$lib/utils.js';
	import { Button, type ButtonVariant } from '$lib/components/ui/button';

	let {
		folioId,
		initialBookmarked,
		authenticated,
		variant = 'ghost',
		class: className,
		invalidateOnSuccess = false,
		onunauthenticated
	}: {
		folioId: string;
		initialBookmarked: boolean;
		authenticated: boolean;
		variant?: ButtonVariant;
		class?: string;
		invalidateOnSuccess?: boolean;
		onunauthenticated: () => void;
	} = $props();

	let bookmarked = $derived(initialBookmarked);
	let pending = $state(false);

	const enhanceBookmark: SubmitFunction = ({ formData }) => {
		const previous = bookmarked;
		const desired = formData.get('bookmarked') === 'true';

		bookmarked = desired;
		pending = true;

		return async ({ result }) => {
			pending = false;
			if (result.type === 'success') {
				if (invalidateOnSuccess) await invalidateAll();
				return;
			}

			bookmarked = previous;
			if (result.type === 'failure' && result.status === 401) {
				await invalidateAll();
				onunauthenticated();
				return;
			}

			toast.error(m.bookmark_update_error());
		};
	};
</script>

{#if authenticated}
	<form method="POST" action="?/setBookmark" use:enhance={enhanceBookmark}>
		<input type="hidden" name="folioId" value={folioId} />
		<input type="hidden" name="bookmarked" value={String(!bookmarked)} />
		<Button
			type="submit"
			{variant}
			size="icon"
			class={cn(className, 'disabled:opacity-100')}
			disabled={pending}
			aria-label={m.folio_bookmark()}
			aria-pressed={bookmarked}
		>
			<Bookmark fill={bookmarked ? 'currentColor' : 'none'} />
		</Button>
	</form>
{:else}
	<Button
		type="button"
		{variant}
		size="icon"
		class={className}
		onclick={onunauthenticated}
		aria-label={m.folio_bookmark()}
		aria-pressed="false"
	>
		<Bookmark />
	</Button>
{/if}
