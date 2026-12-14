/**
 * What the interchange page offers, and which of an object's shapes are
 * walked in.
 *
 * Two of the folding page's objects, both the infinity cube's eight pieces on
 * its tape: the eight cubes, and the eight half cubes that shut into a star
 * one way and a cube the other (`star-cube`). The maze here is a different
 * printing from the folding maze — no shape is a perfect maze on its own —
 * and it was worked out on the infinity cube first.
 *
 * Which shapes are walked in is the older of the two rules a ring has been
 * read by: a solid block or one layer thick (`boxOrLayer`). A hand stops at
 * the shapes halfway between two of those as well — a plank with one end
 * folded back over it — and a fold on a mark passes through them; a mark on
 * show before and after is on show there too. Walking in them as well would
 * let a finger go round without taking a step, on two thirds of the surface:
 * cube, hook, plank, the other hook, and back to the cube, all on one mark.
 *
 * The star cube is asked for with its hooks (`stops: 'solid'`), which the
 * folding page leaves out — without them its six shapes are two groups of
 * three that no fold joins — and differs in three more ways, all of them its
 * triangles (2026-12-14, `.dev` note of that date):
 *
 * - Every triangle is on show in every shape but the cube, and no square in
 *   the star. So the star is only ever folded into on a triangle and the
 *   cube on a square, and the two are three folds apart. Left to itself a
 *   route seldom walks in both, which is the one thing this object is here
 *   for, so it has to (`mustWalk`): three folds at the least, and three
 *   stations, since two are on the way and one has to be off it.
 * - A triangle's cell is about half the width of a square's, so the finest
 *   ruling is five: a station's symbol is 3.4 mm across on a triangle there,
 *   which is what the infinity cube's finest prints a square's at.
 * - A triangle's sides do not tell a square from a diamond, so its symbols
 *   are a table of their own (`STATION_SYMBOLS_ON_TRIANGLES`).
 * - A triangle is on show in five shapes, and a mark on one joins all five:
 *   grown as the infinity cube's mazes are, the route runs out of cells to
 *   fold on, and four or five folds came out for one seed in two. Its mazes
 *   are made `sparing` (`InterchangeOptions.sparing`). The infinity cube's
 *   are not and cannot be: its printed links name their mazes by seed.
 */

import { INFINITY_CUBE, cubeRingRulings } from '../core/kinetic/mechanisms/cube-ring-objects.ts';
import { boxOrLayer, createCubeRing } from '../core/kinetic/mechanisms/cube-ring.ts';
import type { CubeRingMechanism } from '../core/kinetic/mechanisms/cube-ring.ts';
import {
  STAR_CUBE, createHalfCubeRing, halfCubeRingRulings,
} from '../core/kinetic/mechanisms/half-cube-ring.ts';
import type { HalfCubeRingMechanism } from '../core/kinetic/mechanisms/half-cube-ring.ts';
import { STATION_SYMBOLS, STATION_SYMBOLS_ON_TRIANGLES } from '../render/interchange-geometry.ts';
import type { StationSymbol } from '../render/interchange-geometry.ts';

export type InterchangeMechanism = CubeRingMechanism | HalfCubeRingMechanism;

export interface InterchangeObject {
  readonly id: string;
  /** The folding page's name for it. */
  readonly label: string;
  /** The line under the select: pieces, and the shapes walked in. */
  readonly blurb: string;
  /** Cells across a face, coarsest to finest. */
  readonly rulings: readonly number[];
  /** The fewest stations and folds a maze of it can be asked for. */
  readonly minStations: number;
  readonly minFolds: number;
  /**
   * The most folds a maze of it can make with that many stations, where that
   * is fewer than the slider's own ceiling. Never lowered for an object whose
   * patterns have been printed with a link: a link is brought within it, and
   * would open another maze.
   */
  mostFolds(stations: number): number;
  /**
   * The most folds a maze is found with at once at every ruling, for a
   * shuffle to pick up to: the far end of the slider is for one who asks.
   */
  readonly quickFolds: number;
  /** The shapes the way from start to goal has to take a step in, by name. */
  readonly mustWalk: readonly string[];
  /**
   * Whether its mazes are made `sparing` (`InterchangeOptions.sparing`). Never
   * to be turned on for an object whose patterns have been printed with a
   * link, since the link names a maze by its seed.
   */
  readonly sparing: boolean;
  readonly symbols: readonly StationSymbol[];
  /** What a piece is called, and what one is ruled into, for the panel. */
  readonly piece: string;
  readonly pieceCells: string;
  create(cells: number): InterchangeMechanism;
}

/** The finest ruling of the star cube offered: a symbol on a triangle is 3.4 mm across there. */
const STAR_CUBE_MAX_CELLS = 5;

export const INTERCHANGE_OBJECTS: readonly InterchangeObject[] = [
  {
    id: INFINITY_CUBE.id,
    label: INFINITY_CUBE.label,
    blurb: '8 cubes · 6 poses',
    rulings: cubeRingRulings(INFINITY_CUBE),
    minStations: 2,
    minFolds: 1,
    mostFolds: () => Infinity,
    quickFolds: 3,
    mustWalk: [],
    sparing: false,
    symbols: STATION_SYMBOLS,
    piece: 'cube',
    pieceCells: 'Squares to a cube',
    create: cells => createCubeRing(INFINITY_CUBE, { cells }),
  },
  {
    id: STAR_CUBE.id,
    label: STAR_CUBE.label,
    blurb: '8 half cubes · 6 poses',
    rulings: halfCubeRingRulings(STAR_CUBE).filter(cells => cells <= STAR_CUBE_MAX_CELLS),
    minStations: 3,
    minFolds: 3,
    // Three stations are two on the way and one off it, and the star and the
    // cube are opposite on the ring of six: three folds apart whatever shape
    // the way walks in between, so three is all there can be (user's
    // decision, 2026-12-14: not offered).
    mostFolds: stations => (stations <= 3 ? 3 : Infinity),
    // Four and five are found too, from four stations up.
    quickFolds: 3,
    mustWalk: ['Star', 'Cube'],
    sparing: true,
    symbols: STATION_SYMBOLS_ON_TRIANGLES,
    piece: 'half cube',
    pieceCells: 'Cells to a half cube',
    create: cells => createHalfCubeRing(STAR_CUBE, { cells, stops: 'solid' }),
  },
];

export const DEFAULT_INTERCHANGE_OBJECT: InterchangeObject = INTERCHANGE_OBJECTS[0]!;

/** The object of that name, or the default if a link names one that is not here. */
export function interchangeObject(id: string): InterchangeObject {
  return INTERCHANGE_OBJECTS.find(object => object.id === id) ?? DEFAULT_INTERCHANGE_OBJECT;
}

/** The shapes that are walked in, as states of the mechanism. */
export function walkedStates(mech: InterchangeMechanism): number[] {
  const states: number[] = [];
  mech.poses.forEach((pose, state) => {
    if (boxOrLayer(pose.span, mech.pieceCount)) states.push(state);
  });
  return states;
}

/** The lines, by position among the shapes walked in, that the route must walk in. */
export function mustWalkLines(object: InterchangeObject, mech: InterchangeMechanism): number[] {
  const labels = walkedStates(mech).map(state => mech.poses[state]!.label);
  return object.mustWalk.map(name => {
    const line = labels.indexOf(name);
    if (line < 0) throw new Error(`${object.id} has no shape called ${name}`);
    return line;
  });
}
