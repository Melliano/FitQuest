import { TestBed } from '@angular/core/testing';
import { PillButton } from './pill-button';

describe('PillButton', () => {
  it('emits when pressed', async () => {
    const fixture = TestBed.createComponent(PillButton);
    fixture.componentRef.setInput('label', '3 days not logged');
    fixture.componentRef.setInput('tone', 'food');
    await fixture.whenStable();
    let pressed = 0;
    fixture.componentInstance.pressed.subscribe(() => (pressed += 1));
    const button = (fixture.nativeElement as HTMLElement).querySelector('button');

    button?.click();

    expect(button?.textContent.trim()).toBe('3 days not logged');
    expect(button?.classList).toContain('food');
    expect(pressed).toBe(1);
  });

  it('can be solid, for the main way out of a banner', async () => {
    const fixture = TestBed.createComponent(PillButton);
    fixture.componentRef.setInput('label', 'Today');
    fixture.componentRef.setInput('filled', true);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button');

    expect(button?.classList).toContain('filled');
    expect(button?.classList).not.toContain('food');
  });
});
