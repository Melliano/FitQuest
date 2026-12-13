// DOM queries for component tests: find elements the way a user would (docs/testing.md §8).
// Each helper throws a clear error when nothing matches, so a test can't pass by skipping an assertion.

/** The button whose visible text (trimmed) is exactly `name`. Matches <button> and <ion-button>. */
export function getButton(root: HTMLElement, name: string): HTMLElement {
  const buttons = [...root.querySelectorAll<HTMLElement>('button, ion-button, [role="button"]')];
  const match = buttons.find((button) => button.textContent.trim() === name);
  if (!match) {
    const found = buttons.map((button) => `"${button.textContent.trim()}"`).join(', ') || 'none';
    throw new Error(`No button named "${name}". Buttons found: ${found}.`);
  }
  return match;
}

/** The innermost element whose text contains `text`. */
export function getByText(root: HTMLElement, text: string): HTMLElement {
  const matches = [...root.querySelectorAll<HTMLElement>('*')].filter((element) =>
    element.textContent.includes(text),
  );
  const innermost = matches.find(
    (element) => !matches.some((other) => other !== element && element.contains(other)),
  );
  if (!innermost) {
    throw new Error(`No element contains the text "${text}".`);
  }
  return innermost;
}

/** Types into the Ionic inputs under `root`, in order: the first value into the first input. */
export function typeInto(root: HTMLElement, ...values: readonly string[]): void {
  const inputs = [...root.querySelectorAll<HTMLIonInputElement>('ion-input')];
  values.forEach((value, i) => {
    const input = inputs[i];
    if (!input) {
      throw new Error(`No input ${i + 1}. Inputs found: ${inputs.length}.`);
    }
    input.value = value;
    input.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
  });
}
