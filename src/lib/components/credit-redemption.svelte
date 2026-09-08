<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import TicketCheck from '@lucide/svelte/icons/ticket-check';
	import { m } from '$lib/paraglide/messages.js';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Field from '$lib/components/ui/field';
	import { Input } from '$lib/components/ui/input';
	import { Spinner } from '$lib/components/ui/spinner';
	import { toast } from 'svelte-sonner';

	let {
		authenticated,
		onunauthenticated,
		id = 'redemption-code'
	}: {
		authenticated: boolean;
		onunauthenticated?: () => void;
		id?: string;
	} = $props();

	let open = $state(false);
	let redeeming = $state(false);
	const redeemAction = $derived(`${resolve(localizeHref('/account') as Pathname)}?/redeemCode`);
	const CODE_LENGTH = 20;
	const CODE_GROUP_LENGTH = 5;

	function beginRedemption() {
		if (!authenticated) {
			onunauthenticated?.();
			return;
		}
		open = true;
	}

	const redeemCode: SubmitFunction = () => {
		redeeming = true;
		return async ({ result, formElement }) => {
			redeeming = false;
			if (result.type === 'success') {
				formElement.reset();
				await invalidateAll();
				open = false;
				toast.success(
					m.credits_redeem_success({
						credits: typeof result.data?.addedCredits === 'number' ? result.data.addedCredits : 0
					})
				);
				return;
			}
			if (result.type === 'failure') {
				const message =
					result.data?.code === 'CODE_ALREADY_REDEEMED'
						? m.access_code_used()
						: result.data?.code === 'INVALID_CODE'
							? m.access_code_invalid()
							: m.access_redeem_error();
				toast.error(message);
			}
		};
	};

	function normalizeRedemptionCode(value: string) {
		return value
			.toUpperCase()
			.replace(/[^0-9A-Z]/g, '')
			.slice(0, CODE_LENGTH);
	}

	function formatRedemptionCode(value: string) {
		const compact = normalizeRedemptionCode(value);
		const grouped = compact.match(/.{1,5}/g)?.join('-') ?? compact;

		return compact.length > 0 &&
			compact.length < CODE_LENGTH &&
			compact.length % CODE_GROUP_LENGTH === 0
			? `${grouped}-`
			: grouped;
	}

	function caretAfterCharacters(characterCount: number, formattedLength: number) {
		return Math.min(
			characterCount + Math.floor(characterCount / CODE_GROUP_LENGTH),
			formattedLength
		);
	}

	function handleCodeInput(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const cursor = input.selectionStart ?? input.value.length;
		const charactersBeforeCursor = normalizeRedemptionCode(input.value.slice(0, cursor)).length;
		const formatted = formatRedemptionCode(input.value);

		input.value = formatted;
		const nextCursor = caretAfterCharacters(charactersBeforeCursor, formatted.length);
		input.setSelectionRange(nextCursor, nextCursor);
	}

	function removeCodeCharacter(input: HTMLInputElement, characterIndex: number) {
		const compact = normalizeRedemptionCode(input.value);
		if (characterIndex < 0 || characterIndex >= compact.length) return;

		const formatted = formatRedemptionCode(
			compact.slice(0, characterIndex) + compact.slice(characterIndex + 1)
		);
		input.value = formatted;
		const nextCursor = caretAfterCharacters(characterIndex, formatted.length);
		input.setSelectionRange(nextCursor, nextCursor);
	}

	function handleCodeKeydown(event: KeyboardEvent) {
		if (event.isComposing) return;

		const input = event.currentTarget as HTMLInputElement;
		const start = input.selectionStart;
		const end = input.selectionEnd;
		if (start === null || end === null || start !== end) return;

		if (event.key === 'Backspace' && input.value[start - 1] === '-') {
			event.preventDefault();
			const characterIndex = normalizeRedemptionCode(input.value.slice(0, start - 1)).length - 1;
			removeCodeCharacter(input, characterIndex);
		}

		if (event.key === 'Delete' && input.value[start] === '-') {
			event.preventDefault();
			const characterIndex = normalizeRedemptionCode(input.value.slice(0, start)).length;
			removeCodeCharacter(input, characterIndex);
		}
	}
</script>

<Button
	type="button"
	variant="ghost"
	class="group h-14 w-full justify-start gap-3 rounded-none px-5 shadow-none has-data-[icon=inline-start]:pl-5 has-data-[icon=inline-end]:pr-5"
	onclick={beginRedemption}
>
	<TicketCheck data-icon="inline-start" class="text-muted-foreground" strokeWidth={1.6} />
	<span class="text-sm font-normal text-foreground">{m.access_code_label()}</span>
	<ChevronRight
		data-icon="inline-end"
		class="ml-auto text-muted-foreground/40 transition-transform duration-200 group-hover:translate-x-0.5"
		strokeWidth={1.6}
	/>
</Button>

{#if authenticated}
	<Dialog.Root bind:open>
		<Dialog.Content
			class="rounded-2xl border-border/30 p-6 shadow-md sm:max-w-sm"
			closeLabel={m.dialog_close()}
		>
			<Dialog.Header class="gap-2 text-left">
				<Dialog.Title class="font-serif text-xl font-medium tracking-wide">
					{m.access_code_label()}
				</Dialog.Title>
			</Dialog.Header>

			<form method="POST" action={redeemAction} use:enhance={redeemCode}>
				<Field.FieldGroup>
					<Field.Field>
						<Field.FieldLabel for={id} class="sr-only">{m.access_code_label()}</Field.FieldLabel>
						<Input
							{id}
							name="code"
							class="h-11 rounded-xl font-mono tracking-wider uppercase"
							autocomplete="off"
							autocapitalize="characters"
							spellcheck={false}
							placeholder={m.access_code_placeholder()}
							maxlength={23}
							oninput={handleCodeInput}
							onkeydown={handleCodeKeydown}
							required
						/>
						<Button type="submit" class="mt-2 w-full" disabled={redeeming}>
							{#if redeeming}
								<Spinner data-icon="inline-start" />
							{/if}
							{redeeming ? m.access_redeeming() : m.access_redeem()}
						</Button>
					</Field.Field>
				</Field.FieldGroup>
			</form>
		</Dialog.Content>
	</Dialog.Root>
{/if}
