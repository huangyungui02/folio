# Repository Guidelines

## Project Structure & Module Organization

This is a SvelteKit 5 application deployed to Cloudflare Workers. Route pages and layouts live in `src/routes/`; keep route-specific server code beside its route (for example, `+page.server.ts`). Shared browser-safe utilities belong in `src/lib/`, while server-only code, including Better Auth and Drizzle setup, belongs in `src/lib/server/`. Database schema files are in `src/lib/server/db/`. Static public files go in `static/`, translations in `messages/`, and Cloudflare configuration is `wrangler.jsonc`.

## Technology Stack

- **Application:** SvelteKit 5 with TypeScript and Vite.
- **UI:** Tailwind CSS 4 and shadcn-svelte components.
- **Internationalization:** Paraglide JS with English and Simplified Chinese messages in `messages/`.
- **Authentication:** Better Auth, configured in `src/lib/server/auth.ts`.
- **Database:** Neon serverless PostgreSQL, accessed with Drizzle ORM; schema lives in `src/lib/server/db/`.
- **Deployment:** Cloudflare Workers via `@sveltejs/adapter-cloudflare` and `wrangler.jsonc`.
