import { TestBed } from '@angular/core/testing';
import { Confetti } from './confetti';

describe('Confetti', () => {
  it('stays out of the way of taps and screen readers', async () => {
    const fixture = TestBed.createComponent(Confetti);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('canvas')).not.toBeNull();
  });

  it('fires on a new burst, not on the first one', async () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const fixture = TestBed.createComponent(Confetti);
    fixture.componentRef.setInput('burst', 3);
    await fixture.whenStable();
    expect(getContext).not.toHaveBeenCalled();

    fixture.componentRef.setInput('burst', 4);
    await fixture.whenStable();
    expect(getContext).toHaveBeenCalledOnce();

    vi.restoreAllMocks();
  });
});
