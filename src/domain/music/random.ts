import {
  NOTE_NAMES,
  SCALE_DEFINITIONS,
  type PitchClass,
  type ScaleId,
} from './scales';

/**
 * Groups a random pick can be limited to. Groups follow the number of notes,
 * so scales added later join the matching group.
 */
export const SCALE_POOLS = [
  { id: 'any', name: 'Any', noteCount: null },
  { id: 'pentatonic', name: 'Pentatonic', noteCount: 5 },
  { id: 'seven-note', name: 'Seven-note', noteCount: 7 },
] as const satisfies readonly {
  id: string;
  name: string;
  noteCount: number | null;
}[];

export type ScalePoolId = (typeof SCALE_POOLS)[number]['id'];

export const DEFAULT_SCALE_POOL: ScalePoolId = 'any';

export function isScalePoolId(value: unknown): value is ScalePoolId {
  return SCALE_POOLS.some((pool) => pool.id === value);
}

function getScalePool(poolId: ScalePoolId) {
  const pool = SCALE_POOLS.find(({ id }) => id === poolId);
  if (!pool) {
    throw new RangeError(`Unknown scale group: ${poolId}`);
  }
  return pool;
}

/** Names what a random pick gives, e.g. "Random pentatonic scale". */
export function randomScaleLabel(poolId: ScalePoolId): string {
  const pool = getScalePool(poolId);
  return pool.noteCount === null
    ? 'Random scale'
    : `Random ${pool.name.toLowerCase()} scale`;
}

export function scalesInPool(poolId: ScalePoolId): ScaleId[] {
  const pool = getScalePool(poolId);
  return SCALE_DEFINITIONS.filter(
    (scale) =>
      pool.noteCount === null || scale.intervals.length === pool.noteCount,
  ).map((scale) => scale.id);
}

export interface ScaleChoice {
  root: PitchClass;
  scaleId: ScaleId;
}

/**
 * A root and scale from the group, each pair equally likely. The current
 * choice is left out, so every pick changes what is shown. `random` works
 * like `Math.random`, returning a number from 0 up to but not including 1.
 */
export function randomScale(
  poolId: ScalePoolId,
  current: ScaleChoice,
  random: () => number = Math.random,
): ScaleChoice {
  const choices = scalesInPool(poolId)
    .flatMap((scaleId) =>
      NOTE_NAMES.map((_, root) => ({ root: root as PitchClass, scaleId })),
    )
    .filter(
      ({ root, scaleId }) =>
        root !== current.root || scaleId !== current.scaleId,
    );
  const value = random();
  if (!(value >= 0 && value < 1)) {
    throw new RangeError('A random value must be from 0 up to 1.');
  }
  return choices[Math.floor(value * choices.length)]!;
}
