import { TestBed } from '@angular/core/testing';
import { ValueList } from './value-list';

describe('ValueList', () => {
  it('shows each row and emits the one tapped', async () => {
    const fixture = TestBed.createComponent(ValueList);
    fixture.componentRef.setInput('ariaLabel', 'Week plan');
    fixture.componentRef.setInput('rows', [
      { id: 'mon', label: 'Mon', value: 'Run', tone: 'quest' },
      { id: 'sun', label: 'Sun', value: 'Rest', tone: 'muted' },
    ]);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const pressed = vi.fn<(id: string) => void>();
    fixture.componentInstance.pressed.subscribe(pressed);

    root.querySelector<HTMLElement>('button[aria-label="Sun, Rest"]')?.click();

    expect(root.querySelectorAll('button')).toHaveLength(2);
    expect(pressed).toHaveBeenCalledExactlyOnceWith('sun');
  });
});
