import { assertNever } from './assert-never';

describe('assertNever', () => {
  it('throws with the unhandled value in the message', () => {
    const value = 'snow' as never;

    expect(() => assertNever(value)).toThrow('Unhandled case: "snow"');
  });
});
