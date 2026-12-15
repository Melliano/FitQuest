import { TestBed } from '@angular/core/testing';
import { FilePickButton } from './file-pick-button';

describe('FilePickButton', () => {
  async function setup() {
    const fixture = TestBed.createComponent(FilePickButton);
    fixture.componentRef.setInput('label', 'Restore');
    fixture.componentRef.setInput('accept', '.json');
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error('No file input');
    }
    return { fixture, root, input };
  }

  function pick(input: HTMLInputElement, file: File | null): void {
    Object.defineProperty(input, 'files', { value: { item: () => file } });
    input.dispatchEvent(new Event('change'));
  }

  it('opens the file picker when pressed', async () => {
    const { root, input } = await setup();
    const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);

    root.querySelector('ion-button')?.click();

    expect(click).toHaveBeenCalledOnce();
    expect(input.accept).toBe('.json');
    expect(input.getAttribute('aria-label')).toBe('Restore');
  });

  it('hands over the file picked', async () => {
    const { fixture, input } = await setup();
    const picked = vi.fn<(file: File) => void>();
    fixture.componentInstance.picked.subscribe(picked);
    const file = new File(['{}'], 'fitquest-backup.json');

    pick(input, file);

    expect(picked).toHaveBeenCalledExactlyOnceWith(file);
  });

  it('stays quiet when the picker is closed without a file', async () => {
    const { fixture, input } = await setup();
    const picked = vi.fn<(file: File) => void>();
    fixture.componentInstance.picked.subscribe(picked);

    pick(input, null);

    expect(picked).not.toHaveBeenCalled();
  });
});
