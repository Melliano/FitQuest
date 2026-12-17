# FitQuest

Ionic 9 + Angular 22 + Capacitor 8 app (TypeScript) that turns training and calorie goals into
missions, points and treats. One user, no backend: all data lives in local storage.

It follows the same standards as the Vestiarium app. The rules below are the same; where FitQuest
differs, it says so.

## Development workflow: strict rules (`docs/contributing.md`)

- **Never commit to, push to, or merge into `main`.** A hook in `.claude/settings.json` blocks it;
  don't edit or disable that hook.
- **Every change goes through a pull request.** Start on a branch from the latest `origin/main`
  (`<type>/<kebab-description>`), use Conventional Commits, fill in the PR template.
- **One concern per PR, under 400 changed lines of hand-written code (hard limit 800).** Bigger work
  is split into a stack of PRs, each based on the one below, titled `[n/total]`. When the owner says
  merge, **merge from the stack as one**: squash each PR into the branch below from the top down,
  then the bottom PR into `main` once. Never one at a time onto `main` (`docs/contributing.md` §4).
- **Label every PR**: one `type:`, one or more `area:`, one `size:`, plus `stacked` / `blocked`.
- **Agents never merge, approve or auto-merge PRs**, and never change repository settings.
- Lint, tests and build must pass before review. Never bypass checks.
- **What's new note:** a PR a user would notice (a feature, or a visible fix) adds its note to the top
  of `WHATS_NEW` in `src/app/core/whats-new/whats-new.ts` (next id, one plain sentence, optional
  "Show me" link inside the Today tab). A stack adds one, in its last PR. Rules: `docs/contributing.md`.

## Read before writing code

- **Architecture and coding rules:** `docs/architecture.md`. Key points:
  - Smart containers (`*.page.ts`, `*.container.ts`) own data; presentational components in `ui/`
    only use `input()`/`output()` and never inject stores, services or the router.
  - **Signal names start with `$`** (`$count`), except `input()` and `model()`.
  - **State:** one app-wide `QuestStore` in `core/quest/` (every tab shares the same data). Points
    rules are pure functions in `core/quest/rules.ts`; points are worked out, never stored.
  - Pages build view models with `computed()` + pure mappers in `features/<x>/data/*.mappers.ts`.
  - `OnPush` is the default: never set `changeDetection`. `inject()`, built-in control flow with
    `track`, no `any`, no `as` (except `as const`), no `!`, no methods called from templates, no
    manual `subscribe()`, no inline templates or styles.
  - Folders: `core/`, `shared/`, `features/`. No feature → feature imports.
- **Storage (§8):** only `core/platform/storage.service.ts` touches storage (Capacitor Preferences); data is
  checked with Zod in `core/quest/quest.schema.ts` and versioned. Change the saved shape → bump
  `STORAGE_VERSION` and write a migration. The one exception is What's new's "seen up to" number,
  its own key checked in `core/whats-new/whats-new.schema.ts`, so backups never carry it.
- **Testing:** `docs/testing.md`. Every injected dependency is mocked with typed `.mock.ts`
  factories; builders in `src/testing/builders/`; no real dates (use `ClockService` mocks).
- **Visual design:** the "FitQuest app design" canvas, https://claude.ai/artifact/X3VeSQUFgSLqwa2Z9dNSA7
  (screens plus the points rules note).
- **Styling:** every colour, spacing, font size, radius and shadow comes from a token in
  `src/theme/tokens.json` (`var(--…)`) or a `.text-*` class. No raw hex or px in component styles,
  no dark-mode CSS in components, no `::ng-deep`.

## Ionic 9 note

Standalone components import from `@ionic/angular`, **not** `@ionic/angular/standalone`.

## Commands

- `npm start`: dev server at http://localhost:4200
- `npm test -- --watch=false`: unit tests (Vitest)
- `npm run lint`: ESLint + Stylelint
- `npm run build`: production build
- `npm run tokens:sync` / `tokens:check`: regenerate / verify `tokens.css` and `typography.scss`
