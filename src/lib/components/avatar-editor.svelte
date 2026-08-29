<script lang="ts">
	import { onDestroy } from 'svelte';
	import { m } from '$lib/paraglide/messages.js';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Spinner } from '$lib/components/ui/spinner';
	import { toast } from 'svelte-sonner';

	let {
		name,
		imageUrl,
		previewUrl = $bindable(null),
		disabled = false,
		onapply
	}: {
		name: string;
		imageUrl: string | null;
		previewUrl?: string | null;
		disabled?: boolean;
		onapply: (file: File) => Promise<boolean>;
	} = $props();

	let input: HTMLInputElement;
	let canvas: HTMLCanvasElement;
	let open = $state(false);
	let sourceImage: HTMLImageElement | null = null;
	let zoom = $state(1);
	let centerX = 0;
	let centerY = 0;
	let dragging = false;
	let lastPointerX = 0;
	let lastPointerY = 0;
	let sourceUrl: string | null = null;
	let editorError = $state<string | null>(null);
	let saveResult: boolean | null = null;
	const initial = $derived((Array.from(name.trim())[0] ?? 'F').toUpperCase());
	const displayedImage = $derived(previewUrl ?? imageUrl);

	function releaseSourceUrl() {
		if (sourceUrl) URL.revokeObjectURL(sourceUrl);
		sourceUrl = null;
	}

	function cropSize() {
		return sourceImage ? Math.min(sourceImage.naturalWidth, sourceImage.naturalHeight) / zoom : 0;
	}

	function clampCenter() {
		if (!sourceImage) return;
		const half = cropSize() / 2;
		centerX = Math.min(sourceImage.naturalWidth - half, Math.max(half, centerX));
		centerY = Math.min(sourceImage.naturalHeight - half, Math.max(half, centerY));
	}

	function drawCrop() {
		if (!sourceImage || !canvas) return;
		clampCenter();
		const context = canvas.getContext('2d');
		if (!context) return;
		const size = cropSize();
		context.clearRect(0, 0, canvas.width, canvas.height);
		context.drawImage(
			sourceImage,
			centerX - size / 2,
			centerY - size / 2,
			size,
			size,
			0,
			0,
			canvas.width,
			canvas.height
		);
	}

	function chooseImage() {
		if (disabled) return;
		input.click();
	}

	function handleFile(event: Event) {
		const fileInput = event.currentTarget as HTMLInputElement;
		const file = fileInput.files?.[0];
		if (!file) return;
		fileInput.value = '';
		editorError = null;
		if (
			!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
			file.size > 12 * 1024 * 1024
		) {
			editorError = m.account_avatar_invalid();
			return;
		}

		releaseSourceUrl();
		sourceUrl = URL.createObjectURL(file);
		const image = new Image();
		image.onload = () => {
			sourceImage = image;
			zoom = 1;
			centerX = image.naturalWidth / 2;
			centerY = image.naturalHeight / 2;
			open = true;
			requestAnimationFrame(drawCrop);
		};
		image.onerror = () => {
			editorError = m.account_avatar_invalid();
		};
		image.src = sourceUrl;
	}

	function handleZoom(event: Event) {
		zoom = Number((event.currentTarget as HTMLInputElement).value);
		drawCrop();
	}

	function startDrag(event: PointerEvent) {
		if (!sourceImage) return;
		dragging = true;
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
		canvas.setPointerCapture(event.pointerId);
	}

	function drag(event: PointerEvent) {
		if (!dragging || !sourceImage) return;
		const bounds = canvas.getBoundingClientRect();
		const sourcePixelsPerCssPixel = cropSize() / bounds.width;
		centerX -= (event.clientX - lastPointerX) * sourcePixelsPerCssPixel;
		centerY -= (event.clientY - lastPointerY) * sourcePixelsPerCssPixel;
		lastPointerX = event.clientX;
		lastPointerY = event.clientY;
		drawCrop();
	}

	function stopDrag(event: PointerEvent) {
		dragging = false;
		if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
	}

	function saveCrop() {
		canvas.toBlob(
			async (blob) => {
				if (!blob) {
					editorError = m.account_avatar_invalid();
					return;
				}
				if (previewUrl) URL.revokeObjectURL(previewUrl);
				const avatar = new File([blob], 'avatar.webp', { type: 'image/webp' });
				previewUrl = URL.createObjectURL(blob);
				saveResult = await onapply(avatar);
				open = false;
			},
			'image/webp',
			0.9
		);
	}

	function handleOpenChangeComplete(isOpen: boolean) {
		if (isOpen || saveResult === null) return;
		if (saveResult) toast.success(m.account_profile_saved());
		else toast.error(m.account_profile_error());
		saveResult = null;
	}

	onDestroy(() => {
		releaseSourceUrl();
		if (previewUrl) URL.revokeObjectURL(previewUrl);
	});
</script>

<input
	bind:this={input}
	type="file"
	accept="image/png,image/jpeg,image/webp"
	class="sr-only"
	onchange={handleFile}
/>

<div class="flex flex-col items-center gap-2.5">
	<button
		type="button"
		onclick={chooseImage}
		{disabled}
		class="rounded-full transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
		aria-label={m.account_avatar_change()}
		aria-busy={disabled}
	>
		<Avatar.Root class="size-16 border border-border/40">
			{#if displayedImage}<Avatar.Image src={displayedImage} alt={name} />{/if}
			<Avatar.Fallback class="bg-secondary/60 font-serif text-lg text-foreground">
				{initial}
			</Avatar.Fallback>
		</Avatar.Root>
	</button>
	{#if editorError}<p class="max-w-48 text-center text-xs text-destructive">
			{editorError}
		</p>{/if}
</div>

<Dialog.Root bind:open onOpenChangeComplete={handleOpenChangeComplete}>
	<Dialog.Content
		class="sm:max-w-sm"
		closeLabel={m.dialog_close()}
		showCloseButton={!disabled}
		escapeKeydownBehavior={disabled ? 'ignore' : 'close'}
		interactOutsideBehavior={disabled ? 'ignore' : 'close'}
		aria-busy={disabled}
	>
		<Dialog.Header>
			<Dialog.Title>{m.account_avatar_crop()}</Dialog.Title>
			<Dialog.Description>{m.account_avatar_crop_hint()}</Dialog.Description>
		</Dialog.Header>

		<div class="mx-auto overflow-hidden rounded-full border border-border/40 bg-muted shadow-inner">
			<canvas
				bind:this={canvas}
				width="512"
				height="512"
				class="size-64 touch-none cursor-grab object-cover active:cursor-grabbing sm:size-72"
				onpointerdown={startDrag}
				onpointermove={drag}
				onpointerup={stopDrag}
				onpointercancel={stopDrag}
			></canvas>
		</div>

		<label class="flex items-center gap-3 text-xs text-muted-foreground">
			<span>{m.account_avatar_zoom()}</span>
			<input
				type="range"
				min="1"
				max="3"
				step="0.01"
				value={zoom}
				oninput={handleZoom}
				{disabled}
				class="h-1.5 flex-1 cursor-pointer accent-foreground"
			/>
		</label>

		<Dialog.Footer>
			<Button type="button" variant="outline" disabled={disabled} onclick={() => (open = false)}
				>{m.account_cancel()}</Button
			>
			<Button type="button" disabled={disabled} onclick={saveCrop}>
				{#if disabled}<Spinner data-icon="inline-start" />{/if}
				{disabled ? m.account_profile_saving() : m.account_avatar_apply()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
