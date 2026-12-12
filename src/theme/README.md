# Theme

FitQuest's visual design comes from the "FitQuest app design" canvas
(https://claude.ai/artifact/X3VeSQUFgSLqwa2Z9dNSA7). Rules for using it are in
[docs/architecture.md §6](../../docs/architecture.md).

| File              | What                                                                    | Edit it?          |
| ----------------- | ----------------------------------------------------------------------- | ----------------- |
| `tokens.json`     | Colours (light and dark), type, weights, spacing, radii, borders, sizes | Yes, then sync    |
| `tokens.css`      | Every token as a CSS variable; dark values under `prefers-color-scheme` | **No: generated** |
| `typography.scss` | One mixin and one `.text-<style>` class per text style                  | **No: generated** |
| `ionic.scss`      | Maps tokens onto Ionic's `--ion-*` variables, plus Ionic defaults       | Yes               |
| `cards.scss`      | The card and banner surfaces, and small layout helpers                  | Yes               |
| `focus.scss`      | The keyboard focus ring (`focus-ring` mixin)                            | Yes               |

Change a token in `tokens.json`, run `npm run tokens:sync`, and commit all three files together.
`npm run tokens:check` fails if the generated files are out of date.
