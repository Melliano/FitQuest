import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { getButton, typeInto } from '../../../testing/dom';
import { AddItem } from './add-item';
import type { AddedItem } from './add-item.models';

describe('AddItem', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(AddItem);
    fixture.componentRef.setInput('label', 'Add your own');
    fixture.componentRef.setInput('nameLabel', 'Exercise name');
    fixture.componentRef.setInput('choiceLabel', 'Equipment');
    fixture.componentRef.setInput('choices', [
      { id: 'barbell', label: 'Barbell' },
      { id: 'cable', label: 'Cable' },
    ]);
    await fixture.whenStable();
    const added = vi.fn<(item: AddedItem) => void>();
    fixture.componentInstance.added.subscribe(added);
    return { fixture, root: fixture.nativeElement as HTMLElement, added };
  }

  it('opens, takes a name and a choice, and closes again', async () => {
    const { fixture, root, added } = await setup();

    getButton(root, '+ Add your own').click();
    await fixture.whenStable();
    typeInto(root, '  Hip thrust ');
    getButton(root, 'Cable').click();
    await fixture.whenStable();
    getButton(root, 'Add').click();
    await fixture.whenStable();

    expect(added).toHaveBeenCalledExactlyOnceWith({ name: 'Hip thrust', choice: 'cable' });
    expect(getButton(root, '+ Add your own')).toBeTruthy();
  });

  it('starts on the first choice and won’t add without a name', async () => {
    const { fixture, root, added } = await setup();

    getButton(root, '+ Add your own').click();
    await fixture.whenStable();
    getButton(root, 'Add').click();

    expect(getButton(root, 'Barbell').getAttribute('aria-pressed')).toBe('true');
    expect(added).not.toHaveBeenCalled();
  });

  it('cancels without adding', async () => {
    const { fixture, root, added } = await setup();

    getButton(root, '+ Add your own').click();
    await fixture.whenStable();
    getButton(root, 'Cancel').click();
    await fixture.whenStable();

    expect(added).not.toHaveBeenCalled();
    expect(root.querySelector('ion-input')).toBeNull();
  });
});
