# How development works on FitQuest

These rules apply to everyone who changes this repository: people, Claude, and any other agent.
They are **strict**: if a rule can't be followed, stop and ask the repository owner rather than
working around it.

The short version:

1. **`main` is protected. Nobody commits or pushes to it directly, ever.**
2. **Every change reaches `main` through a pull request** that the owner reviews and merges.
3. **PRs are small and do one thing.** Big work is split into a stack of PRs.
4. **Agents open PRs; they never merge them.**

---

## 1. Branches

- Start every piece of work from an up-to-date `main`:
  ```bash
  git fetch origin && git switch -c feat/today-weather-card origin/main
  ```
- Branch names are `<type>/<short-kebab-description>`, with the same types as commits (§2):
  `feat/wardrobe-grid`, `fix/dark-mode-tape-contrast`, `docs/architecture-guide`, `chore/eslint-setup`.
- One branch per PR. Don't reuse a branch after its PR has merged; start a new one.
- Delete branches after they merge.

### Never

- ❌ Commit on `main`, or push to `main` (including `git push origin HEAD:main`).
- ❌ Force-push `main`, or any branch someone else is working on.
- ❌ Rewrite history on a branch that's already been reviewed, unless the reviewer asked for it. When
  you must, use `git push --force-with-lease`, never plain `--force`.
- ❌ Merge `main` into a feature branch to "catch up". Rebase onto `origin/main` instead, so history
  stays linear.

## 2. Commits

- Use **Conventional Commits**: `<type>(<optional scope>): <summary>`.
  - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `ci`, `perf`.
  - Summary in the imperative, lowercase, no full stop, at most 72 characters:
    `feat(today): show jacket recommendation from forecast`.
- A body explains **why** when it isn't obvious from the diff.
- Each commit should build. Don't leave "wip" or "fix typo" commits in a PR that's ready for review;
  tidy them up first (that's the one time rewriting your own unreviewed branch is expected).
- Never commit secrets, `.env` files, API keys, signing keys or keystores.

## 3. Pull requests

### Size and scope

- **One concern per PR.** A feature, a fix, a refactor or a tooling change, never a mix. Don't fold
  "while I was there" changes into an unrelated PR; open a separate one.
- **Aim for under 400 changed lines** of hand-written code. Generated files (lockfiles, the generated
  API client, `tokens.css`) and documentation don't count towards that, but say in the description
  what's generated.
- **Hard limit: 800 changed lines** of hand-written code. Over that, the PR must be split into a stack
  (§4). No exceptions without the owner's approval first.
- A refactor that a feature depends on goes in its own PR, before the feature.

### Before opening a PR

All of these must pass locally:

```bash
npm run lint
npm test -- --watch=false
npm run build
```

(`npm run lint` arrives with the ESLint setup. Until then, skip it and say so in the PR.)

Then:

- Rebase onto the latest `origin/main`.
- Read your own diff top to bottom, as a reviewer would. Remove debug code, commented-out code and
  stray files.
- Check the changes against the [architecture guide](architecture.md) and its PR checklist.
- Update documentation in the same PR as the code it describes.
- **Add a What's new note** if the change is something a person using the app would notice (below).

### What's new notes

The first time the app opens on a new version, a sheet lists what changed since that phone last
looked (Settings › What's new lists them all). The notes ship with the code: they're the
`WHATS_NEW` list in `src/app/core/whats-new/whats-new.ts`.

- **Which PRs:** a new feature, or a fix a person would notice. Not CI, refactors, tests or docs.
- **One note per feature:** a stacked feature adds its note in its last PR, so nothing half-built is
  announced.
- **Add it at the top** with the next `id` (ids only go up and never change), today's date as
  `released`, an ionicon, a title under 40 characters and one sentence under 100.
- **Plain words about what the person can now do**, not how it was built: "Tap your points on Today
  for every point, by day and by kind."
- **`link`** (optional) is where "Show me" goes: a path inside the Today tab, such as
  `/today/points`, so Back comes straight back to Today.
- Tick the What's new box in the PR template, or say why the change isn't user-facing.

### Opening the PR

- The title follows the commit format: `feat(today): show jacket recommendation from forecast`.
  Stacked PRs add their position: `[2/3] feat(today): weather card component`.
- Fill in every section of the PR template (`.github/pull_request_template.md`).
- **UI changes need screenshots in light and dark mode**, at phone width.
- Open the PR as a **draft** while work continues; mark it **ready for review** only when the checks
  above pass.
- **Label it** as soon as it's opened (below).

### Labels

Every PR carries **exactly one `type:` label, at least one `area:` label and exactly one `size:`
label**, plus a status label where one applies. A PR without them isn't ready for review.

| Group                  | Labels                                                                                                               | How to choose                                                                                                                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Type** (one)         | `type: feat`, `type: fix`, `type: docs`, `type: refactor`, `type: test`, `type: chore`, `type: ci`, `type: perf`     | The same as the PR title's commit type. (`style` and `build` PRs use `type: chore`.)                                                                                                                              |
| **Area** (one or more) | `area: theme`, `area: tooling`, `area: testing`, `area: architecture`, `area: workflow`, `area: native`, `area: api` | The parts of the app the PR changes. Feature areas (`area: today`, `area: wardrobe`, …) are added when each feature starts.                                                                                       |
| **Size** (one)         | `size: XS` (under 50), `size: S` (50–149), `size: M` (150–399), `size: L` (400–800)                                  | Changed lines of **hand-written** code, the same count as the size limits above. Generated files, lockfiles and docs don't count. `size: L` needs a reason in the description; over 800 means split into a stack. |
| **Status**             | `stacked`, `blocked`                                                                                                 | `stacked` while the PR's base is another PR's branch; remove it when the base becomes `main`. `blocked` when it can't merge yet, with the reason in the description; remove it when that's resolved.              |

- Keep labels accurate as the PR changes: if review pushes a PR from `size: S` to `size: M`, update it.
- Don't create new labels without the owner's agreement, except a new feature's `area:` label when that
  feature's first PR opens.
- GitHub's default labels (`bug`, `enhancement`, …) are for issues, not PRs.

### Review and merge

- **Only the repository owner merges.** Agents never merge PRs, approve their own PRs, or enable
  auto-merge.
- PRs are merged with **squash and merge**, so each PR becomes one commit on `main`. The PR title
  becomes that commit's message, which is why titles follow the commit format.
- Address every review comment, either with a change or a reply explaining why not. Push fixes as new
  commits during review, so reviewers can see what changed. They'll be squashed on merge anyway.
- Don't resolve a reviewer's comment thread yourself; let the reviewer do it.

## 4. Stacked PRs

When a change is too big for one PR, split it into a **stack**: a chain of PRs where each builds on the
one before it, and each is small and reviewable on its own.

### How to split

Split along the architecture's layers, bottom-up, so every PR builds and passes tests by itself:

1. Types, models and pure functions (with their tests)
2. Platform or API services (`core/`)
3. The feature store
4. Presentational components (`ui/`)
5. The container / page and routing

Not every stack needs all five. Two or three PRs is typical.

### How to build a stack

```bash
# PR 1: based on main
git switch -c feat/outfit-rules origin/main
# …commit…
git push -u origin feat/outfit-rules           # open PR 1 → base: main

# PR 2: based on PR 1's branch
git switch -c feat/outfit-store feat/outfit-rules
# …commit…
git push -u origin feat/outfit-store           # open PR 2 → base: feat/outfit-rules
```

- Each PR's **base branch is the PR below it**, so its diff shows only its own changes.
- Every PR in the stack lists the whole stack at the top of its description, with the current one in
  bold:
  > **Stack:** #12 outfit rules → **#13 outfit store** → #14 today page
- Titles carry their position: `[1/3]`, `[2/3]`, `[3/3]`.

### Keeping a stack up to date

- If you change a lower PR (after review feedback), rebase every PR above it:
  ```bash
  git switch feat/outfit-store && git rebase feat/outfit-rules && git push --force-with-lease
  ```

### Merging a stack

A stack merges **as one, from the top down**, never one PR at a time onto `main`. Merging each PR
separately means moving the next one onto `main` and waiting for CI to run again, for every PR.

1. Check CI is green on every PR in the stack.
2. Squash-merge the **top** PR into its base (the branch of the PR below it), then the next one down,
   and so on. Each merge lands on the branch below, so nothing needs moving onto `main` and CI
   doesn't need to run again.
3. Squash-merge the **bottom** PR into `main`. It now holds the whole stack, so the whole feature
   reaches `main` in one commit. Give that commit a title for the whole feature, with every PR
   number: `feat(today): What's new sheet after an update (#101, #102, #103)`.
4. Delete the stack's branches.

Merging PRs in any other order, or merging part of a stack, needs the owner's say-so.

## 5. Rules for Claude and other agents

Everything above applies to agents, plus:

- **Before changing anything, make sure you're on a feature branch made from the latest
  `origin/main`.** If you're on `main`, create a branch first.
- **Never push to `main`, merge a PR, approve a PR, enable auto-merge, or change branch protection
  or repository settings.** These are the owner's decisions. When the owner asks for a stack to be
  merged, merge it from the stack as one (§4, "Merging a stack").
- **Open a PR for every piece of finished work and label it** (type, area, size, and `stacked` if
  its base isn't `main`), then stop and report the PR link. Agents label through the REST API:
  `gh api repos/<owner>/<repo>/issues/<number>/labels -f "labels[]=type: feat" -f "labels[]=size: S"`. Don't keep
  stacking unrelated work on the same branch.
- **Check the size before opening a PR** (`git diff --stat origin/main`). If it's over the limits in
  §3, split it into a stack before asking for review, and explain the split.
- **Don't widen scope.** If you notice something unrelated that needs fixing, mention it (or open a
  separate PR); don't fold it in.
- **Report honestly in the PR description:** what you ran, what passed, what you couldn't check (for
  example native builds or a real device), and anything you're unsure about.
- **Never bypass a check**: no `--no-verify`, no skipping or deleting failing tests, no disabling lint
  rules to get a green build. If a check is wrong, say so in the PR and leave the fix to the owner.
- A Claude Code hook in `.claude/settings.json` blocks commits and pushes to `main`. **Don't edit or
  disable it.** If it blocks you, you're on the wrong branch.
