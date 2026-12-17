import { TestBed } from '@angular/core/testing';
import { sparklesOutline } from 'ionicons/icons';
import { getButton } from '../../../testing/dom';
import { WhatsNewList } from './whats-new-list';
import type { WhatsNewItemVm } from './whats-new-list.models';

describe('WhatsNewList', () => {
  const notes: readonly WhatsNewItemVm[] = [
    {
      id: 2,
      kind: 'new',
      icon: sparklesOutline,
      title: 'See how your points add up',
      text: 'Tap your points on Today.',
      link: '/today/points',
    },
    {
      id: 1,
      kind: 'fix',
      icon: sparklesOutline,
      title: 'Log opens after the sheet',
      text: 'Fixed.',
    },
  ];

  async function setup() {
    const fixture = TestBed.createComponent(WhatsNewList);
    fixture.componentRef.setInput('notes', notes);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('lists each note with its title and sentence', async () => {
    const { element } = await setup();

    const items = [...element.querySelectorAll('li')].map((li) => li.textContent);

    expect(items).toHaveLength(2);
    expect(items[0]).toContain('See how your points add up');
    expect(items[0]).toContain('Tap your points on Today.');
    expect(element.querySelector('.tile.fix')).not.toBeNull();
  });

  it('offers Show me only on a note about one screen, and says where to', async () => {
    const { fixture, element } = await setup();
    const shown: string[] = [];
    fixture.componentInstance.show.subscribe((link) => shown.push(link));

    getButton(element, 'Show me ›').click();

    expect(element.querySelectorAll('button')).toHaveLength(1);
    expect(shown).toEqual(['/today/points']);
  });
});
