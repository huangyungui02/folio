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

## Build, Test, and Development Commands

Use pnpm (the lockfile is `pnpm-lock.yaml`).

- `pnpm dev` — start the Vite development server.
- `pnpm check` — sync SvelteKit, generate/check Worker types, and run `svelte-check`; run before submitting changes.
- `pnpm lint` — check Prettier formatting and ESLint rules.
- `pnpm format` — apply Prettier formatting.
- `pnpm build` — type-check Worker bindings and build the production app.
- `pnpm preview` — serve the built Cloudflare Worker locally.
- `pnpm db:generate`, `pnpm db:migrate`, and `pnpm db:push` — manage Drizzle schema changes; these require `DATABASE_URL`.

## Coding Style & Naming Conventions

Write TypeScript and Svelte components using the existing tabs-based style. Prettier enforces single quotes, no trailing commas, and a 100-character print width; let `pnpm format` make formatting decisions. Use SvelteKit conventions such as `+page.svelte`, `+layout.svelte`, and `+page.server.ts`. Use descriptive camelCase for functions and variables, PascalCase for component names, and place server-only imports under `src/lib/server/` to avoid exposing secrets to the client. Tailwind class ordering is handled by Prettier.

Treat files under `src/lib/components/ui/` as shadcn-svelte generated code. Prettier and ESLint intentionally ignore this directory; make local changes there only when updating or extending the component source.

## Testing Guidelines

There is currently no dedicated automated test suite. Treat `pnpm check` and `pnpm lint` as required validation for every change, then exercise affected routes manually with `pnpm dev`. Add focused tests alongside new test infrastructure when introducing logic that warrants regression coverage, using clear behavior-based names such as `auth-session.spec.ts`.

## Commit & Pull Request Guidelines

The existing history uses short, imperative subject lines (for example, `Initialize SvelteKit project with sv`). Keep commits narrow and explain the user-visible or architectural change. Pull requests should include a concise summary, validation commands run, linked issue when applicable, and screenshots or recordings for UI changes. Call out environment, database migration, or Cloudflare configuration changes explicitly.

## Security & Configuration

Copy `.env.example` for local configuration; never commit secrets. Keep `DATABASE_URL`, `BETTER_AUTH_SECRET`, and production `ORIGIN` in environment configuration. Regenerate Better Auth schema with `pnpm auth:schema` only when the auth configuration changes.
