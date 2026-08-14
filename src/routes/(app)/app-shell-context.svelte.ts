import { createContext } from 'svelte';

type AppShellContext = {
	openAuth: () => void;
};

export const [getAppShellContext, setAppShellContext] = createContext<AppShellContext>();
