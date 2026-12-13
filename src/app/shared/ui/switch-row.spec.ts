import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { SwitchRow } from './switch-row';

describe('SwitchRow', () => {
  async function setup(checked: boolean) {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(SwitchRow);
    fixture.componentRef.setInput('label', 'Sounds');
    fixture.componentRef.setInput('note', 'A short chime when you earn points');
    fixture.componentRef.setInput('checked', checked);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const toggle = element.querySelector('ion-toggle');
    return { fixture, element, toggle };
  }

  it('shows the label, the note and whether it is on', async () => {
    const { element, toggle } = await setup(true);

    expect(element.textContent).toContain('Sounds');
    expect(element.textContent).toContain('A short chime when you earn points');
    expect((toggle as HTMLElement & { checked?: boolean }).checked).toBe(true);
  });

  it('says when it is switched', async () => {
    const { fixture, toggle } = await setup(true);
    const changes: boolean[] = [];
    fixture.componentInstance.checkedChange.subscribe((on) => changes.push(on));

    toggle?.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: false } }));

    expect(changes).toEqual([false]);
  });
});
