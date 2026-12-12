import { TestBed } from '@angular/core/testing';
import { ProgressBar } from './progress-bar';

describe('ProgressBar', () => {
  async function setup(percent: number, tone: 'quest' | 'over' = 'quest') {
    const fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('percent', percent);
    fixture.componentRef.setInput('label', 'Level 7');
    fixture.componentRef.setInput('tone', tone);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return {
      bar: element.querySelector<HTMLElement>('[role="progressbar"]'),
      fill: element.querySelector<HTMLElement>('.fill'),
    };
  }

  it('tells screen readers what it measures and how far along it is', async () => {
    const { bar } = await setup(82);

    expect(bar?.getAttribute('aria-label')).toBe('Level 7');
    expect(bar?.getAttribute('aria-valuenow')).toBe('82');
  });

  it('never fills past the end', async () => {
    const { fill } = await setup(140);

    expect(fill?.style.width).toBe('100%');
  });

  it('uses the orange fill for goals still out of reach', async () => {
    const { fill } = await setup(40, 'over');

    expect(fill?.classList).toContain('over');
  });
});
