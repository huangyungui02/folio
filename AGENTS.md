# Repository Guidelines

## Project Structure & Module Organization

This is a SvelteKit 5 application deployed to Cloudflare Workers. Route pages and layouts live in `src/routes/`; keep route-specific server code beside its route (for example, `+page.server.ts`). Shared browser-safe utilities belong in `src/lib/`, while server-only code, including Better Auth and Drizzle setup, belongs in `src/lib/server/`. Feature-owned database schemas live with their feature and are aggregated by `src/lib/server/db/schema.ts`. Static public files go in `static/`, translations in `messages/`, and Cloudflare configuration is `wrangler.jsonc`.

Organize server business code by feature under `src/lib/server/`. Within a feature or nested subfeature, prefer concise `service.ts` and `repository.ts` names for route/API-facing orchestration and persistence operations; use a qualified prefix only when multiple peers would otherwise be ambiguous.

Keep components used only by a specific page or route feature alongside their owner under `src/routes/`. When sibling routes within the same feature share a component, place it in their nearest common route directory. Reserve `src/lib/components/` for components shared across route features; do not move route-local components there merely because they are components.

Prefer locality and meaningful ownership boundaries over speculative reuse. Keep short types, constants, and helpers with the nearest code that owns them, and inline them when doing so remains readable. Create a standalone module only when it has an independent responsibility, multiple real consumers, or protects a meaningful contract; if reuse emerges later, promote the smallest cohesive unit to the nearest common owner. Likewise, introduce a directory when it groups multiple cohesive peers or represents a durable feature boundary, not merely to contain one file. Avoid generic shared or utility dumping grounds, but do not merge unrelated responsibilities solely to reduce the file count.

Use lowercase kebab-case for multi-word file names, not camelCase or PascalCase. Preserve framework-required and tool-defined file names.

## Technology Stack

- **Application:** SvelteKit 5 with TypeScript and Vite.
- **UI:** Tailwind CSS 4 and shadcn-svelte components.
- **Internationalization:** Paraglide JS with English and Simplified Chinese messages in `messages/`.
- **Authentication:** Better Auth, configured in `src/lib/server/auth/index.ts`.
- **Database:** Neon serverless PostgreSQL, connected through Cloudflare Hyperdrive and accessed with Drizzle ORM; feature schemas are aggregated in `src/lib/server/db/schema.ts`.
- **Deployment:** Cloudflare Workers via `@sveltejs/adapter-cloudflare` and `wrangler.jsonc`.

## Database Workflow

- Generate Drizzle migrations with `bun run db:generate`.

## UI Design & Implementation

- Keep the overall visual language minimal, literary, elegant, and poetic. Favor calm compositions, generous whitespace, refined typography, subtle color palettes, and restrained decoration.
- Preserve clear visual hierarchy and readability. Animation and interaction feedback should be subtle and purposeful rather than ornamental.
- Prefer existing shadcn-svelte components before building custom UI primitives. Add shadcn-svelte components when an appropriate primitive is missing, and keep installed components in `src/lib/components/ui/`.
- Use Tailwind CSS utilities for layout, spacing, typography, color, responsive behavior, and component variants.
- Minimize custom `<style>` blocks in Svelte components. Add custom CSS only when Tailwind utilities or existing component APIs cannot express the intended result cleanly, or when custom styling produces a materially better UI effect.
- Reuse shared components and established design tokens instead of introducing one-off patterns. Keep new UI consistent across light and dark themes and responsive screen sizes.
