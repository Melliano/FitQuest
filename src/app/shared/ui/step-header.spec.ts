import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { getButton, getByText } from '../../../testing/dom';
import { StepHeader } from './step-header';

describe('StepHeader', () => {
  async function setup(extra: Record<string, string> = {}) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular(), provideRouter([])] });
    const fixture = TestBed.createComponent(StepHeader);
    const inputs: Record<string, unknown> = {
      step: 2,
      total: 3,
      title: 'How fast?',
      intro: 'Aim for a pace or a date.',
      ...extra,
    };
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }

  it('shows the title, the intro and the progress', async () => {
    const { root } = await setup();

    expect(getByText(root, 'How fast?').tagName).toBe('H1');
    expect(getByText(root, 'Aim for a pace or a date.')).toBeTruthy();
    expect(getByText(root, 'Step 2 of 3')).toBeTruthy();
  });

  it('has no Back or Skip unless asked for', async () => {
    const { root } = await setup();

    expect(root.querySelector('ion-back-button')).toBeNull();
    expect(root.querySelector('ion-button')).toBeNull();
  });

  it('goes back to the step before and can skip', async () => {
    const { fixture, root } = await setup({ backHref: '/welcome', skipLabel: 'Skip' });
    const skip = vi.fn();
    fixture.componentInstance.skip.subscribe(skip);

    getButton(root, 'Skip').click();

    expect(root.querySelector('ion-back-button')).not.toBeNull();
    expect(skip).toHaveBeenCalledOnce();
  });
});
