import { TestBed } from '@angular/core/testing';
import { getButton } from '../../../testing/dom';
import { ChipGroup } from './chip-group';

describe('ChipGroup', () => {
  async function setup(value = 'a') {
    const fixture = TestBed.createComponent(ChipGroup);
    fixture.componentRef.setInput('ariaLabel', 'Presets');
    fixture.componentRef.setInput('options', [
      { id: 'a', label: 'Alpha' },
      { id: 'b', label: 'Beta' },
    ]);
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('marks the chosen chip', async () => {
    const { root } = await setup();

    expect(getButton(root, 'Alpha').getAttribute('aria-pressed')).toBe('true');
    expect(getButton(root, 'Beta').getAttribute('aria-pressed')).toBe('false');
  });

  it('emits the chip pressed', async () => {
    const { fixture, root } = await setup('');
    const chosen = vi.fn<(id: string) => void>();
    fixture.componentInstance.valueChange.subscribe(chosen);

    getButton(root, 'Beta').click();

    expect(chosen).toHaveBeenCalledExactlyOnceWith('b');
  });
});
