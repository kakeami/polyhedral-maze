/**
 * URL <-> parameters for the interchange maze.
 *
 * Two numbers more than the folding page carries, and they are the two that
 * make this a different maze rather than a different view of one: how many
 * stations there are to fold on, and how many times the way from start to
 * goal folds. Both are asked of the maze, not read off it — a seed names a
 * maze only together with them.
 *
 * The pose is a position among the shapes that are walked in, not among
 * everything the object can be put down as: a shape halfway between two of
 * them is somewhere a fold passes through, and a link cannot stand there.
 *
 * Which object is named the folding page's way (`object=`), and left out for
 * the infinity cube, so every link made before there was a choice still
 * opens the maze it named. The fewest stations and folds are the object's:
 * a maze of the star cube has to walk in its star and its cube, which takes
 * three folds and three stations at the least. So is the most folds a number
 * of stations allows (`InterchangeObject.mostFolds`): three, with the star
 * cube's three stations.
 */

import { DEFAULT_PRESET_ID, resolvePreset } from '../render/scene-presets.ts';
import type { PresetId } from '../render/scene-presets.ts';
import { DEFAULT_INTERCHANGE_OBJECT, interchangeObject } from './interchange-objects.ts';
import type { InterchangeObject } from './interchange-objects.ts';

export interface InterchangeParams {
  /** Which object, by the folding page's id for it. */
  object: string;
  /** Maze cells across one face of one cube. */
  cells: number;
  /** Stations: the marks to fold on, beside the start and the goal. */
  stations: number;
  /** Folds the way from start to goal makes. */
  folds: number;
  /** Which maze, of those with that many stations and folds. */
  seed: number;
  /** Which shape it stands in, among the shapes walked in. */
  pose: number;
  showSolution: boolean;
  autoRotate: boolean;
  /** 3D view only. */
  style: PresetId;
}

/**
 * The ceilings, which are the same for every object but for the folds a few
 * stations allow (`foldCeiling`). The floors are each object's
 * (`InterchangeObject.minStations`, `minFolds`): one station on the way and
 * one off it, and one fold, on the infinity cube.
 */
export const INTERCHANGE_LIMITS = {
  maxSeed: 999999,
  /** As many as there are symbols to tell them apart by. */
  maxStations: 12,
  /** Past five, a maze with that long a way is rarely found in the time a slider allows. */
  maxFolds: 5,
} as const;

export function randomSeed(): number {
  return Math.floor(Math.random() * (INTERCHANGE_LIMITS.maxSeed + 1));
}

export const DEFAULT_INTERCHANGE_PARAMS: InterchangeParams = {
  object: DEFAULT_INTERCHANGE_OBJECT.id,
  cells: nearestRuling(DEFAULT_INTERCHANGE_OBJECT, 4),
  stations: 4,
  folds: 2,
  seed: 42,
  pose: 0,
  showSolution: false,
  autoRotate: true,
  style: DEFAULT_PRESET_ID,
};

/** The most folds the folds slider offers for the object with that many stations. */
export function foldCeiling(object: InterchangeObject, stations: number): number {
  return Math.min(INTERCHANGE_LIMITS.maxFolds, object.mostFolds(stations));
}

/** The nearest ruling the object offers: a link cannot ask for one it has not. */
export function nearestRuling(object: InterchangeObject, cells: number): number {
  const rulings = object.rulings;
  return rulings.reduce((best, ruling) =>
    Math.abs(ruling - cells) < Math.abs(best - cells) ? ruling : best, rulings[0]!);
}

export function clampInterchangeParams(p: InterchangeParams): InterchangeParams {
  const { maxStations, maxSeed } = INTERCHANGE_LIMITS;
  // A link that names an object this page does not have opens the default.
  const object = interchangeObject(p.object);
  const stations = clamp(Math.round(p.stations), object.minStations, maxStations);
  return {
    object: object.id,
    cells: nearestRuling(object, Math.round(p.cells)),
    stations,
    folds: clamp(Math.round(p.folds), object.minFolds, foldCeiling(object, stations)),
    seed: clamp(Math.round(p.seed), 0, maxSeed),
    // Only the floor is known here; how many shapes there are is the object's to say.
    pose: Math.max(0, Math.round(p.pose) || 0),
    showSolution: p.showSolution,
    autoRotate: p.autoRotate,
    style: resolvePreset(p.style).id,
  };
}

export function encodeInterchangeParams(params: InterchangeParams): string {
  const d = DEFAULT_INTERCHANGE_PARAMS;
  const p = new URLSearchParams();
  if (params.object !== d.object) p.set('object', params.object);
  if (params.cells !== d.cells) p.set('n', String(params.cells));
  if (params.stations !== d.stations) p.set('stations', String(params.stations));
  if (params.folds !== d.folds) p.set('folds', String(params.folds));
  if (params.seed !== d.seed) p.set('seed', String(params.seed));
  if (params.pose !== d.pose) p.set('pose', String(params.pose));
  if (params.showSolution !== d.showSolution) p.set('solution', params.showSolution ? '1' : '0');
  if (params.autoRotate !== d.autoRotate) p.set('rotate', params.autoRotate ? '1' : '0');
  if (params.style !== d.style) p.set('style', params.style);
  const qs = p.toString();
  return qs ? '?' + qs : '';
}

/**
 * The link a printed pattern carries: the maze, and nothing of how it was
 * being looked at when it was printed — least of all the answer playing.
 */
export function encodeInterchangeMaze(
  maze: Pick<InterchangeParams, 'object' | 'cells' | 'stations' | 'folds' | 'seed'>,
): string {
  return encodeInterchangeParams({
    ...DEFAULT_INTERCHANGE_PARAMS,
    object: maze.object,
    cells: maze.cells, stations: maze.stations, folds: maze.folds, seed: maze.seed,
  });
}

export function decodeInterchangeParams(search: string): InterchangeParams {
  const p = new URLSearchParams(search);
  const d = DEFAULT_INTERCHANGE_PARAMS;
  return clampInterchangeParams({
    object: p.get('object') ?? d.object,
    cells: number(p.get('n'), d.cells),
    stations: number(p.get('stations'), d.stations),
    folds: number(p.get('folds'), d.folds),
    seed: number(p.get('seed'), d.seed),
    pose: number(p.get('pose'), d.pose),
    showSolution: flag(p.get('solution'), d.showSolution),
    autoRotate: flag(p.get('rotate'), d.autoRotate),
    style: resolvePreset(p.get('style')).id,
  });
}

function number(raw: string | null, fallback: number): number {
  if (raw === null || raw === '') return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function flag(raw: string | null, fallback: boolean): boolean {
  if (raw === null) return fallback;
  return raw === '1' || raw === 'true';
}

function clamp(value: number, low: number, high: number): number {
  if (!Number.isFinite(value)) return low;
  return Math.max(low, Math.min(high, value));
}
