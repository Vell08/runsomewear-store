<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project notes

- `data/catalog.json` is the single source of truth for product facts; all reads go through `lib/catalog.ts`.
- Assistant runs in demo mode without `LLM_API_KEY`; LLM path uses tools in `lib/tools.ts` and is guarded by `lib/guardrail.ts`.
- Guardrail test: `npx tsx tests/guardrail.test.ts`.
- Catalog JSON was augmented post-handoff with `stock` per color/size, `material`, `care`, and `size_guide` (the source asset lacked them); the required out-of-stock combos are encoded there.
