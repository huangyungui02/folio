import type { SubmitFunction } from '@sveltejs/kit';
import { toast } from 'svelte-sonner';
import { m } from '$lib/paraglide/messages';

export const saveWithoutNavigation: SubmitFunction = () => {
	return async ({ result, update }) => {
		await update({ reset: false, invalidateAll: false });
		if (result.type === 'success') {
			toast.success(result.data?.message ?? m.admin_saved());
		} else if (result.type === 'failure') {
			toast.error(result.data?.message ?? m.admin_save_failed());
		}
	};
};
