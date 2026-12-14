/**
 * The interchange maze, as something to cut out.
 *
 * The cubes, their nets, the tabs and the tape are the folding maze's, and
 * `fold-sheet-model.ts` draws them: an object is a layout and a taping, and
 * neither knows which maze is printed on it. What is said here is the rest —
 * the two things that make this the other maze.
 *
 * **The marks.** A start and a goal, one square each (the folding maze prints
 * each on two, so that one is outside in any shape; here a shape that hides
 * the start is simply not one the walk begins in), and a symbol on every
 * station. The symbols are the one thing printed on the model that is not
 * maze or the two letters, and they have to be: a station is where the ring
 * may be folded, and nothing but a mark on the square can say so. They are
 * the strokes the screen draws (`stationGlyph`), so a cube in the hand and
 * the picture of it agree about which way up a star stands.
 *
 * **The rule.** The folding maze's sheet says every shape is a perfect maze,
 * which here is false of every shape and not what is wanted of any. A maze in
 * which a wall is only a wall until the object is folded cannot be played
 * from the printing alone, so the first sheet says how it is: walk in the
 * shape it is in, fold on a mark and nowhere else. Only what is true of the
 * maze in hand is said — that a symbol leads off the way, when one does.
 *
 * No answer is printed (user's decision, 2026-11-23). The way from start to
 * goal crosses shapes, so it is not a line on any one drawing; the page plays
 * it.
 *
 * **The star cube** is printed the same way from the folding maze's half
 * cubes (`half-cube-sheet-model.ts`), with the symbols of its own table and
 * one thing more said: what each shape it is walked in has on show, since on
 * this object that decides where a fold can be made — a triangle is out in
 * every shape but the cube, a square in no shape but the cube and the planks.
 *
 * DOM-free, like the model it leans on.
 */

import type { CubeRingMechanism } from '../core/kinetic/mechanisms/cube-ring.ts';
import type { HalfCubeRingMechanism } from '../core/kinetic/mechanisms/half-cube-ring.ts';
import type { KineticCell } from '../core/kinetic/types.ts';
import type { InterchangeMaze, InterchangeWorld } from '../core/kinetic/interchange.ts';
import { STATION_SYMBOLS, stationGlyph } from './interchange-geometry.ts';
import type { StationSymbol } from './interchange-geometry.ts';
import { buildCubeRingSheets, countWord, shapeKinds, shapesClause } from './fold-sheet-model.ts';
import type { CubeMarks, CubeRingNotes, CubeRingSheetPlan } from './fold-sheet-model.ts';
import { buildHalfCubeRingSheets } from './half-cube-sheet-model.ts';
import type { HalfCubeRingNotes, HalfCubeRingSheetPlan } from './half-cube-sheet-model.ts';
import { wrapped } from './kinetic-sheet-parts.ts';
import type { SheetBox } from './kinetic-sheet-constants.ts';

export interface InterchangeSheetOptions {
  sheet?: SheetBox;
  /**
   * Where this maze is on the web. Given, the first sheet carries it as a QR
   * code beside the notes (`sheet-link.ts`); left out, nothing is drawn.
   */
  url?: string;
  /** The table the page draws this object's stations from; the cubes' if not given. */
  symbols?: readonly StationSymbol[];
  /**
   * The shapes the way was made to take a step in, by name
   * (`InterchangeOptions.mustWalk`), which the notes then say.
   */
  mustWalk?: readonly string[];
}

export type InterchangeSheetPlan = CubeRingSheetPlan | HalfCubeRingSheetPlan;

type PrintedMaze = Pick<InterchangeMaze, 'open' | 'start' | 'goal' | 'stations' | 'folds' | 'offRoute'>;

/** The eight cubes: the folding maze's sheets, with this maze's marks and rule. */
export function buildInterchangeSheets(
  mech: CubeRingMechanism,
  world: InterchangeWorld,
  maze: PrintedMaze,
  options: InterchangeSheetOptions = {},
): CubeRingSheetPlan {
  return buildCubeRingSheets(
    mech, world.surface, maze,
    interchangeMarks(mech, maze, options.symbols),
    interchangeNotes(mech, world, maze, options),
    { sheet: options.sheet, url: options.url },
  );
}

/**
 * The eight half cubes, the same way: the folding maze's pieces and drawing
 * of the ring, this maze's marks and rule, and what each shape it is walked
 * in has on show.
 */
export function buildInterchangeHalfCubeSheets(
  mech: HalfCubeRingMechanism,
  world: InterchangeWorld,
  maze: PrintedMaze,
  options: InterchangeSheetOptions = {},
): HalfCubeRingSheetPlan {
  return buildHalfCubeRingSheets(
    mech, world.surface, maze,
    interchangeMarks(mech, maze, options.symbols),
    interchangeHalfCubeNotes(mech, world, maze, options),
    { sheet: options.sheet, url: options.url },
  );
}

/** What goes on the pieces beside the walls: the two letters, and a symbol a station. */
export function interchangeMarks(
  mech: { readonly cells: readonly KineticCell[] },
  maze: Pick<InterchangeMaze, 'start' | 'goal' | 'stations'>,
  symbols: readonly StationSymbol[] = STATION_SYMBOLS,
): CubeMarks {
  return {
    start: [maze.start],
    goal: [maze.goal],
    glyphs: maze.stations.map((cell, index) => ({
      cell,
      pairs: stationGlyph(mech.cells[cell]!, index, symbols),
    })),
  };
}

/**
 * The notes for the half cubes: the cubes' sentences, set flush as the cubes
 * set them, under a title that names the object as the folding maze's does,
 * and over a line a shape it is walked in.
 */
export function interchangeHalfCubeNotes(
  mech: HalfCubeRingMechanism,
  world: Pick<InterchangeWorld, 'lines'>,
  maze: Pick<InterchangeMaze, 'stations' | 'folds' | 'offRoute'>,
  options: Pick<InterchangeSheetOptions, 'symbols' | 'mustWalk'> = {},
): HalfCubeRingNotes {
  const said = interchangeNotes(mech, world, maze, options);
  return {
    title: `${said.title} — ${mech.object.label.toLowerCase()}`,
    play: wrapped(said.sentences).map(line => line.trimStart()),
    shapes: { label: 'What each shape it is walked in has on show:', states: world.lines },
    key: said.key,
  };
}

/**
 * What the first sheet says of the maze: where it is walked, how, and what
 * the marks are.
 *
 * Read off the object and the maze rather than written for the one object on
 * offer — which shapes are walked in is the world's to say, and whether a
 * symbol leads off the way is the maze's.
 */
export function interchangeNotes(
  mech: { readonly poses: readonly { readonly label: string }[] },
  world: Pick<InterchangeWorld, 'lines'>,
  maze: Pick<InterchangeMaze, 'stations' | 'folds' | 'offRoute'>,
  options: Pick<InterchangeSheetOptions, 'symbols' | 'mustWalk'> = {},
): CubeRingNotes {
  const symbols = options.symbols ?? STATION_SYMBOLS;
  const must = (options.mustWalk ?? []).map(label => `the ${label.toLowerCase()}`);
  const walkedIn = new Set(world.lines);
  const walked = mech.poses.filter((_, state) => walkedIn.has(state)).map(pose => pose.label);
  const passed = mech.poses.filter((_, state) => !walkedIn.has(state)).map(pose => pose.label);
  const where = passed.length === 0
    ? 'The maze is walked in every one of them.'
    : `The maze is walked in ${countWord(walked.length)} of them, ${shapeKinds(walked, 'the')}; `
      + `${shapeKinds(passed, 'the')} ${passed.length === 1 ? 'is' : 'are'} only folded through.`;

  return {
    title: 'Interchange maze',
    sentences: [
      `${shapesClause(mech)} ${where}`,
      'Walk it with a finger, in whichever of those shapes the ring is in. On a mark — the S, the G '
        + 'or a symbol — and nowhere else, the ring may be folded into another of them that keeps the '
        + 'mark outside, the finger staying on it.',
      'There is exactly one way from S to G'
        + (maze.folds > 0 ? ', and it crosses shapes' : '')
        + ': start in any shape that shows the S, and finish in any that shows the G.'
        + (must.length > 0 ? ` ${someOfTheWay(must)}` : '')
        + (maze.offRoute > 0 ? ' Not every symbol is on the way.' : ''),
      'A part of a shape with no mark in it cannot be entered in that shape.',
    ],
    key: {
      label: maze.stations.length === 1 ? 'The symbol on this one:' : 'The symbols on this one:',
      symbols: maze.stations.map((_, index) => symbols[index % symbols.length]!.strokes),
    },
  };
}

/** "Some of the way is walked in the star, and some in the cube." */
function someOfTheWay(shapes: readonly string[]): string {
  const rest = shapes.slice(1).map((shape, index) =>
    `${index === shapes.length - 2 ? ', and some' : ', some'} in ${shape}`);
  return `Some of the way is walked in ${shapes[0]}${rest.join('')}.`;
}
