import { TestBed } from '@angular/core/testing';
import { CheckList } from './check-list';

describe('CheckList', () => {
  it('ticks the items given and emits the one toggled', async () => {
    const fixture = TestBed.createComponent(CheckList);
    fixture.componentRef.setInput('title', 'Chest & triceps');
    fixture.componentRef.setInput('items', [
      { id: 'bench', label: 'Bench press', detail: '3 × 8', checked: true },
      { id: 'dips', label: 'Dips', detail: '3 × 10', checked: false },
    ]);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const toggled = vi.fn<(id: string) => void>();
    fixture.componentInstance.toggled.subscribe(toggled);
    const boxes = root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');

    boxes[1]?.dispatchEvent(new Event('change'));

    expect([...boxes].map((b) => b.checked)).toEqual([true, false]);
    expect(toggled).toHaveBeenCalledExactlyOnceWith('dips');
  });
});
