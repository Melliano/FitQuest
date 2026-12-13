import { aQuest, TODAY } from '../../../testing/builders/quest';
import { toEntryId } from './defaults';
import { removeTreat, restoreTreat, updateTreat } from './treats';

const cinema = { id: toEntryId('cinema'), title: 'Cinema night', cost: 3000 };
const spa = { id: toEntryId('spa'), title: 'Spa day', cost: 12000 };

describe('updateTreat', () => {
  it("changes one treat's name and cost", () => {
    const data = updateTreat(aQuest({ treats: [cinema, spa] }), cinema.id, {
      title: 'IMAX night',
      cost: 3500,
    });

    expect(data.treats).toEqual([{ id: cinema.id, title: 'IMAX night', cost: 3500 }, spa]);
  });

  it('leaves past cash-ins at the price paid', () => {
    const redemption = {
      id: toEntryId('r'),
      treatId: cinema.id,
      title: 'Cinema night',
      cost: 3000,
      date: TODAY,
    };
    const start = aQuest({ treats: [cinema], redemptions: [redemption] });

    const data = updateTreat(start, cinema.id, { title: 'Cinema', cost: 5000 });

    expect(data.redemptions).toEqual([redemption]);
  });
});

describe('removeTreat', () => {
  it('deletes the treat', () => {
    expect(removeTreat(aQuest({ treats: [cinema, spa] }), cinema.id).treats).toEqual([spa]);
  });
});

describe('restoreTreat', () => {
  it('puts a deleted treat back', () => {
    expect(restoreTreat(aQuest({ treats: [spa] }), cinema).treats).toEqual([spa, cinema]);
  });

  it('does not add it twice', () => {
    const start = aQuest({ treats: [cinema] });

    expect(restoreTreat(start, cinema)).toBe(start);
  });
});
