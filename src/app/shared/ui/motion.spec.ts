import { fadeTransition, readPages, sheetTransition } from './motion';

describe('motion', () => {
  const entering = document.createElement('div');
  const leaving = document.createElement('div');

  it('reads the two pages Ionic hands a transition', () => {
    expect(readPages({ enteringEl: entering, leavingEl: leaving, direction: 'back' })).toEqual({
      entering,
      leaving,
      isBack: true,
    });
    expect(readPages({ enteringEl: entering, direction: 'forward' })).toEqual({
      entering,
      leaving: undefined,
      isBack: false,
    });
  });

  it('ignores options without an entering page', () => {
    expect(readPages(undefined)).toBeUndefined();
    expect(readPages({ enteringEl: 'nope' })).toBeUndefined();
  });

  it('slides Settings up over the tabs, and drops it down again on Back', () => {
    const open = sheetTransition(undefined, { enteringEl: entering, leavingEl: leaving });
    const close = sheetTransition(undefined, {
      enteringEl: leaving,
      leavingEl: entering,
      direction: 'back',
    });

    expect(open.childAnimations[0]?.elements).toEqual([entering]);
    expect(close.childAnimations.map((a) => a.elements)).toEqual([[leaving], [entering]]);
  });

  it('fades the new screen in, and the old one out going back', () => {
    const forward = fadeTransition(undefined, { enteringEl: entering, leavingEl: leaving });
    const back = fadeTransition(undefined, {
      enteringEl: leaving,
      leavingEl: entering,
      direction: 'back',
    });

    expect(forward.childAnimations.map((a) => a.elements)).toEqual([[entering]]);
    expect(back.childAnimations.map((a) => a.elements)).toEqual([[leaving], [entering]]);
  });
});
