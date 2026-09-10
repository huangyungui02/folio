declare module 'sveltekit-worker' {
	const worker: { fetch: ExportedHandlerFetchHandler<Env> };
	export default worker;
}
