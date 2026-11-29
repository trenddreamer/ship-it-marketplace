# ship-it-marketplace

The Marketplace, where households in the KZN Midlands subscribe to food and drink from local producers. Its terms are in [GLOSSARY.md](./GLOSSARY.md), and where it's going, its priorities and what it won't do are in [DIRECTION.md](./DIRECTION.md). Read it before building a feature.

Modules are deep modules: see [app/modules/README.md](./app/modules/README.md) before adding or importing one, and follow [CODING_STANDARDS.md](./CODING_STANDARDS.md). Anything that shows in the UI, its look and its words, follows [DESIGN.md](./DESIGN.md). Run `npm run check` before committing.

## Stack and commands

React Router (framework mode) on Node 22, with Drizzle over SQLite and Vitest. Routes are in `app/routes.ts` and `app/routes/`, and the schema is in `app/db/schema.ts`.

- `npm run dev`: dev server. `npm run build`: production build, which must pass.
- `npm run check`: formatting, lint, typecheck, module boundaries and tests. CI runs it on every pull request. `npm run format` fixes formatting.
- `npm run test:mutation`: mutation testing with Stryker, on demand only. Run it after you change a module's behaviour, to check that its tests pin that behaviour down. Target: a mutation score of 85–90%. See `docs/agents/mutation-testing.md`.
- `npm run db:generate`: write a migration after changing the schema. Commit both together. Production deploys apply new migrations to the demo's live database (`app/db/deploy-migrate.ts`), so a migration must only add: no drops, renames or table rebuilds. A test fails on one.
- `npm run db:migrate`, then `npm run db:seed`: set up the database in `data/` (override with `DATABASE_PATH`). The seed only fills an empty database; `npm run db:reset` rebuilds it from scratch.
- Import from `app/` with `~/`, e.g. `~/modules/vendors`.

## The Home repo

This repo's Tickets, and the agents that work on it, live in the Home repo, `trenddreamer/ship-it`, not here. The label `repo:marketplace` routes a Ticket to this repo. See [docs/agents/home-repo.md](./docs/agents/home-repo.md).

## Agent skills

### Issue tracker

Tickets are GitHub issues in the Home repo, trenddreamer/ship-it, labelled `repo:marketplace` (via `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
