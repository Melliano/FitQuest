import { TestBed } from '@angular/core/testing';
import { StepProgress } from './step-progress';

describe('StepProgress', () => {
  async function setup(step: number, total: number) {
    const fixture = TestBed.createComponent(StepProgress);
    fixture.componentRef.setInput('step', step);
    fixture.componentRef.setInput('total', total);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('says which step this is and fills the segments up to it', async () => {
    const root = await setup(2, 7);
    const bar = root.querySelector('[role="progressbar"]');

    expect(bar?.getAttribute('aria-label')).toBe('Step 2 of 7');
    expect(bar?.getAttribute('aria-valuenow')).toBe('2');
    expect(root.querySelectorAll('.segment')).toHaveLength(7);
    expect(root.querySelectorAll('.segment.done')).toHaveLength(2);
  });
});
