import { TestBed } from '@angular/core/testing';
import { Tick } from './tick';

describe('Tick', () => {
  async function setup(done: boolean, celebrate = false): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Tick);
    fixture.componentRef.setInput('done', done);
    fixture.componentRef.setInput('celebrate', celebrate);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('says whether it is done', async () => {
    expect((await setup(true)).getAttribute('aria-label')).toBe('Done');
    expect((await setup(false)).getAttribute('aria-label')).toBe('Not done');
  });

  it('pops only when it was just ticked', async () => {
    expect((await setup(true, true)).classList.contains('celebrate')).toBe(true);
    expect((await setup(true, false)).classList.contains('celebrate')).toBe(false);
    expect((await setup(false, true)).classList.contains('celebrate')).toBe(false);
  });
});
