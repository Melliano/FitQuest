import { TestBed } from '@angular/core/testing';
import { PointsCounter } from './points-counter';

describe('PointsCounter', () => {
  async function setup(value: number) {
    const fixture = TestBed.createComponent(PointsCounter);
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('shows the first value straight away, with no change floating off it', async () => {
    const { element } = await setup(1022);

    expect(element.querySelector('.total')?.textContent).toContain('1,022');
    expect(element.querySelector('.delta')).toBeNull();
  });

  it('floats the change off the top when the value goes up', async () => {
    const { fixture, element } = await setup(880);

    fixture.componentRef.setInput('value', 932);
    await fixture.whenStable();

    expect(element.querySelector('.delta')?.textContent).toBe('+52');
    expect(element.querySelector('.total')?.classList.contains('bump')).toBe(true);
  });

  it('drops a loss below it', async () => {
    const { fixture, element } = await setup(932);

    fixture.componentRef.setInput('value', 880);
    await fixture.whenStable();

    expect(element.querySelector('.delta.down')?.textContent).toBe('−52');
  });
});
