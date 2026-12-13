import { toEntryId } from '@core/quest/defaults';
import { aQuest, TODAY } from '../../../../testing/builders/quest';
import { toCostHint, toRewardsVm, toTreatRowVm } from './rewards.mappers';

describe('rewards mappers', () => {
  const cinema = { id: toEntryId('cinema'), title: 'Cinema night', cost: 3000 };

  it('offers to redeem a treat that is affordable', () => {
    expect(toTreatRowVm(cinema, 3000)).toMatchObject({
      cost: 'Redeem 3,000',
      isReady: true,
      detail: 'Ready to cash in',
    });
  });

  it('shows the points still to go', () => {
    expect(toTreatRowVm(cinema, 2450)).toMatchObject({
      cost: '3,000',
      isReady: false,
      percent: 82,
      detail: '550 pts to go',
    });
  });

  it('lists treats cheapest first and recent redemptions newest first', () => {
    const vm = toRewardsVm(
      aQuest({
        treats: [cinema, { id: toEntryId('lie-in'), title: 'Lie-in Sunday', cost: 800 }],
        redemptions: [
          {
            id: toEntryId('r1'),
            treatId: cinema.id,
            title: 'Pizza night',
            cost: 1500,
            date: TODAY,
          },
        ],
      }),
      900,
    );

    expect(vm.treats.map((t) => t.title)).toEqual(['Lie-in Sunday', 'Cinema night']);
    expect(vm.history).toEqual([{ id: 'r1', label: 'Pizza night · 12 Dec', cost: '−1,500' }]);
    expect(vm.points).toBe('900');
  });

  it.each([
    { cost: null, hint: 'A good week earns about 1,300 points.' },
    { cost: 800, hint: 'Less than a good week of points.' },
    { cost: 1500, hint: 'About 1 good week of points.' },
    { cost: 3000, hint: 'About 2 good weeks of points.' },
  ])('describes $cost points as "$hint"', ({ cost, hint }) => {
    expect(toCostHint(cost)).toBe(hint);
  });
});
