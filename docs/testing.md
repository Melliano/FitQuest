# FitQuest testing guide

How we write unit tests for the Angular app. It builds on the [architecture guide](architecture.md):
the split into pure functions, stores, presentational components and containers exists largely so
that each piece can be tested on its own.

The rules are **strict**, like the rest of our conventions. A PR that breaks them gets changed, not
merged.

---

## 1. The core rule: isolate the unit, mock every dependency

A unit test checks **one unit** (a function, a store, a component) and nothing else. **Every
dependency the unit gets from outside is replaced with a mock** that the test controls:

| Dependency                                              | Replace it with                                                                         |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Injected services and stores (anything from `inject()`) | A typed mock object provided with `{ provide: X, useValue: mock }` (§4)                 |
| HTTP                                                    | `provideHttpClientTesting()` + `HttpTestingController`. No request ever leaves the test |
| The generated API client                                | A typed mock of the client (§4)                                                         |
| Capacitor plugins                                       | A mock of our `core/platform/` wrapper. Never the plugin itself                         |
| Child components (in container tests)                   | Stub components with the same selector, inputs and outputs (§7)                         |
| `Router`, `ActivatedRoute`                              | Route params arrive as inputs (`setInput`), so usually nothing; otherwise a mock        |
| Ionic `ToastController`, `ModalController`              | A typed mock                                                                            |
| Time (`Date`, `setTimeout`, debounce)                   | Vitest fake timers + `vi.setSystemTime()` (§9)                                          |
| `Math.random`, UUIDs, browser storage                   | A mocked wrapper service, or `vi.spyOn`                                                 |

**Not mocked**, because they're deterministic and part of how the unit works:

- Pure functions and pipes the unit calls (they have their own tests).
- Angular and Ionic themselves: signals, `computed()`, `resource()`, change detection, Ionic
  components rendering in the template.
- Types, models and constants.

If a test needs something real from the outside world (the network, a device, the clock), it isn't a
unit test, and it belongs in the end-to-end suite instead (§12).

---

## 2. Tools

- **Vitest** runs the tests (`npm test -- --watch=false`), through Angular's `@angular/build:unit-test`
  builder, in a **jsdom** browser environment. `describe`, `it`, `expect` and `vi` are globals.
- **Angular `TestBed`** creates components and provides dependencies.
- Run one file while working: `npx ng test --include src/app/features/today/today.store.spec.ts`.
- Coverage: `npx ng test --watch=false --coverage` (uses `@vitest/coverage-v8`).

---

## 3. File layout and naming

- A test lives **beside the file it tests**, with `.spec.ts`: `weather-card.ts` →
  `weather-card.spec.ts`.
- **Mock factories live beside the real service**, with `.mock.ts`, so every test uses the same
  mock and a change to the service breaks the mock at compile time:
  `core/platform/location.service.ts` → `core/platform/location.service.mock.ts`.
- **Test data builders** live in `src/testing/builders/`, one file per model: `aForecast()`,
  `aGarment()` (§5).
- Shared test helpers live in `src/testing/`. Nothing in `src/testing/` is imported by app code.

Structure each file as **one `describe` per unit**, nested `describe`s per behaviour or method, and `it`
blocks that read as sentences:

```ts
describe('suggestOutfit', () => {
  describe('when it will rain', () => {
    it('suggests a waterproof jacket', () => { … });
    it('avoids suede shoes', () => { … });
  });
});
```

Inside each `it`, follow **arrange, act, assert**, separated by a blank line. One behaviour per `it`.
Several `expect`s are fine when they check that one behaviour.

---

## 4. Mocks

### Typed mock objects

Build mocks as plain objects with `vi.fn()`, and check them against the real class with
`satisfies Partial<…>`. TypeScript then catches a mock whose method names or signatures have drifted
from the real service.

```ts
// core/platform/location.service.mock.ts
import { signal } from '@angular/core';
import type { Provider } from '@angular/core';
import { LocationService, type Coords } from './location.service';

export function createLocationServiceMock() {
  return {
    $coords: signal<Coords | undefined>({ latitude: 53.48, longitude: -2.24 }),
    requestPermission: vi.fn<LocationService['requestPermission']>().mockResolvedValue('granted'),
  } satisfies Partial<LocationService>;
}

export type LocationServiceMock = ReturnType<typeof createLocationServiceMock>;

export function provideLocationServiceMock(mock = createLocationServiceMock()): Provider {
  return { provide: LocationService, useValue: mock };
}
```

- **Signals in mocks are writable `signal()`s**, so a test can change them (`mock.$coords.set(…)`)
  and watch the unit react. Name them exactly as in the real service, `$` included.
- **Every mocked method uses `vi.fn<RealClass['method']>()`** so arguments and return values are
  type-checked.
- Give mocks **sensible defaults** (a resolved promise, a realistic value), so each test only sets
  up what it cares about.
- **Never `as any`** to make a mock fit. If the types don't match, the mock is wrong.
- Don't use `vi.mock('module')` to replace whole modules: dependency injection makes it unnecessary,
  and module mocks hide what a test depends on. The one exception is a third-party module with no
  injectable wrapper, and the fix for that is to add a wrapper in `core/`.

### Asserting on mocks

- Assert on **what was asked for**: `toHaveBeenCalledWith(expectedArgs)`, `toHaveBeenCalledOnce()`.
- Don't assert on calls that don't matter to the behaviour under test; that couples the test to
  implementation details.
- Reset is automatic: each test gets a fresh `TestBed` and fresh mocks from the factory. Never share
  a mock instance between tests through a module-level variable.

---

## 5. Test data builders

Tests describe data with builders that return a complete, valid object and take overrides:

```ts
// src/testing/builders/forecast.ts
export function aForecast(overrides: Partial<Forecast> = {}): Forecast {
  return {
    summary: 'Light rain after 4pm',
    high: 12,
    low: 7,
    rainChance: 0.6,
    hourly: [],
    ...overrides,
  };
}
```

```ts
const cold = aForecast({ high: 8 });
```

- The test shows only the fields that matter to it (`high: 8`), so the reason it passes or fails is
  obvious.
- Builder defaults are realistic and in the app's voice. Never `'test'`, `'foo'` or `0` when a real
  value exists.
- When a model gains a required field, only the builder changes.

---

## 6. Testing by layer

### Pure functions

Most logic lives here, so most tests live here. No `TestBed`, no Angular. Use `it.each` for rules
with many cases:

```ts
describe('needsJacket', () => {
  it.each([
    { high: 8, rainChance: 0, expected: true },
    { high: 18, rainChance: 0.7, expected: true },
    { high: 18, rainChance: 0.1, expected: false },
  ])(
    'is $expected at $high°C with $rainChance chance of rain',
    ({ high, rainChance, expected }) => {
      expect(needsJacket(aForecast({ high, rainChance }))).toBe(expected);
    },
  );
});
```

Cover the edges deliberately: boundaries (exactly 12°C), empty lists, missing optional data.

### Stores

Provide the store with **mocks of everything it injects**, act through its public methods, and assert
on its public signals. Let `resource()` load by waiting for the app to become stable:

```ts
describe('TodayStore', () => {
  let weather: WeatherApiMock;

  beforeEach(() => {
    weather = createWeatherApiMock();
    TestBed.configureTestingModule({
      providers: [TodayStore, provideWeatherApiMock(weather), provideLocationServiceMock()],
    });
  });

  it('loads the forecast for the current location', async () => {
    weather.forecast.mockResolvedValue(aForecast({ high: 8 }));

    const store = TestBed.inject(TodayStore);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(weather.forecast).toHaveBeenCalledWith(
      { latitude: 53.48, longitude: -2.24 },
      expect.any(AbortSignal),
    );
    expect(store.$forecast()?.high).toBe(8);
  });

  it('exposes the error when loading fails', async () => {
    weather.forecast.mockRejectedValue(new Error('offline'));

    const store = TestBed.inject(TodayStore);
    await TestBed.inject(ApplicationRef).whenStable();

    expect(store.$error()).toBeInstanceOf(Error);
    expect(store.$forecast()).toBeUndefined();
  });
});
```

Every store needs tests for **success, failure and empty** results, and for what happens when its
inputs change (a new location triggers a new request).

### Presentational components

They have no injected dependencies, so they need **no providers**. Set inputs with `setInput`, listen
to outputs by subscribing, and assert on what's rendered:

```ts
describe('WeatherCard', () => {
  function setup(forecast = aForecast()) {
    const fixture = TestBed.createComponent(WeatherCard);
    fixture.componentRef.setInput('forecast', forecast);
    const refresh = vi.fn();
    fixture.componentInstance.refresh.subscribe(refresh);
    return { fixture, element: fixture.nativeElement as HTMLElement, refresh };
  }

  it('shows the high and low temperature', async () => {
    const { fixture, element } = setup(aForecast({ high: 12, low: 7 }));

    await fixture.whenStable();

    expect(element.textContent).toContain('12°C / 7°C');
  });

  it('asks for a refresh when Refresh is tapped', async () => {
    const { fixture, element, refresh } = setup();
    await fixture.whenStable();

    getButton(element, 'Refresh').click();

    expect(refresh).toHaveBeenCalledOnce();
  });
});
```

- Always set inputs through `fixture.componentRef.setInput()`, never by assigning to the component.
- **Always `await fixture.whenStable()`** after creating the component or changing inputs, before
  asserting. The app is zoneless; there's no automatic change detection in tests.
- A `setup()` function per spec file keeps each `it` short and makes the defaults explicit.

### Containers and pages

Test that the container **wires the store to its children**: the right data goes in, and child
events call the right store methods. Provide a **mock store** and replace child components with
**stubs** (§7), so the test doesn't depend on how the children render.

```ts
describe('TodayPage', () => {
  let store: TodayStoreMock;

  beforeEach(() => {
    store = createTodayStoreMock();
    TestBed.configureTestingModule({ providers: [provideTodayStoreMock(store)] });
    TestBed.overrideComponent(TodayPage, {
      remove: { imports: [WeatherCard] },
      add: { imports: [WeatherCardStub] },
    });
  });

  it('passes the forecast to the weather card', async () => {
    store.$forecast.set(aForecast({ summary: 'Sunny' }));
    const fixture = TestBed.createComponent(TodayPage);

    await fixture.whenStable();

    expect(findStub(fixture, WeatherCardStub).forecast().summary).toBe('Sunny');
  });

  it('reloads when the weather card asks for a refresh', async () => {
    const fixture = TestBed.createComponent(TodayPage);
    await fixture.whenStable();

    findStub(fixture, WeatherCardStub).refresh.emit();

    expect(store.reload).toHaveBeenCalledOnce();
  });

  it('shows the error message when the forecast fails', async () => {
    store.$error.set(new Error('offline'));
    const fixture = TestBed.createComponent(TodayPage);

    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      "We couldn't load the weather",
    );
  });
});
```

Ionic page lifecycle hooks (`ionViewWillEnter`) don't fire in unit tests: call them directly
(`fixture.componentInstance.ionViewWillEnter()`) and assert the effect.

### API services and interceptors

Use Angular's HTTP testing backend; no real requests:

```ts
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [WeatherApi, provideHttpClient(), provideHttpClientTesting()],
  });
});

it('requests the forecast for the given coordinates', async () => {
  const api = TestBed.inject(WeatherApi);
  const http = TestBed.inject(HttpTestingController);

  const result = api.forecast({ latitude: 53.48, longitude: -2.24 });
  http.expectOne('/api/forecast?lat=53.48&lon=-2.24').flush(aForecastDto());

  expect((await result).high).toBe(12);
});

afterEach(() => TestBed.inject(HttpTestingController).verify()); // no unexpected requests
```

Test the DTO → model mapping and error mapping here; nothing else in the app sees the wire format.

### `core/platform/` wrappers

These are the one place that touches Capacitor. Test them with the plugin replaced by `vi.spyOn` on
the plugin object, covering both the native path and the browser fallback (mock
`Capacitor.isNativePlatform()`). Everything else in the app uses the wrapper's `.mock.ts`.

---

## 7. Stub components

A stub has the **same selector, inputs and outputs** as the real component and renders nothing.
Put stubs used by more than one spec beside the real component as `<name>.stub.ts`:

```ts
// features/today/ui/weather-card.stub.ts
@Component({ selector: 'app-weather-card', template: '' })
export class WeatherCardStub {
  readonly forecast = input.required<Forecast>();
  readonly refresh = output();
}
```

Find a stub in a test with a small helper from `src/testing/`:

```ts
export function findStub<T>(fixture: ComponentFixture<unknown>, stub: Type<T>): T {
  const found = fixture.debugElement.query(By.directive(stub));
  if (!found) throw new Error(`${stub.name} is not rendered`);
  return found.componentInstance as T;
}
```

Stubs and spec files may use an empty inline `template: ''`; the lint rule against inline templates
is relaxed for `*.spec.ts` and `*.stub.ts` only.

---

## 8. Querying the DOM

- Find elements **the way a user would**: by role and visible text, or by label. Not by CSS class or
  component internals, which change for design reasons.
- Use small helpers from `src/testing/dom.ts` (`getButton(element, 'Refresh')`,
  `getByText(element, 'Sunny')`) that throw a clear error when nothing matches, rather than `?.` that
  silently skips the assertion.
- Never read `protected` or `private` members of a component in a test. If something can't be
  checked through the DOM, inputs or outputs, the component's design needs another look.
- No snapshot tests of templates. They break on every harmless markup change and don't say what's
  wrong.

---

## 9. Async code and time

- Prefer `async`/`await` with `await fixture.whenStable()` or
  `await TestBed.inject(ApplicationRef).whenStable()`.
- For `effect()`s, call `TestBed.tick()` to flush them before asserting.
- For timers, debounces and anything that depends on the date, use fake timers:
  ```ts
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-25T07:30:00Z'));
  });
  afterEach(() => vi.useRealTimers());
  ```
  Then `await vi.advanceTimersByTimeAsync(300)` to move time on.
- **Never `await new Promise(r => setTimeout(r, …))`** or similar real waits. They make tests slow
  and flaky.

---

## 10. What to test, and how much

Every change in a PR comes with tests at the right layer:

| Layer                     | Expectation                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| Pure functions            | Every branch and boundary. Aim for ~100%                                                         |
| Mappers (`*.mappers.ts`)  | Every field, including `null`/missing values, unit and date conversions, and unknown enum values |
| Stores                    | Success, failure, empty, and reactions to changing inputs                                        |
| API services              | Request shape, mapping, error mapping                                                            |
| Presentational components | Each input's effect on what's rendered; each output firing                                       |
| Containers / pages        | Wiring: data in, events out, loading/error/empty states                                          |
| Platform wrappers         | Native and browser paths                                                                         |

- **A bug fix starts with a failing test** that reproduces the bug.
- Coverage is a signal, not a target. A guide line is 80%+ overall, with pure functions and stores
  near 100%. Never write a test only to raise the number.
- Don't test Angular, Ionic or third-party libraries, or private implementation details.

---

## 11. Rules that keep the suite healthy

- **Tests are independent.** Each one passes alone and in any order. No shared mutable state between
  tests; set up in `beforeEach` or a `setup()` function.
- **Tests are deterministic.** No real network, timers, dates, randomness or device APIs (§1). A
  flaky test is a bug: fix it the day it's found, never retry it until it passes.
- **Tests are fast.** The whole unit suite should run in seconds. A slow test usually means
  something real wasn't mocked.
- **Test code follows the same standards as app code**: typed, no `any`, readable names. The only
  lint relaxations in test files are non-null assertions (`!`), inferred return types (so mock
  factories can use `ReturnType<typeof …>`) and empty stub templates.
- **Never skip, delete or weaken a failing test to get a green build** (`it.skip`, `it.only`,
  loosened assertions). Fix the code or the test, and say in the PR which one was wrong. CI fails on
  a committed `.only`.
- **Read the failure message.** A good test fails with a message that explains the problem:
  prefer `toHaveBeenCalledWith(args)` over `toHaveBeenCalled()`, and `toEqual(expected)` over
  `toBeTruthy()`.

---

## 12. Beyond unit tests

**End-to-end tests** (Playwright, against `ng serve` with the API mocked at the network level) cover
the main user journeys once they exist: opening today's outfit, adding a garment, planning the week.
They're the only tests that run the real app wiring, so keep them few and focused. These come in a
later PR, together with the first real feature.

---

## Checklist for a PR

- [ ] New or changed code has tests at the right layer (§10).
- [ ] Every injected dependency is mocked with its `.mock.ts` factory; no real HTTP, timers, dates or
      Capacitor calls.
- [ ] Mocks are typed (`satisfies Partial<…>`, `vi.fn<…>()`); no `as any`.
- [ ] Test data comes from builders; tests only set the fields they care about.
- [ ] Components: inputs via `setInput`, `await fixture.whenStable()` before asserting, DOM queried
      by role and text.
- [ ] Containers use stub children and a mock store.
- [ ] No `.only`, `.skip`, real waits or snapshot tests.
- [ ] `npm test -- --watch=false` passes.
