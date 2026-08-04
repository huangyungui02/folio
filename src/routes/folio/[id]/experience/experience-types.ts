export type ExperienceMessage = {
	id: string;
	role: 'user' | 'assistant';
	content: string;
	failed?: boolean;
};

export type RunSummary = {
	id: string;
	updatedAt: string;
	turnCount: number;
	state: string | null;
};

export type SavedRun = {
	id: string;
	messages: ExperienceMessage[];
	options: string[];
};

export type ExperienceFolio = {
	id: string;
	title: string;
	backgroundUrl: string | null;
	bgmUrl: string | null;
	opening: { content: string; options: string[] } | null;
};

export type StreamEvent =
	| { type: 'ready'; runId: string }
	| { type: 'delta'; delta: string }
	| { type: 'options'; options: string[] }
	| { type: 'done'; runId: string }
	| { type: 'error'; message: string };
