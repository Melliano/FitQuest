# FitQuest architecture guide

Copied from the Vestiarium project's guide so both apps follow the same standards; examples about
weather and outfits come from there and still show the pattern. How we structure and write the FitQuest app: Angular 22, Ionic 9 and Capacitor 8, in TypeScript.
Every rule here exists to keep three things true as the app grows:

1. **You can find things.** Code lives where its name says it lives.
2. **You can change one thing without breaking another.** Dependencies point one way, and UI pieces
   don't know where their data comes from.
3. **State is obvious.** For any value on screen, you can point to the one place that owns it.

When a rule here gets in the way of those goals, raise it and change the guide. Don't quietly break it.

For visual design see the
[FitQuest app design](https://claude.ai/artifact/X3VeSQUFgSLqwa2Z9dNSA7) canvas.

---

## 1. Folder structure

```
src/app/
  core/                 App-wide singletons. Loaded once, never imported by shared/.
    models/             App-wide domain models (QuestData, Workout, GoalProgress…)
    platform/           Wrappers around browser and Capacitor APIs (local storage, clock…)
    quest/              The app-wide QuestStore, its repository, and the points rules (pure)
    error/              Global error handler, toast service
    layout/             The tabs shell
  shared/               Reusable, feature-agnostic building blocks. No business logic.
    ui/                 Presentational components (goal row, progress bar, segmented switch…)
    models/             Types several features and shared components use (IsoDate…)
    util/               Pure functions (dates, number formatting)
  features/
    today/              One folder per tab: Today, Calories, Log, Goals, Rewards
      today.routes.ts   The feature's routes (lazy-loaded from app.routes.ts)
      today.page.ts     Smart container: the routed page
      data/             The feature's view models and pure mappers
      ui/               Presentational components used only by this feature
  app.ts, app.config.ts, app.routes.ts
```

**Where FitQuest's state lives.** Every tab reads the same points, entries and treats, so there is one
app-wide store, `core/quest/quest.store.ts` (`providedIn: 'root'`, loaded by `provideAppInitializer`).
The points rules are pure functions beside it (`rules.ts`, `entries.ts`, `preview.ts`). Features don't
need their own stores yet: each page builds its view model with a `computed()` over the store and a
pure mapper in `features/<x>/data/`. Add a feature store when a feature gets state of its own.

### Dependency rules

Imports may only point **down** this list:

```
features/*  →  shared/  →  (nothing in app)
features/*  →  core/
core/       →  shared/util and shared/models only
```

- **A feature never imports from another feature.** If two features need the same thing, move it to
  `shared/` (if it's UI or a pure util) or `core/` (if it's an app-wide service).
- **`shared/` never imports from `core/` or `features/`.** Shared components get everything through
  inputs, so they can't reach for services.
- Use the path aliases `@core/*`, `@shared/*` and `@features/*` instead of long relative paths
  (`../../../`). Relative imports are fine inside one feature folder.

These rules should be enforced by lint (see §12), not by memory.

---

## 2. Smart containers and presentational components

Every component is one of two kinds. Decide which before you write it, and keep it that way.

|             | Smart container                                | Presentational (dumb) component         |
| ----------- | ---------------------------------------------- | --------------------------------------- |
| Job         | Gets data, owns state, handles actions         | Displays inputs, emits events           |
| Knows about | Stores, services, the router                   | Only its own `input()`s and `output()`s |
| Injects     | Stores and services                            | Nothing, except purely visual helpers   |
| Lives in    | `features/<x>/*.page.ts` (or `*.container.ts`) | `features/<x>/ui/` or `shared/ui/`      |
| Tested with | A stubbed store                                | Plain inputs, no `TestBed` providers    |
| Reusable?   | No, it's tied to one screen                    | Yes, that's the point                   |

### Smart container (routed page)

```ts
// features/today/today.page.ts
@Component({
  selector: 'app-today-page',
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, WeatherCard, OutfitSuggestion],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  protected readonly store = inject(TodayStore);
}
```

```html
<!-- features/today/today.page.html -->
<ion-header
  ><ion-toolbar><ion-title>Today</ion-title></ion-toolbar></ion-header
>
<ion-content class="ion-padding">
  @if (store.$forecast(); as forecast) {
  <app-weather-card [forecast]="forecast" (refresh)="store.reload()" />
  <app-outfit-suggestion [suggestion]="store.$suggestion()" (wear)="store.markWorn($event)" />
  } @else if (store.$error()) {
  <p>We couldn't load the weather. Pull down to try again.</p>
  }
</ion-content>
```

### Presentational component

```ts
// features/today/ui/weather-card.ts
@Component({
  selector: 'app-weather-card',
  imports: [TemperaturePipe],
  templateUrl: './weather-card.html',
  styleUrl: './weather-card.scss',
})
export class WeatherCard {
  readonly forecast = input.required<Forecast>();
  readonly refresh = output<void>();
}
```

```html
<!-- features/today/ui/weather-card.html -->
<h2 class="title">{{ forecast().summary }}</h2>
<p class="label">{{ forecast().high | temperature }} / {{ forecast().low | temperature }}</p>
<button type="button" (click)="refresh.emit()">Refresh</button>
```

Rules:

- **A presentational component never injects a store, an API service, `Router` or `ActivatedRoute`.**
- It never mutates its inputs. It asks for a change by emitting an output.
- Outputs are named for what happened, not what should happen next: `(wear)`, `(selected)` and
  `(deleted)`, not `(saveToServer)`.
- If a presentational component needs a value from a service "just this once", it's a sign the
  container should pass it in.

---

## 3. Prop drilling: one layer at most

**Data may pass through at most one presentational component on its way down.**

```
✅ Container → Card(input) → CardHeader(input)                     one pass-through
❌ Container → List(input) → ListItem(input) → ItemMeta(input) → Chip(input)
```

When you're about to pass an input through a second layer, pick one of these instead, in this order:

1. **Content projection.** The container composes the pieces itself, so the middle component never
   sees the data. This fixes most drilling and keeps components reusable:

   ```html
   <!-- container template: the outfit goes straight to the leaf that shows it -->
   <app-paper-card>
     <h2 card-title>{{ outfit().name }}</h2>
     <app-photo-print [src]="outfit().photoUrl" [alt]="outfit().description" />
   </app-paper-card>
   ```

   ```html
   <!-- the card only arranges slots; it has no inputs about outfits at all -->
   <ng-content select="[card-title]" />
   <ng-content />
   ```

   Use projection for layout wrappers like this. A leaf component that just displays values (a photo
   print, a sticker) takes them as signal `input()`s, which is clearer and type-checked.

2. **Make the deep component a small container.** If a deeply nested piece needs live, shared state
   (like "is this item in today's outfit?"), let it inject the feature store directly. Put it in the
   feature folder (never `shared/ui`) and name it `*.container.ts`.

3. **Pass a smaller object.** If several inputs are drilled together, the child probably needs one
   view model: `[item]="vm"`, not `[name] [colour] [size] [season]`.

Events follow the same limit: re-emitting an output through more than one layer means the structure
should change.

---

## 4. Signals and state

Signals are the default for all component and store state. RxJS is still used where streams are the
right model (see §4.4).

### 4.1 Inside components

| Need                                                | Use                                                   |
| --------------------------------------------------- | ----------------------------------------------------- |
| Value from the parent                               | `input()` / `input.required()`                        |
| Event to the parent                                 | `output()`                                            |
| Two-way binding (for example a custom form control) | `model()`                                             |
| Local UI state (open/closed, selected tab)          | `signal()`                                            |
| Derived value                                       | `computed()`, never a method called from the template |
| Local state that resets when an input changes       | `linkedSignal()`                                      |
| Side effects (analytics, writing to storage)        | `effect()`, sparingly (see below)                     |

```ts
readonly items = input.required<readonly Garment[]>();
protected readonly $filter = signal<Season | 'all'>('all');
protected readonly $visible = computed(() =>
  this.$filter() === 'all' ? this.items() : this.items().filter((g) => g.season === this.$filter()),
);
```

- **Don't use `effect()` to copy one signal into another.** That's what `computed()` or `linkedSignal()`
  is for. Effects are for syncing with the outside world: storage, logging, imperative APIs.
- **Never call methods in templates** (`{{ getTotal() }}`). Use a `computed()`.
- **Expose signals read-only.** A store keeps its writable state in private signals and exposes
  read-only versions: `.asReadonly()` or a `computed()`.

### 4.2 Feature stores

Each feature has **one store** in `features/<x>/data/<x>.store.ts`. It's the single owner of that
feature's state. Containers read its signals and call its methods. Nothing else writes to it.

```ts
@Injectable() // provided on the feature's route, not 'root' (see below)
export class TodayStore {
  private readonly weather = inject(WeatherApi);
  private readonly location = inject(LocationService);

  // Declared first: class fields initialise top to bottom.
  private readonly forecastResource = resource({
    params: () => this.location.coords(),
    loader: ({ params, abortSignal }) => this.weather.forecast(params, abortSignal),
  });

  readonly $forecast = this.forecastResource.value; // read-only signals out
  readonly $error = this.forecastResource.error;
  readonly $isLoading = this.forecastResource.isLoading;
  readonly $suggestion = computed(() => suggestOutfit(this.$forecast())); // pure function, unit-testable

  reload(): void {
    this.forecastResource.reload();
  }
  markWorn(outfitId: string): void {
    /* … */
  }
}
```

- Provide feature stores on the feature route (`providers: [TodayStore]` in `today.routes.ts`) so they
  are created when the feature loads and shared by everything in it.
- Use `providedIn: 'root'` only for truly app-wide state (the signed-in user, settings).
- Keep business rules (like "below 12°C means a jacket") in **pure functions** next to the store, not
  inside it. They're the most valuable code to unit-test.
- Start with plain signal stores like the one above. Move a feature to NgRx Signal Store only if it
  needs entity collections, shared store features, or devtools. Don't add it "just in case".

### 4.3 Async data

- **Reads:** use `resource()` / `httpResource()`. You get `value`, `isLoading` and `error` as signals,
  and the request is cancelled automatically when its parameters change.
- **Writes** (save, delete): call the API from a store method, then update state or `reload()`.
- Every screen that loads data handles three states: loading, error and empty. Show the error state in
  the app's voice ("We couldn't load the weather. Pull down to try again."), never a raw error.
- **Loading shows skeletons, not spinners** (design system, "Loading"). Render the components that
  will appear without their data (`<app-garment-tile />` with no `garment`), enough to fill the
  screen, inside a region marked `aria-busy="true"` with one `aria-label`. Each one then draws
  shimmering `app-skeleton` blocks in its own frame. Keep `ion-spinner` for a wait with
  no shape, such as a Save button, and `ion-progress-bar` with words for a job whose progress we know.

### 4.4 Where RxJS still fits

Use RxJS for genuine streams: debounced search input, websockets, retry and backoff, or combining
event sources over time. Convert at the edge with `toSignal()` / `toObservable()` so templates still
only read signals. Never `subscribe()` manually in a component. If you truly must, use
`takeUntilDestroyed()`.

---

### 4.5 Naming signals: the `$` prefix

**Every signal's name starts with `$`**, so you can tell at a glance that a value is a signal and has to
be read by calling it: `$count()`, not `count`.

```ts
protected readonly $isOpen = signal(false);
protected readonly $total = computed(() => this.$items().length);
readonly $items = this.$itemsState.asReadonly();
readonly $forecast = this.forecastResource.value;
```

- It applies to `signal()`, `computed()`, `linkedSignal()`, `toSignal()`, `.asReadonly()`, and signals
  taken from a resource (`.value`, `.isLoading`, `.error`).
- **Exceptions: `input()` and `model()`.** They're the component's public API, written in parent
  templates (`[forecast]="…"`), so they keep plain names. `output()`s aren't signals, so they have no `$`
  either.
- Resources themselves aren't signals: `forecastResource`, no `$`.
- A private writable signal and its public read-only version can't share a name. Call the writable one
  `$<name>State`: `private readonly $itemsState = signal<Garment[]>([])`, exposed as `$items`.
- Booleans read as questions: `$isLoading`, `$hasItems`, `$canSave`.
- Don't confuse this with RxJS, where a `$` **suffix** marks an Observable (`search$`). A `$` prefix is
  always a signal; a `$` suffix is always an Observable.

Lint enforces the prefix for `signal`, `computed`, `linkedSignal`, `toSignal` and `.asReadonly()`, and
forbids it on inputs and models. Signals from resources are checked in review.

## 5. Components

- **Standalone, `OnPush`, always.** `OnPush` is the default in Angular 22, so leave `changeDetection` out
  of `@Component` entirely. Never opt out with `ChangeDetectionStrategy.Eager` (formerly `Default`).
  The app is zoneless, and `OnPush` plus signals is what keeps change detection correct and fast.
- **Use `inject()`**, not constructor parameters.
- **No work in constructors**, in components or services. Dependencies come from `inject()` field
  initialisers and state from `signal()`/`computed()` fields, so a constructor has nothing left to do.
  Put start-up work in the Angular or Ionic lifecycle first (`ngOnInit`, `ionViewWillEnter`,
  `ngOnDestroy`), or in a method the caller invokes. App-wide start-up goes in `provideAppInitializer`.
  `effect()` is the last resort, only for syncing a signal with the outside world (§4.1). Constructors
  run whenever Angular decides to create the class, including in tests, so work there is hidden and
  hard to control.
- **Use Ionic icons without `addIcons()`.** Each `ionicons/icons` export is the icon's SVG: expose it
  as a field (`protected readonly icons = { sunny: sunnyOutline }`) and bind `[icon]="icons.sunny"`,
  or pass it as an overlay's `icon` option. Nothing needs registering, and unused icons are
  tree-shaken.
- **Use built-in control flow:** `@if`, `@for` and `@switch`. Every `@for` has a meaningful `track`
  (`track garment.id`, never `track $index` for data that can reorder).
- **Use `@let`** for values used several times in a template, instead of repeating a long expression.
- **Style an inner element, not the host.** Put the component's look on an element in its template
  and switch variants with class bindings (`<span class="sticker" [class.sage]="colour() === 'sage'">`),
  not `:host` rules or host class bindings. When a component truly needs a host binding or listener
  (an ARIA role, a key handler), use `host: {}` in the decorator, never `@HostBinding` / `@HostListener`.
- **Use `class` and `style` bindings**, not `ngClass` / `ngStyle`.
- **Use `@defer`** for heavy, below-the-fold UI (charts, a big image grid).
- **No inline templates or styles.** Every component uses `templateUrl` and `styleUrl`, pointing at
  files beside it with the same base name: `weather-card.ts`, `weather-card.html`, `weather-card.scss`
  (and `weather-card.spec.ts`). This applies even to tiny components, so every component looks the same
  and markup is never hidden in a TypeScript string. Leave out `styleUrl` only if the component has no
  styles at all; don't create empty `.scss` files.
- **One component per file.** Name files by what the thing is: `weather-card.ts` with class
  `WeatherCard`, following the Angular style guide without type suffixes. The exceptions are
  `*.page.ts` for routed Ionic pages, `*.container.ts` for non-routed containers, and `*.store.ts`.
- **Selectors use the `app-` prefix.**
- **Members the template uses are `protected`.** Members only used inside the class are `private`.
  Inputs, outputs and anything a parent calls are public (no modifier).
- **Styling comes from design tokens only.** See §6.

### Reusable component checklist (`shared/ui`)

A component goes in `shared/ui` only if it:

- works in two or more features, or clearly will;
- has no knowledge of the domain (it takes `title`, not `outfit`);
- has only inputs, outputs and content projection, with no injected services;
- uses `input.required()` for what it can't render without, with sensible defaults for the rest;
- is accessible: real `<button>`s, labels, visible focus, and `alt` text required as an input for images;
- if it shows loaded content, draws its own loading state: leave its data input unset and it shows
  `app-skeleton` blocks in the same template and frame, so the two can't drift apart. Controls whose
  options are known up front don't need one;
- has a spec, and ideally a live preview in the design system.

---

### Navigation: Back goes straight to where you came from

- **Tapping inside a screen pushes the next screen onto the current tab.** Only the tab bar switches
  tabs, and tapping the current tab returns to its top. So Back, and swiping back, always return
  straight to the screen something was opened from, even when it's another feature's screen.
- `app.routes.ts` mounts a pushed screen under every screen that opens it (`/today/weight`,
  `/goals/weight`, `/settings/weight-goal`…) with `pushed(path, backText, loadChildren)`, which names
  the origin in route data. Deeper screens name their parent in their own routes file
  (`data: { backText: 'Weight' }`).
- A page reads it with `protected readonly back = backLink();` (`core/layout/back-link.ts`): the parent
  URL and the origin's name, or `undefined` at the top of a tab. Its header shows
  `<ion-back-button [defaultHref]="back?.href" [text]="back?.text" />` in an `ion-toolbar` above the
  page title. Tab screens that can also be pushed show that toolbar only `@if (back)`, and hide the
  Settings icon then.
- Links inside a screen are relative (`routerLink="weight"`) or start with its own tab
  (`/today/calories`), never another tab's URL. After saving, a pushed screen goes back with
  `NavController.navigateBack(back.href)`.

### Moving between screens

- **Pushes and Back** use Ionic's own iOS slide, so swipe-back follows your finger. Don't replace it.
- **Tab switches** fade the new tab in over 150 ms (`TabsPage` adds `.tab-switching` for the moment
  of the switch; the keyframes live in `src/theme/motion.scss`).
- **Settings** opens as a sheet that rises over the tabs and closes with **Done**: the user icon's
  link passes `[routerAnimation]="sheet"` (`sheetTransition` in `shared/ui/motion.ts`) and Ionic
  reuses it for Back and swipe-back. A screen pushed from Settings slides in as usual.
- **Values that change** (progress bars, points) move to the new value instead of jumping.
- **Reduce motion** on the phone turns every screen change into a short fade (`fadeTransition`,
  set as Ionic's `navAnimation` in `app.config.ts`) and cuts CSS transitions and animations to
  1 ms. Nothing may depend on motion to make sense.

### Feedback: sounds and vibration

- Containers call `FeedbackService.give(moment)` (`core/feedback/`) right after the person does
  something. Presentational components never do: they emit, and their container gives feedback.
- Moments come in three sizes plus one for taking things back (`core/feedback/feedback.ts`):
  `tick` (set ticked, plan swapped, switch changed), `earn` (mission done, past day logged),
  `celebrate` (all 3 today, goals, milestones, levels, new bests, treats) and `untick`.
- Sounds are notes made with Web Audio (`core/platform/sound.service.ts`), no audio files, and
  follow the iPhone's silent switch. Vibration is Capacitor Haptics in the iPhone app
  (`core/platform/haptics.service.ts`) and does nothing in Safari.
- Settings › Sounds and vibration turns each off (`settings.feedback`, storage version 5).
- **Unticking**: a done mission on Today that came from something logged (the session, calories,
  the weigh-in) is a button; tapping it takes that day's entry away (`core/quest/untick.ts`) and
  offers Undo, which puts back exactly what went. Points follow, since they're worked out. The rest
  day toggles; lift sets untick with a second tap.

## 6. Styling and theming

Every visual value in the app comes from the design system. If a screen looks wrong, we fix it by
changing a token or a theme rule, so the fix applies everywhere, not by tweaking one component.

### 6.1 Where the tokens live

```
src/theme/
  tokens.json        FitQuest's tokens, taken from the design canvas. Edit here, then npm run tokens:sync.
  tokens.css         GENERATED from tokens.json (npm run tokens:sync): every token as a CSS variable,
                     light values on :root, dark values under prefers-color-scheme: dark
  ionic.scss         Maps tokens onto Ionic's theme variables (--ion-color-primary: var(--quest), …)
  typography.scss    One class per text style (.text-display, .text-title, .text-body, .text-caption,
                     .text-note, .text-label), built from the type tokens
  cards.scss         The card and banner surfaces, and small layout helpers (.spread, .muted)
```

The flow is one way: **design system → `tokens.json` → generated `tokens.css` → Ionic theme and
components.** Changing a colour or a spacing step happens in the design system, then gets synced.

### 6.2 The rule: no raw values in component styles

In any component `.scss` file, these properties **must use a token** (`var(--…)`, a typography class or
a scrapbook mixin), never a literal value:

| What                                                   | Use                                                                         | Never                         |
| ------------------------------------------------------ | --------------------------------------------------------------------------- | ----------------------------- |
| Colours, backgrounds, borders' colour, fills           | `var(--ink)`, `var(--card)`, `var(--edge)`                                  | `#2e2940`, `white`, `rgba(…)` |
| Padding, margin, `gap`, `inset`, offsets               | `var(--space-4)`                                                            | `16px`, `1rem`                |
| Font family, size, weight, line height, letter spacing | a typography class (`.text-title`) or mixin                                 | `font-size: 22px`             |
| A single font weight inside a text style (a bold word) | `var(--font-weight-semibold)`                                               | `font-weight: 600`            |
| Corner radius                                          | `var(--radius-card)`                                                        | `border-radius: 6px`          |
| Border width                                           | `@include scrapbook.paper-edge` or `dashed-edge`, else `var(--border-edge)` | `border: 1px solid …`         |
| Keyboard focus ring                                    | `@include focus.focus-ring` inside `&:focus-visible`                        | `outline: 2px solid …`        |
| Control sizes (the toggle's track and handle)          | `var(--size-toggle-width)`                                                  | `width: 48px`                 |
| Shadows                                                | `var(--shadow-paper)`                                                       | a hand-written `box-shadow`   |
| Rotation of scrapbook elements                         | `var(--tilt-left)`                                                          | `rotate(-2deg)`               |

Allowed literals, because they aren't design decisions: `0`, `auto`, `100%`, `1fr`, `none`, `inherit`,
hairline widths (`1px`, `1.5px`), `z-index` values, and sizes that come from content (an image's
aspect ratio).

**If you need a value the scale doesn't have, don't invent one.** Either use the nearest token, or add
a new token to the design system (with a usage note) and sync it. A one-off `13px` today becomes ten
slightly different gaps next year.

### 6.3 Theme first, component second

Style in this order, and stop at the first level that works:

1. **Ionic theme variables** (`ionic.scss`). Most Ionic components (buttons, cards, toolbars, inputs,
   tabs) are styled once, globally, through `--ion-*` variables mapped to tokens. A new `ion-button`
   should look right with no component CSS at all.
2. **Ionic component CSS variables** for a variant: `ion-button { --border-radius: var(--radius-card); }`.
   Prefer these over targeting Ionic's internals; never use `::ng-deep` or style shadow parts by guessing
   class names. Use `::part()` only where Ionic documents a part.
3. **Shared classes and mixins** (`typography.scss`, `cards.scss`) for repeated treatments.
4. **Component `.scss`**, only for layout specific to that component (grid, flex, ordering), still
   using tokens for every value.

### 6.4 Dark mode comes free

Because every colour is a token with a dark value, components need **no dark-mode CSS of their own**.
A `@media (prefers-color-scheme: dark)` block in a component file is a sign something is hard-coded.
The only dark-mode rules live in the generated `tokens.css` (and `ionic.scss`, if an Ionic variable
needs a dark-specific mapping).

### 6.5 Spacing and layout

- Lay out siblings with flex or grid and `gap: var(--space-…)`, not margins on each child. Margins
  collapse and double up unpredictably; `gap` doesn't.
- Page padding comes from Ionic's `ion-padding` class; `ionic.scss` sets `--ion-padding: var(--space-4)`. Don't
  re-add page padding in components.
- The scale is `space-1` (4px), `space-2` (8), `space-3` (12), `space-4` (16), `space-5` (20),
  `space-6` (24), `space-8` (32), `space-10` (40), `space-12` (48) and `space-16` (64). There are no
  in-between values; `calc()` on a token (like `calc(var(--space-4) * 2)`) is a smell, not a workaround.
- Related things sit closer than unrelated things: `space-1`–`space-3` inside a group, `space-4` for
  card padding and gutters, `space-6` between cards, `space-8` and up between sections.

### 6.5a Status colours

- `success`, `warning` and `danger` (each with a `-soft` background) are for status only: saved,
  needs attention, went wrong. Actions stay `stamp`; weather stays `sky`.
- **Always pair a status colour with an icon and words.** Colour alone never carries meaning.
- In Ionic, use `color="success"`, `color="warning"` or `color="danger"`; `ionic.scss` maps them to the
  tokens in both themes.

### 6.6 Typography

- Every piece of text uses one of the design system's text styles, applied through its class
  (`class="text-caption"`) or the matching mixin in SCSS. No component sets `font-size`,
  `font-weight`, `line-height` or `font-family` itself.
- Use semantic HTML for structure (`h1`–`h3`, `p`, `button`) and the text-style class for appearance;
  the two are independent.

## 7. TypeScript and data models

### 7.1 Three kinds of model

Data changes shape as it moves through the app, and each shape has its own type. **Never let one
kind leak into another layer.**

```
.NET API ──JSON──▶ API contracts ──map──▶ Domain models ──map──▶ View models ──▶ Templates
                   (Request/Response)     (Forecast, Garment)    (WeatherCardVm)
                   core/api/generated     features/<x>/data      features/<x>/data or the container
```

| Kind             | What it is                                                                                                                         | Named                                                                   | Lives in                                                                                        | Used by                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **API contract** | The exact wire format of one endpoint: what we send and what comes back                                                            | `<Action><Thing>Request`, `<Thing>Response` (nested parts `<Thing>Dto`) | `core/api/generated/` (generated from the API's OpenAPI document, never hand-written or edited) | API services and mappers in `features/<x>/data/` **only** |
| **Domain model** | The app's own idea of a thing, in app-friendly types: `Date` not strings, unions not magic strings, `°C` numbers, no server quirks | Plain nouns: `Forecast`, `Garment`, `Outfit`                            | `features/<x>/data/<x>.models.ts`; shared across features in `core/models/`                     | Stores, pure business rules, containers                   |
| **View model**   | Exactly what one component displays, already formatted and decided: labels, flags, display strings                                 | `<Component>Vm`: `WeatherCardVm`, `OutfitTileVm`                        | Beside its mapper in `features/<x>/data/`, or the container that builds it                      | Presentational components' `input()`s                     |

**Mapping is done by pure functions**, one file per feature: `features/<x>/data/<x>.mappers.ts`.

```ts
// API contract → domain model (in the API service, at the HTTP boundary)
export function toForecast(response: ForecastResponse): Forecast {
  return {
    date: new Date(response.date),
    highC: response.temperatureMax,
    lowC: response.temperatureMin,
    rainChance: response.precipitationProbability / 100,
    conditions: toConditions(response.weatherCode), // 'sunny' | 'cloudy' | 'rain' | …
  };
}

// Domain model → API contract (for requests)
export function toCreateGarmentRequest(draft: GarmentDraft): CreateGarmentRequest {
  return { name: draft.name, category: draft.category, warmth: draft.warmth };
}

// Domain model → view model (in a store's or container's computed())
export function toWeatherCardVm(forecast: Forecast): WeatherCardVm {
  return {
    summary: summarise(forecast),
    temperatures: `${forecast.highC}°C / ${forecast.lowC}°C`,
    showUmbrella: forecast.rainChance >= 0.4,
  };
}
```

```ts
// In the container or store
protected readonly $weatherCard = computed(() => {
  const forecast = this.store.$forecast();
  return forecast ? toWeatherCardVm(forecast) : undefined;
});
```

Rules:

- **API contracts never leave the data layer.** Stores expose domain models; components receive domain
  models or view models. Lint stops UI code (`ui/`, pages, containers, `shared/`) importing contracts.
- **A presentational component takes a view model** when it would otherwise format, combine or decide
  things itself. If a domain model is already exactly what it shows, it may take the domain model.
  Formatting logic never lives in a template or a component class.
- **Mappers are pure and fully unit-tested** (see the [testing guide](testing.md)). They're where
  server changes are absorbed, so a renamed API field touches one function.
- **Models are plain `readonly` interfaces**, not classes. No methods; behaviour lives in pure functions.
- **Types and interfaces live in `*.models.ts` files, not inline** in a component, store or service.
  A type only one component uses sits beside it (`weather-glance.models.ts`). A type more than one
  place uses goes up a level: `shared/models/` for shared components and features alike,
  `core/models/` for app-wide domain models, `features/<x>/data/<x>.models.ts` within a feature.
- Request and response types are **separate**, even when they look alike today. They change for
  different reasons.
- **Never hand-write a type that duplicates an API contract.** Regenerate the client instead
  (`npm run api:generate`, once the API exists).

### 7.2 Type safety rules

The compiler runs with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`useUnknownInCatchVariables`, `strictTemplates` and `typeCheckHostBindings`, and Angular's extended
template diagnostics are errors. Don't turn any of them off, per file or per line.

- **No `any`**, ever. Lint fails on it.
- **`unknown` for anything you haven't checked yet**: caught errors, `JSON.parse`, browser storage,
  deep-link parameters, plugin results, data from any API we don't generate a client for. Narrow it
  before use with a type guard or a schema (§7.3).
- **No type assertions (`as`) in app code.** An assertion tells the compiler to stop checking, so it
  hides exactly the bugs types exist to catch. Narrow with `typeof`, `in`, `instanceof`, a type guard
  or a discriminant instead. `as const` is fine. Tests may assert DOM and fixture types. Lint enforces
  both.
- **No non-null assertions (`!`)**. Handle `undefined`; `noUncheckedIndexedAccess` makes array and
  record lookups `T | undefined` on purpose.
- **`satisfies`** to check an object literal against a type without widening it:
  `const routes = [...] satisfies Routes`.
- **Exhaustive `switch`es** over unions: every case handled, no `default` that silently swallows a new
  case. Lint checks it; for an explicit compile-time guard, end with `assertNever(value)`:
  ```ts
  export function assertNever(value: never): never {
    throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
  }
  ```
- **Unions and discriminated unions instead of enums, booleans and optional soup.** Prefer
  `{ status: 'loading' } | { status: 'ready'; forecast: Forecast } | { status: 'error'; error: AppError }`
  over `loading?: boolean; forecast?: Forecast; error?: unknown`.
- **Branded IDs** so different IDs can't be mixed up:
  `type GarmentId = string & { readonly __brand: 'GarmentId' }`, created only in mappers.
- **`readonly` by default**: `readonly` properties and `readonly T[]`; update state immutably.
- **`undefined` for "absent"**, not `null`, except where an API contract says `null` (the mapper
  converts it).
- **`import type`** for type-only imports (lint autofixes it).
- **Explicit return types** on exported functions and public methods.
- **No `Function`, `Object`, `{}` or `object` as types**, and no unconstrained generics that are really
  `any` in disguise.
- **`async`/`await`** over `.then()` chains.
- **No barrel files (`index.ts`) inside features.** They hide dependencies and hurt tree-shaking.

### 7.3 Data from outside the app

TypeScript types vanish at runtime. A value from outside the app is only as trustworthy as its source:

- **Our .NET API:** trusted to match its generated contracts, because both come from the same OpenAPI
  document. The mapper still converts it into a domain model.
- **Everything else** (third-party APIs, browser storage, deep links, files, plugin results that return
  loose data) starts as `unknown` and goes through a **schema or type guard** before it becomes a typed
  value. Parse once, at the boundary, in the service that receives it; never deeper in the app.

```ts
export function isStoredSettings(value: unknown): value is StoredSettings {
  return (
    typeof value === 'object' &&
    value !== null &&
    'units' in value &&
    (value.units === 'metric' || value.units === 'imperial')
  );
}
```

For anything larger than a couple of fields, use a schema library (we'll add Zod when the first such
boundary appears) rather than hand-written guards.

### 7.4 Errors

- `catch (error)` gives `unknown`. **Map it to an `AppError` at the boundary** where it happened (the
  API service or platform wrapper), and let stores and components see only `AppError`:
  ```ts
  export type AppError =
    | { readonly kind: 'offline' }
    | { readonly kind: 'not-found' }
    | { readonly kind: 'validation'; readonly fields: Readonly<Record<string, string>> }
    | { readonly kind: 'unexpected'; readonly cause: unknown };
  ```
- Components choose the message for each `kind` in the app's voice; a raw error message is never shown.
- Never `catch` and ignore. If an error really can be ignored, say why in a comment.

---

## 8. Data and storage (no server yet)

FitQuest has one user and no backend. Everything is one document on the device:

- `core/platform/storage.service.ts` is the only code that touches storage. It uses Capacitor
  Preferences: native storage in the iOS app, local storage in a browser. It's async and returns
  `unknown`. It also picks up data a browser saved in plain local storage before Preferences.
- Start-up waits for the data (`provideAppInitializer` returns `QuestStore.load()`); saves are queued
  in order by the repository and don't block the screen.
- `core/quest/quest.schema.ts` checks what comes back with Zod (§7.3) and carries a `version`. When the
  saved shape changes, bump the version and add a migration; never silently drop data. Data that fails
  the check is copied to a `fitquest-unreadable-<time>` key before the app starts fresh.
- `core/quest/quest.repository.ts` is the seam for a real backend later: the store only calls
  `load()` and `save()`. When an API arrives, the rules in the original Vestiarium guide apply
  (generated client, mappers to domain models, `AppError` at the boundary).
- Points are never stored. They're worked out from the entries every time, so the rules can change
  without migrating data.
- Anything the points depend on that can change must keep its history, or past points would move.
  The weekly plan does this: `settings.pastPlans` keeps earlier plans, and `planOn()` in
  `core/quest/plan.ts` picks the one that applied on a given day.
- Backups (`core/quest/backup.ts`) use the same versioned shape, so an old backup goes through the
  same migrations.

## 9. Ionic and Capacitor

- **Routed pages are Ionic pages.** Each `*.page.ts` has `ion-header` + `ion-content` at its root.
- **Ionic keeps pages alive.** In a tab or stack, `ngOnInit` runs only on the first visit. To refresh
  data each time a page is shown, use `ionViewWillEnter()` and call the store's `reload()`.
- **Every Capacitor plugin is wrapped in a service in `core/platform/`**, for example `LocationService`
  around `@capacitor/geolocation`. Features use the wrapper, never the plugin directly. That makes
  them testable, lets us provide a browser fallback, and keeps plugin upgrades in one place.
- Check `Capacitor.isNativePlatform()` only inside those wrappers, never in feature code.
- **Import Ionic components individually** in each component's `imports` (`IonButton`, `IonCard`…).
  For the smallest bundles, import from per-component entry points (`@ionic/angular/ion-button`).
- **Use Ionic components** for controls (buttons, inputs, toggles, lists, modals, toasts) and theme them
  with the design tokens. Build a custom control only when Ionic has none.
- Use `ToastController` / `ModalController` from a container or a `core/` service, never from a
  presentational component.

---

## 10. Routing

- Every feature is **lazy-loaded**: `loadChildren: () => import('./features/today/today.routes')`.
- Use **functional guards and resolvers** (`CanActivateFn`, `ResolveFn`).
- Turn on `withComponentInputBinding()` so route params arrive as signal inputs
  (`readonly outfitId = input.required<string>()`) instead of reading `ActivatedRoute`.
- Route paths are lowercase and kebab-case: `/wardrobe/:garmentId/edit`.

---

## 11. Forms

- Use **typed reactive forms** (`FormGroup<{…}>`, `nonNullable: true`) for anything beyond a single
  field. Avoid template-driven forms.
- Angular's signal-based forms are worth adopting once they're stable in our Angular version. Until
  then, bridge reactive forms to signals with `toSignal(form.valueChanges)` where a template needs it.
- Validation messages are written in the app's voice and say how to fix the problem.

---

## 12. Tooling and enforcement

Rules that aren't enforced drift. These checks run in CI and in a pre-commit hook:

- **ESLint** with `angular-eslint` and `typescript-eslint` (strict type-checked), including:
  - `@angular-eslint/prefer-on-push-component-change-detection` (no opt-outs, no redundant explicit `OnPush`)
  - `$` prefix on signal names, and none on inputs or models (`no-restricted-syntax` selectors)
  - `@angular-eslint/prefer-signals`
  - `@angular-eslint/component-max-inline-declarations` set to `{ template: 0, styles: 0, animations: 0 }`
    (no inline templates or styles)
  - `@typescript-eslint/no-explicit-any`, `no-non-null-assertion`, `explicit-function-return-type`
  - `consistent-type-assertions` (no `as`), `no-unsafe-type-assertion`, `consistent-type-imports`,
    `switch-exhaustiveness-check`
  - `no-restricted-imports`: UI code can't import API contracts (§7.1)
  - **import boundaries** (`eslint-plugin-boundaries` or `import/no-restricted-paths`) enforcing §1:
    no feature → feature imports, nothing from `features/` or `core/` in `shared/`
- **Stylelint** with `stylelint-declaration-strict-value`, configured so colour, spacing, font and radius properties must use `var(--…)` or an allowed literal
  from §6.2, and with `selector-pseudo-element-disallowed-list` banning `::ng-deep`.
- **Prettier** for formatting (already installed). Don't argue about formatting in reviews.
- **`npm run lint`, `npm test` and `npm run build`** must pass before merging.

---

## 13. Testing

The full rules, with examples for every layer, are in the [testing guide](testing.md). In short:

- **Vitest** is the test runner (Angular's default).
- **Pure functions** (outfit rules, formatting): plenty of plain unit tests, no Angular needed. Most
  logic should live here.
- **Every injected dependency is mocked** with the typed `.mock.ts` factory beside the real service.
- **Stores:** test with mocked API and platform services. Assert on signals.
- **Presentational components:** set inputs, assert on rendered output, check outputs fire.
- **Containers:** a few tests with a stubbed store, checking they wire inputs and outputs correctly.
- **Don't test Ionic or Angular themselves.**
- Query the DOM the way a user would (by role and text), not by CSS class.
- Add end-to-end tests (Playwright, against `ng serve`) for the main flows once they exist.

---

## 14. Performance and accessibility

- Lazy-load features, `@defer` heavy blocks, and import only the Ionic components a page uses.
- Use `NgOptimizedImage` (`ngSrc`) for outfit photos, with explicit sizes.
- Track bundle size with the budgets in `angular.json`, and keep the initial bundle under the warning
  budget.
- Every interactive element is reachable and usable by keyboard and screen reader. Use Ionic components
  or native elements, label icon-only buttons with `aria-label`, and never convey meaning by colour
  alone.
- Respect reduced motion: no tilt or drop animations when `prefers-reduced-motion: reduce`.

---

## Quick checklist for a pull request

- [ ] New component is clearly smart **or** presentational, and in the right folder.
- [ ] No data passes through more than one presentational component.
- [ ] No `changeDetection` opt-outs, `inject()`, signal `input()`/`output()`, built-in control flow with `track`.
- [ ] Signal names start with `$` (not inputs or models).
- [ ] No inline `template` or `styles`: `templateUrl` and `styleUrl` files beside the component.
- [ ] No `any`, no `as` (except `as const`), no `!`, no methods called from templates, no manual
      `subscribe()`.
- [ ] API contracts stay in `data/`; stores expose domain models; presentational components get
      domain models or view models built by pure, tested mappers.
- [ ] No feature → feature imports, nothing app-specific in `shared/`.
- [ ] Capacitor plugins only used through `core/platform/` wrappers.
- [ ] Every colour, spacing, gap, padding, font size, radius and shadow uses a token or text-style class.
- [ ] No dark-mode CSS in components; no `::ng-deep`.
- [ ] Loading, error and empty states handled.
- [ ] Tests for new logic; lint, tests and build pass.
