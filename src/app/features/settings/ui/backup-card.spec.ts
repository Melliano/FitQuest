import { TestBed } from '@angular/core/testing';
import { getButton } from '../../../../testing/dom';
import { BackupCard } from './backup-card';

describe('BackupCard', () => {
  async function setup() {
    const fixture = TestBed.createComponent(BackupCard);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root };
  }

  it('asks for a backup', async () => {
    const { fixture, root } = await setup();
    const backup = vi.fn();
    fixture.componentInstance.backup.subscribe(backup);

    getButton(root, 'Back up').click();

    expect(backup).toHaveBeenCalledOnce();
  });

  it('asks to start again', async () => {
    const { fixture, root } = await setup();
    const startAgain = vi.fn();
    fixture.componentInstance.startAgain.subscribe(startAgain);

    getButton(root, 'Start again').click();

    expect(startAgain).toHaveBeenCalledOnce();
  });

  it('hands over the file picked to restore from', async () => {
    const { fixture, root } = await setup();
    const restore = vi.fn<(file: File) => void>();
    fixture.componentInstance.restore.subscribe(restore);
    const input = root.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error('No file input');
    }
    const file = new File(['{}'], 'fitquest-backup.json');
    Object.defineProperty(input, 'files', { value: { item: () => file } });

    input.dispatchEvent(new Event('change'));

    expect(restore).toHaveBeenCalledExactlyOnceWith(file);
  });
});
