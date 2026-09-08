import type { SavedRun, StreamEvent } from './experience-types';

type LocalizedHref = (path: string) => string;

export async function requestError(response: Response, fallback: string) {
	const body = (await response.json().catch(() => null)) as {
		code?: string;
		message?: string;
	} | null;
	return {
		creditsExhausted: body?.code === 'CREDITS_EXHAUSTED',
		message: body?.message ?? fallback
	};
}

export async function fetchRun(localizedHref: LocalizedHref, folioId: string, runId: string) {
	const response = await fetch(localizedHref(`/api/folio/${folioId}/experience/runs/${runId}`));
	return { response, run: response.ok ? ((await response.json()) as SavedRun) : null };
}

export async function fetchRuns(localizedHref: LocalizedHref, folioId: string) {
	const response = await fetch(localizedHref(`/api/folio/${folioId}/experience/runs`));
	return { response, runs: response.ok ? await response.json() : null };
}

export async function consumeStream(
	stream: ReadableStream<Uint8Array>,
	onEvent: (event: StreamEvent) => void
) {
	const reader = stream.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (value) buffer += decoder.decode(value, { stream: !done });
			const entries = buffer.split('\n\n');
			buffer = entries.pop() ?? '';
			for (const entry of entries) {
				const line = entry.split('\n').find((item) => item.startsWith('data: '));
				if (line) onEvent(JSON.parse(line.slice(6)) as StreamEvent);
			}
			if (done) break;
		}
	} catch (error) {
		await reader.cancel(error).catch(() => undefined);
		throw error;
	} finally {
		reader.releaseLock();
	}
}
