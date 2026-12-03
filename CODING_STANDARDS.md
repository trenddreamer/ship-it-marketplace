# Coding standards

Each rule is a heading. Reviewers cite a rule by its heading. A breach of any rule here is a hard violation, unless the rule says it is a judgement call.

## Modules

Behaviour lives in deep modules under `app/modules/`: a lot of behaviour behind a small interface. The layout and the reasoning are in [app/modules/README.md](./app/modules/README.md). In short, a module's root files are its **entry points** (public), and everything in its subfolders (`lib/`, `tests/`, anything else) is **private**.

### How the boundaries are enforced

The first line of defense is [dependency-cruiser](https://github.com/sverweij/dependency-cruiser). Its config is `.dependency-cruiser.cjs`, and `npm run lint:boundaries` runs it (it is also part of `npm run check`). It fails the build when:

- code outside a module imports anything in that module's subfolders (`entrypoint-boundary-from-app`, `entrypoint-boundary-across-packages`);
- a test in `<module>/tests/` imports any module's subfolder internals, including its own (`tests-through-entrypoints`);
- anything other than a test imports from a `tests/` folder (`tests-folder-is-private`);
- a test file (`*.test.ts` and friends) sits anywhere other than `<module>/tests/` or the journey in `e2e/` (`tests-live-in-tests-folder`);
- a file in `e2e/` imports from `app/`, other than the demo Accounts (`app/modules/demo/accounts.ts`), which are plain data: the journey drives the app through a browser (`e2e-drives-the-browser`);
- anything other than a test file imports from `app/test-support/`, the helpers tests share across modules (`test-support-is-for-tests`);
- a file under `app/components/` imports a value from a module's entry point other than `client.ts` (`components-import-client-entry-points`);
- there is a dependency cycle (`no-circular`).

A module's own files import each other freely. The linter checks type-only imports (`import type`) as well as value imports, except in the components rule, where TypeScript erases them before they reach the browser.

These standards are the second line of defense. The linter only sees static import statements, so every rule below covers a way past the boundary that it does **not** catch. Reviewers: don't skip these on the grounds that tooling enforces boundaries. It doesn't enforce these.

### Behaviour goes in a module, not a route

New behaviour goes in a module under `app/modules/`, behind an entry point a test can call. Loaders, actions and components call modules. They don't contain business logic themselves.

### Don't weaken the boundary check

A diff must not loosen the checker. That means it must not:

- add `pathNot` exceptions, drop rules, or lower a rule's `severity` in `.dependency-cruiser.cjs`;
- narrow what `lint:boundaries` cruises (it runs `depcruise app e2e`), or remove it from `check`;
- put app code outside `app/`, where it isn't cruised.

Tightening the check is fine, e.g. adding a layering rule. Any other change to `.dependency-cruiser.cjs` or those scripts needs a reason in the ticket, and a human should sign it off.

### Don't weaken the lint or the formatter

Oxlint (`.oxlintrc.json`) and Prettier (`.prettierrc.json`, `.prettierignore`) run in the pre-commit hook and in `npm run check`. A diff must not turn a rule off, lower it to a warning, add an ignore pattern, or add an `oxlint-disable` comment without a reason in the ticket. Fix the code instead. Turning a rule on is fine.

### Don't weaken the mutation check

Mutation testing (`npm run test:mutation`, config `stryker.config.mjs`) targets a score of 85–90% and fails below 85%. A diff must not lower `thresholds`, shrink `mutate`, or raise `concurrency` without a reason in the ticket. More workers make mutants time out, and a timeout counts as killed.

A `// Stryker disable` comment covers one line (`next-line`) and one mutator, and states why the mutant is equivalent. A disable on a whole file or on all mutators, or one with no reason, needs a human's sign-off. A survivor that is a real gap in the tests gets a test, not a disable comment.

### Keep the checker able to see the code

dependency-cruiser needs a TypeScript version it supports to read `.ts` files, and to see type-only imports. It currently supports 6.x and 7.1+, but **not 7.0**. On an unsupported version it doesn't fail. It reports `no dependency violations found (0 modules ... cruised)`. After any change to TypeScript, `tsconfig.json` or the dependency-cruiser version, run `npm run lint:boundaries` and check that it cruised more than 0 modules. A 0-module run is a failure, not a pass.

### Import through entry points, by every route

The linter checks `import ... from` statements. These reach internals without it noticing, and are banned from outside a module just the same:

- Dynamic `import()` or `require()` with a computed or template path.
- Any path string that names another module's internals, e.g. in config or a test helper.

### Tests live in `tests/` and go through the entry points

- Test files live in `<module>/tests/`, nowhere else. Two places are outside `app/` and not modules: the journey in `e2e/`, and the tests of the repo's own checks in `scripts/tests/`, which test a script by running it or check that the repo's docs for agents still match the app. The linter enforces this only for files named `*.test.*`. A test named any other way (e.g. `*.spec.ts`) slips past it, so name every test `*.test.ts` or `*.test.tsx`.
- Don't `vi.mock` (or otherwise stub) another file by a path into a module's subfolder, including the module under test. `vi.mock("../lib/impl")` couples the test to internals and the linter can't see it. Mock only at the module's seams: the things it receives or the modules it imports through their entry points.
- Don't add an export to an entry point just so a test can reach it. If a test needs it, either it is part of the interface or the test should go through the interface that uses it.

### Who may act is tested through the route

A module's test proves a rule only for the Account it is handed: `stopSelling` refuses another Vendor's Product when it gets the right `vendorId`. Only the route decides which Account that is. So when a route decides who may act (`requireAccount`, `requireActingVendor`, or an id it passes to a module), or applies something to every request (middleware, or an environment flag such as `DEMO_MODE`), a test drives the route with a request and a session, not only the module. It checks both sides: the refusal (the thrown 403, 404 or redirect to `/sign-in`) and that nothing changed.

Use `callRoute` from `app/test-support/routes.ts`. It calls a route's `loader` or `action` with a real `Request`, signed in as a seeded demo Account (by email) or signed out, and `thrownBy` catches what it throws. The test file runs on its own fresh database by swapping it in with one line:

```ts
vi.mock("~/db/client.server", () => import("~/test-support/client.server"));
```

The test lives in the `tests/` folder of the module whose rule it checks, e.g. `app/modules/catalogue/tests/stop-route.test.ts`. Before you push, remove the route's check, see the test fail, and put it back. `callRoute` skips the root middleware, so a test of middleware calls the middleware itself the same way.

### Entry points are small and deliberate

The public surface is every root file, so:

- Don't re-export a subfolder wholesale (`export * from "./lib/..."`). That's a barrel that turns the internals public without the linter noticing. Export by name, only what callers need.
- Moving a file from a subfolder to the module root makes it public. Do it only when it is meant to be part of the interface.
- Prefer several small entry points (`index.ts`, `client.ts`, `server.ts`) to one large `index.ts`.

### Modules are deep

_Judgement call._ Judge depth on the whole module: a small interface hiding a lot of behaviour. A module whose interface is nearly as large as its implementation is shallow. Fold it into its caller, or move more behaviour behind the interface.

An entry point that re-exports a function from `lib/` by name (`export { toSlug } from "./lib/impl"`) is how a module exposes its behaviour, not a shallow module. Prefer it to a wrapper function that only calls through. Document the function where it is defined.

### Modules are flat

Every folder directly under `app/modules/` is a module. Don't nest a module inside another. Shared code that several modules need becomes its own module with its own entry points, not a shared folder that others reach into.

## Data

### Validate input with Zod

Anything from outside the app (form data in an action, route params, query strings, a request body) is parsed with a Zod schema before it reaches a module. Use `safeParse` where the user can fix the input, and show them the errors. Modules then work with typed values, and don't check them again. Reuse a module's schema (such as `priceSchema`) instead of writing the same rule twice.

### Prices are whole cents

A Price is stored, passed around and computed on as whole, non-negative cents (an integer), never as a decimal or float. Validate one with `priceSchema` and show one with `formatPrice`, both from `app/modules/price/`. That gives the format in [DESIGN.md §8](./DESIGN.md#8-tone-of-the-words): `R45`, `R45.50`, `R1 500` (no space after R, no decimals when whole, thousands grouped with a non-breaking space as `en-ZA` does). Never format a Price by hand.

### A write transaction goes through `writeTransaction`, which retries a busy `BEGIN`

A transaction that checks a rule, then saves, runs through `writeTransaction(database, async (tx) => ...)` from `~/modules/write-transaction`, never `database.transaction(...)` directly: `writeTransaction` is the one place that calls it. libSQL already opens it with `BEGIN IMMEDIATE`, so two clashing saves can't both start: the second gets `SQLITE_BUSY` at `BEGIN`, which would reach the user as a 500. `writeTransaction` waits and tries `BEGIN` again (up to 5 times, backing off from 25 ms), so the second save takes its turn, checks the rule and gets the module's usual refusal. Retrying is safe because nothing has run yet. A busy timeout on the client is no substitute: its busy handler blocks Node's event loop, so the transaction holding the lock can't commit while the other waits. Drizzle's `{ behavior: "immediate" }` is no substitute either: over libSQL, Drizzle ignores it. To test a clash, use `freshFileDatabase` from `~/db/fresh-database`: in memory, the second transaction fails with `TRANSACTION_ACTIVE` instead.

## Files

### Files stay under 5,000 tokens

The pre-commit hook (`scripts/check-file-tokens.sh`) rejects any staged file over about 5,000 tokens (bytes / 4) and explains how to split it. Binaries and the paths in `scripts/token-limit-exempt.txt` are exempt: workflows, migrations, lockfiles, vendored skills and generated files. Reviewers check for ways around it that the hook can't see: a file shrunk by minifying, packing lines together or deleting comments and docs, instead of being split along its responsibilities; a file moved to an exempt path to dodge the limit; or a new line in the exempt list without a human's sign-off. Only files nobody splits by hand belong on that list.

### The verify skill stays true

The verify skill (`.claude/skills/verify/`) is how agents drive the Marketplace in a browser and take a PR's screenshots, and each file in its `features/` is a recipe an agent follows word for word. A change that alters what one of those files describes, such as a label, a step, a seeded value, a page address or a message, updates that file in the same change. A new feature a person can use gets a file of its own, in the same shape, listed in `SKILL.md`. Whether a change touches a recipe, or is a feature of its own, is a judgement call. `scripts/tests/verify-skill.test.ts` catches only the drift a test can see (a feature file missing from `SKILL.md`, a Town the app doesn't offer); for the rest, search `features/` for the labels, text and seeded values you changed, and when a recipe's steps change, run it as `SKILL.md` describes. A stale recipe fails the next agent that follows it, who then has to work out the truth from the code.

### The pre-commit hook stays under 3 seconds

`scripts/pre-commit.sh` runs only fast checks on staged files: file sizes, Prettier, Oxlint and the off-design classes (`scripts/check-design-classes.ts`). Typecheck, tests, the boundary lint, or anything else that grows with the codebase runs in `npm run check` and CI, never in the hook.
