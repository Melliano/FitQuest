import { paceOptions } from './pace';

describe('paces', () => {
  it('labels the paces in the person’s unit', () => {
    expect(paceOptions('kg').map((p) => p.label)).toEqual([
      '0.25 kg · Steady',
      '0.5 kg · Moderate',
      '0.75 kg · Faster',
    ]);
    expect(paceOptions('st')[1]?.label).toBe('1.1 lb · Moderate');
  });
});
