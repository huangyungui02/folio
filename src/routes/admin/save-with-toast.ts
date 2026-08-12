import type { SubmitFunction } from '@sveltejs/kit';
import { toast } from 'svelte-sonner';

export const saveWithoutNavigation: SubmitFunction = () => {
	return async ({ result, update }) => {
		await update({ reset: false, invalidateAll: false });
		if (result.type === 'success') {
			toast.success(result.data?.message ?? '已保存。');
		} else if (result.type === 'failure') {
			toast.error(result.data?.message ?? '无法保存更改。');
		}
	};
};
