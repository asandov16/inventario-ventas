import { describe, expect, it } from 'vitest';

import { donutArcs, sparkPaths, wholePercentages } from './charts';

describe('wholePercentages', () => {
  it('always adds up to 100', () => {
    expect(wholePercentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(wholePercentages([6, 2])).toEqual([75, 25]);
    expect(wholePercentages([2, 1, 1, 1, 1, 1, 1])).toEqual([25, 13, 13, 13, 12, 12, 12]);
  });

  it('gives all zeros when there is nothing to split', () => {
    expect(wholePercentages([0, 0])).toEqual([0, 0]);
  });

  it('treats negative values as zero', () => {
    expect(wholePercentages([3, -5, 1])).toEqual([75, 0, 25]);
  });
});

describe('donutArcs', () => {
  it('places each arc after the previous one', () => {
    expect(donutArcs([3, 1])).toEqual([
      { start: 0, share: 0.75 },
      { start: 0.75, share: 0.25 },
    ]);
  });

  it('draws nothing for an empty period', () => {
    expect(donutArcs([0, 0])).toEqual([
      { start: 0, share: 0 },
      { start: 0, share: 0 },
    ]);
  });
});

describe('sparkPaths', () => {
  it('puts the lowest value at the bottom and the highest at the top', () => {
    expect(sparkPaths([0, 10, 5], 100, 50)).toEqual({
      line: 'M0,50 L50,0 L100,25',
      area: 'M0,50 L50,0 L100,25 L100,50 L0,50 Z',
    });
  });

  it('draws a flat series across the middle', () => {
    expect(sparkPaths([4, 4], 10, 20).line).toBe('M0,10 L10,10');
  });

  it('needs at least two points', () => {
    expect(sparkPaths([7], 10, 10)).toEqual({ line: '', area: '' });
  });
});
