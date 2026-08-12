export function text(data: FormData, name: string) {
	return data.get(name)?.toString().trim() ?? '';
}

export function uploadedFile(data: FormData, name: string) {
	const file = data.get(name);
	return file instanceof File && file.size ? file : null;
}
