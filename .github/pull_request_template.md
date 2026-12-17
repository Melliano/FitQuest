<!-- Title: <type>(<scope>): <summary>   e.g. feat(today): show jacket recommendation
     Stacked PRs: prefix with [n/total]. See docs/contributing.md. -->

**Stack:** <!-- e.g. #12 outfit rules → **#13 outfit store** → #14 today page. Write "none" if not stacked. -->

## What

<!-- What this PR changes, in a few sentences. One concern only. -->

## Why

<!-- The problem or goal. Link an issue if there is one. -->

## How to test

<!-- Steps a reviewer can follow, e.g. `npm start`, open /today, deny location permission… -->

## Screenshots

<!-- UI changes: light AND dark mode, at phone width. Write "No UI changes" otherwise. -->

## Checks

- [ ] `npm run lint` passes
- [ ] `npm test -- --watch=false` passes
- [ ] `npm run build` passes
- [ ] Under 400 changed lines of hand-written code, or split into a stack (generated files noted below)
- [ ] Follows the [architecture guide](../docs/architecture.md) and its PR checklist
- [ ] Docs updated where behaviour changed
- [ ] What's new note added (`core/whats-new/whats-new.ts`), or not user-facing
- [ ] Labelled: one `type:`, at least one `area:`, one `size:`, and `stacked` / `blocked` if they apply

## Not checked / notes for the reviewer

<!-- Anything you couldn't verify (native build, real device…), generated files, open questions. -->
