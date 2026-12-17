import { TestBed } from '@angular/core/testing';
import { Tick } from './tick';

describe('Tick', () => {
  async function setup(done: boolean, celebrate = false, inProgress = false): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Tick);
    fixture.componentRef.setInput('done', done);
    fixture.componentRef.setInput('celebrate', celebrate);
    fixture.componentRef.setInput('inProgress', inProgress);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('crosses out something that can no longer be done', async () => {
    const fixture = TestBed.createComponent(Tick);
    fixture.componentRef.setInput('missed', true);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.getAttribute('aria-label')).toBe('Missed');
    expect(root.querySelector('svg.cross')).toBeTruthy();
  });

  it('says whether it is done', async () => {
    expect((await setup(true)).getAttribute('aria-label')).toBe('Done');
    expect((await setup(false)).getAttribute('aria-label')).toBe('Not done');
  });

  it('shows something started as in progress until it is done', async () => {
    const started = await setup(false, false, true);
    const finished = await setup(true, false, true);

    expect(started.getAttribute('aria-label')).toBe('In progress');
    expect(started.classList.contains('in-progress')).toBe(true);
    expect(finished.getAttribute('aria-label')).toBe('Done');
    expect(finished.classList.contains('in-progress')).toBe(false);
  });

  it('pops only when it was just ticked', async () => {
    expect((await setup(true, true)).classList.contains('celebrate')).toBe(true);
    expect((await setup(true, false)).classList.contains('celebrate')).toBe(false);
    expect((await setup(false, true)).classList.contains('celebrate')).toBe(false);
  });
});
