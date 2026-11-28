import { describe, expect, it } from 'vitest';
import {
  isScalePoolId,
  randomScale,
  randomScaleLabel,
  SCALE_POOLS,
  scalesInPool,
  type ScaleChoice,
  type ScalePoolId,
} from './random';
import { SCALE_DEFINITIONS } from './scales';

/** Samples the middle of each equal slice of [0, 1), drawing every choice once. */
function everyChoice(
  poolId: ScalePoolId,
  current: ScaleChoice,
  count: number,
): ScaleChoice[] {
  return Array.from({ length: count }, (_, index) =>
    randomScale(poolId, current, () => (index + 0.5) / count),
  );
}

const key = ({ root, scaleId }: ScaleChoice) => `${root} ${scaleId}`;

describe('scale groups', () => {
  it('group scales by their number of notes', () => {
    expect(scalesInPool('any')).toEqual(
      SCALE_DEFINITIONS.map((scale) => scale.id),
    );
    expect(scalesInPool('pentatonic')).toEqual([
      'major-pentatonic',
      'minor-pentatonic',
    ]);
    expect(scalesInPool('seven-note')).toEqual(['major', 'natural-minor']);
  });

  it('recognises only known group ids', () => {
    for (const pool of SCALE_POOLS) expect(isScalePoolId(pool.id)).toBe(true);
    expect(isScalePoolId('blues')).toBe(false);
    expect(isScalePoolId(undefined)).toBe(false);
    expect(() => scalesInPool('blues' as ScalePoolId)).toThrow(RangeError);
  });

  it('name what a random pick gives', () => {
    expect(randomScaleLabel('any')).toBe('Random scale');
    expect(randomScaleLabel('pentatonic')).toBe('Random pentatonic scale');
    expect(randomScaleLabel('seven-note')).toBe('Random seven-note scale');
  });
});

describe('random scale', () => {
  it('can pick every root of every scale in the group except the current one', () => {
    const current: ScaleChoice = { root: 0, scaleId: 'major-pentatonic' };
    // 12 roots × 2 pentatonic scales, less the current choice.
    const picks = everyChoice('pentatonic', current, 23);
    expect(new Set(picks.map(key)).size).toBe(23);
    expect(picks.map(key)).not.toContain(key(current));
    expect(
      picks.every(({ scaleId }) =>
        scalesInPool('pentatonic').includes(scaleId),
      ),
    ).toBe(true);
    expect(picks[0]).toEqual({ root: 1, scaleId: 'major-pentatonic' });
    expect(picks.at(-1)).toEqual({ root: 11, scaleId: 'minor-pentatonic' });
  });

  it('can keep the root when the current scale is outside the group', () => {
    const current: ScaleChoice = { root: 9, scaleId: 'natural-minor' };
    const picks = everyChoice('pentatonic', current, 24);
    expect(new Set(picks.map(key)).size).toBe(24);
    expect(picks).toContainEqual({ root: 9, scaleId: 'minor-pentatonic' });
  });

  it('draws from all 47 other choices in any scale', () => {
    const current: ScaleChoice = { root: 4, scaleId: 'major' };
    expect(new Set(everyChoice('any', current, 47).map(key)).size).toBe(47);
  });

  it('uses Math.random by default', () => {
    const pick = randomScale('seven-note', { root: 0, scaleId: 'major' });
    expect(scalesInPool('seven-note')).toContain(pick.scaleId);
    expect(pick).not.toEqual({ root: 0, scaleId: 'major' });
  });

  it.each([1, -0.1, Number.NaN])('rejects the random value %s', (value) => {
    expect(() =>
      randomScale('any', { root: 0, scaleId: 'major' }, () => value),
    ).toThrow(RangeError);
  });
});
