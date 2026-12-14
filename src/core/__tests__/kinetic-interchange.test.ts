import { describe, it, expect } from 'vitest';
import { buildSurface } from '../kinetic/surface.ts';
import { poseDistances } from '../kinetic/fold-path.ts';
import { createCubeRing } from '../kinetic/mechanisms/cube-ring.ts';
import { INFINITY_CUBE } from '../kinetic/mechanisms/cube-ring-objects.ts';
import { STAR_CUBE, createHalfCubeRing } from '../kinetic/mechanisms/half-cube-ring.ts';
import {
  buildInterchangeWorld, checkInterchange, createInterchangeSearch, findInterchangeMaze, unwalked,
} from '../kinetic/interchange.ts';
import type { InterchangeMaze, InterchangeWorld } from '../kinetic/interchange.ts';
import { interchangeObject, mustWalkLines, walkedStates } from '../../ui/interchange-objects.ts';

function worldAt(cells: number): { world: InterchangeWorld; labels: string[] } {
  const mech = createCubeRing(INFINITY_CUBE, { cells });
  const surface = buildSurface(mech, { maxStates: mech.states.length });
  const lines = walkedStates(mech);
  return {
    world: buildInterchangeWorld(surface, lines, poseDistances(mech.foldGraph())),
    labels: lines.map(state => mech.poses[state]!.label),
  };
}

/** The route, walked: every step through an open side, every fold on a mark. */
function routeHolds(world: InterchangeWorld, maze: InterchangeMaze): boolean {
  const cellCount = world.surface.cellCount;
  const walks = new Set<string>();
  for (const classId of maze.open) {
    const edges = world.classEdges[classId]!;
    for (let i = 0; i < edges.length; i += 2) walks.add(`${edges[i]}:${edges[i + 1]}`);
  }
  const marks = new Set<number>([maze.start, maze.goal, ...maze.stations]);
  const folds = new Set(world.transfers.flatMap(([a, b]) => [`${a}:${b}`, `${b}:${a}`]));
  const { route } = maze;
  if (route.length === 0) return false;
  if (route[0]!.cells[0] !== maze.start || route.at(-1)!.cells.at(-1) !== maze.goal) return false;
  for (let i = 0; i < route.length; i++) {
    const leg = route[i]!;
    for (const cell of leg.cells) if (!world.visible[leg.line]![cell]) return false;
    for (let j = 1; j < leg.cells.length; j++) {
      const a = leg.line * cellCount + Math.min(leg.cells[j - 1]!, leg.cells[j]!);
      const b = leg.line * cellCount + Math.max(leg.cells[j - 1]!, leg.cells[j]!);
      if (!walks.has(`${a}:${b}`)) return false;
    }
    if (i === 0) continue;
    const before = route[i - 1]!;
    const on = before.cells.at(-1)!;
    if (leg.cells[0] !== on || !marks.has(on) || !folds.has(`${before.line}:${leg.line}`)) return false;
  }
  return true;
}

describe('the infinity cube as an interchange maze', () => {
  it('is walked in six shapes, folded between round a ring', () => {
    const { world, labels } = worldAt(2);
    expect(labels.map(label => label.replace(/ \d+$/, '')).sort())
      .toEqual(['Cube', 'Cube', 'Plank', 'Plank', 'Plank', 'Plank']);
    expect(world.transfers).toHaveLength(6);
    // Each shape folds to exactly two others: a ring, with no way across it.
    const ends = new Array(6).fill(0);
    for (const [a, b] of world.transfers) { ends[a]++; ends[b]++; }
    expect(ends).toEqual([2, 2, 2, 2, 2, 2]);
    // Every cell is on show in some shape, and none in all six: a mark seen
    // all the way round would let a finger go round without a step.
    expect(world.shownCells).toBe(world.surface.cellCount);
    for (let cell = 0; cell < world.surface.cellCount; cell++) {
      const shownIn = world.visible.filter(row => row[cell]).length;
      expect(shownIn).toBeGreaterThanOrEqual(2);
      expect(shownIn).toBeLessThanOrEqual(4);
    }
  });

  it('makes what it is asked for: a tree of places, a route, a station off it', () => {
    for (const cells of [2, 3, 4]) {
      const { world } = worldAt(cells);
      for (const seed of [42, 1, 2, 3]) {
        const { maze, exact } = findInterchangeMaze(world, { stations: 3, folds: 2, seed });
        expect(exact).toBe(true);
        expect(checkInterchange(world, maze)).toEqual({
          forest: true, tree: true, marksReached: true, covered: true,
        });
        expect(maze.covered).toBe(true);
        expect(maze.stations).toHaveLength(3);
        expect(maze.folds).toBe(2);
        expect(maze.offRoute).toBeGreaterThanOrEqual(1);
        expect(maze.route).toHaveLength(3);
        expect(maze.steps).toBe(maze.route.reduce((sum, leg) => sum + leg.cells.length - 1, 0));
        expect(routeHolds(world, maze)).toBe(true);
        // No two marks on one cell.
        expect(new Set([maze.start, maze.goal, ...maze.stations]).size).toBe(5);
      }
    }
  });

  it('is the same maze from the same seed', () => {
    const { world } = worldAt(3);
    const a = findInterchangeMaze(world, { stations: 4, folds: 2, seed: 7 }).maze;
    const b = findInterchangeMaze(world, { stations: 4, folds: 2, seed: 7 }).maze;
    expect([...a.open].sort((x, y) => x - y)).toEqual([...b.open].sort((x, y) => x - y));
    expect([a.start, a.goal, ...a.stations]).toEqual([b.start, b.goal, ...b.stations]);
    const other = findInterchangeMaze(world, { stations: 4, folds: 2, seed: 8 }).maze;
    expect([...other.open].sort((x, y) => x - y)).not.toEqual([...a.open].sort((x, y) => x - y));
  });

  it('makes the mazes its printed links name, seed for seed', () => {
    // A pattern's QR code carries the ruling, the dials and the seed, and the
    // page makes the maze again from them: what a seed makes is fixed.
    const digest = (open: Set<number>): number => {
      let hash = 2166136261;
      for (const classId of [...open].sort((a, b) => a - b)) {
        hash ^= classId;
        hash = Math.imul(hash, 16777619) >>> 0;
      }
      return hash;
    };
    const cases = [
      { cells: 4, stations: 4, folds: 2, seed: 42, start: 536, goal: 77, marks: [189, 471, 109, 756], attempts: 6, hash: 130552212 },
      { cells: 7, stations: 8, folds: 5, seed: 3, start: 2160, goal: 339, marks: [733, 697, 1785, 1767, 297, 1129, 973, 328], attempts: 122, hash: 910395164 },
    ];
    for (const { cells, stations, folds, seed, start, goal, marks, attempts, hash } of cases) {
      const { world } = worldAt(cells);
      const found = findInterchangeMaze(world, { stations, folds, seed });
      expect([found.maze.start, found.maze.goal, found.maze.stations, found.attempts])
        .toEqual([start, goal, marks, attempts]);
      expect(digest(found.maze.open)).toBe(hash);
    }
  });

  it('gives the nearest thing when what was asked for is not there', () => {
    // Two squares a face has room for five or six stations, not twelve.
    const { world } = worldAt(2);
    const search = createInterchangeSearch(world, { stations: 12, folds: 2, seed: 42, maxAttempts: 40 });
    while (!search.step()) { /* to the end */ }
    const { maze, exact, attempts } = search.result();
    expect(exact).toBe(false);
    expect(attempts).toBe(40);
    expect(maze.stations.length).toBeLessThan(12);
    // Short of what was asked, and still a maze: the conditions are kept, not found.
    const check = checkInterchange(world, maze);
    expect(check.forest).toBe(true);
    expect(check.tree).toBe(true);
    expect(check.marksReached).toBe(true);
    expect(routeHolds(world, maze)).toBe(true);
  });

  it('holds its three conditions whatever comes out', () => {
    const { world } = worldAt(3);
    for (let seed = 100; seed < 130; seed++) {
      const { maze } = findInterchangeMaze(world, {
        stations: 2 + (seed % 6), folds: 1 + (seed % 4), seed, maxAttempts: 30,
      });
      const check = checkInterchange(world, maze);
      expect(check.forest).toBe(true);
      expect(check.tree).toBe(true);
      expect(check.marksReached).toBe(true);
      expect(check.covered).toBe(maze.covered);
      expect(routeHolds(world, maze)).toBe(true);
    }
  });
});

describe('the star cube as an interchange maze', () => {
  const object = interchangeObject('star-cube');
  const starAt = (cells: number) => {
    const mech = object.create(cells);
    const surface = buildSurface(mech, { maxStates: mech.states.length });
    const lines = walkedStates(mech);
    const distances = poseDistances(mech.foldGraph());
    return {
      mech,
      distances,
      world: buildInterchangeWorld(surface, lines, distances),
      labels: lines.map(state => mech.poses[state]!.label),
      mustWalk: mustWalkLines(object, mech),
    };
  };
  const star2 = starAt(2);

  it('keeps its four hooks to fold through, and walks in its six blocks and layers', () => {
    const { mech, labels } = star2;
    expect(mech.states).toHaveLength(10);
    expect(mech.poses.filter(pose => pose.label.startsWith('Hook'))).toHaveLength(4);
    expect([...labels].sort()).toEqual(['Cube', 'Plank 1', 'Plank 2', 'Plank 3', 'Plank 4', 'Star']);
    // The folding page's star cube is the six it is promised in, as before.
    expect(createHalfCubeRing(STAR_CUBE, { cells: 2 }).states).toHaveLength(6);
  });

  it('is folded between round a ring of six, which without its hooks falls in two', () => {
    const ends = new Array(6).fill(0);
    for (const [a, b] of star2.world.transfers) { ends[a]++; ends[b]++; }
    expect(star2.world.transfers).toHaveLength(6);
    expect(ends).toEqual([2, 2, 2, 2, 2, 2]);

    const six = createHalfCubeRing(STAR_CUBE, { cells: 2 });
    const bare = buildInterchangeWorld(
      buildSurface(six, { maxStates: six.states.length }), walkedStates(six), poseDistances(six.foldGraph()),
    );
    const group = [...Array(6).keys()];
    const find = (x: number): number => (group[x] === x ? x : (group[x] = find(group[x]!)));
    for (const [a, b] of bare.transfers) group[find(a)] = find(b);
    expect(new Set(group.map(find)).size).toBe(2);
  });

  it('folds three times on three stations and no more, as the panel offers', () => {
    // Two stations on the way, one off it. The star is folded out of only on
    // a triangle and the cube into only on a square, so no one station joins
    // them; and on the ring of six they are opposite, with every shape on a
    // shortest way between: three folds, whatever shape is walked in between.
    const { world, labels } = star2;
    const lines = labels.length;
    const apart = Array.from({ length: lines }, (_, from) => {
      const d = new Array<number>(lines).fill(Infinity);
      d[from] = 0;
      const queue = [from];
      for (let i = 0; i < queue.length; i++) {
        for (const [a, b] of world.transfers) {
          const at = queue[i]!;
          const other = a === at ? b : b === at ? a : -1;
          if (other >= 0 && d[other] === Infinity) {
            d[other] = d[at]! + 1;
            queue.push(other);
          }
        }
      }
      return d;
    });
    const star = labels.indexOf('Star');
    const cube = labels.indexOf('Cube');
    expect(apart[star]![cube]).toBe(3);
    for (let line = 0; line < lines; line++) expect(apart[star]![line]! + apart[line]![cube]!).toBe(3);
    for (let cell = 0; cell < world.surface.cellCount; cell++) {
      expect(world.visible[star]![cell] === 1 && world.visible[cube]![cell] === 1).toBe(false);
    }
    expect(object.mostFolds(3)).toBe(3);
    expect(object.mostFolds(4)).toBeGreaterThanOrEqual(5);
  });

  it('keeps a mark on show all the way through a hook', () => {
    const { mech, world, distances } = star2;
    const surface = world.surface;
    const isLine = new Set(world.lines);
    const states = mech.states.length;
    for (const [from, to] of world.transfers) {
      const a = world.lines[from]!;
      const b = world.lines[to]!;
      // Every run of single folds from one to the other past shapes not walked in.
      const runs: number[][] = [];
      const go = (path: number[]): void => {
        for (let next = 0; next < states; next++) {
          if (distances[path.at(-1)!]![next] !== 1 || path.includes(next)) continue;
          if (next === b) runs.push(path.slice(1));
          else if (!isLine.has(next)) go([...path, next]);
        }
      };
      go([a]);
      expect(runs.length).toBeGreaterThan(0);
      for (let cell = 0; cell < surface.cellCount; cell++) {
        if (!world.visible[from]![cell] || !world.visible[to]![cell]) continue;
        for (const run of runs) {
          for (const halfway of run) expect(surface.visibleOfState(halfway)[cell]).toBe(1);
        }
      }
    }
  });

  it('shows every triangle in every shape but the cube, and no square in the star', () => {
    const { mech, world, labels } = star2;
    for (let cell = 0; cell < mech.cells.length; cell++) {
      const triangle = mech.cells[cell]!.corners.length === 3;
      labels.forEach((label, line) => {
        const shown = world.visible[line]![cell] === 1;
        if (triangle) expect(shown).toBe(label !== 'Cube');
        else if (label === 'Star') expect(shown).toBe(false);
      });
    }
  });

  it('makes a maze whose way walks in the star and in the cube, three folds to five', () => {
    const { world, labels, mustWalk } = starAt(3);
    expect(mustWalk.map(line => labels[line])).toEqual(['Star', 'Cube']);
    expect(object.sparing).toBe(true);
    for (const [folds, seed] of [[3, 1], [3, 42], [4, 2], [4, 42], [5, 3], [5, 42]] as const) {
      const { maze, exact } = findInterchangeMaze(world, { stations: 4, folds, seed, mustWalk, sparing: true });
      expect(exact).toBe(true);
      expect(maze.folds).toBe(folds);
      expect(unwalked(maze, mustWalk)).toBe(0);
      for (const line of mustWalk) {
        expect(maze.route.some(leg => leg.line === line && leg.cells.length > 1)).toBe(true);
      }
      expect(routeHolds(world, maze)).toBe(true);
      expect(checkInterchange(world, maze)).toEqual({ forest: true, tree: true, marksReached: true, covered: true });
    }
  });

  it('starts, made sparing, on a cell on show in as few shapes as any', () => {
    const { world, mustWalk } = starAt(2);
    const shownIn = (cell: number) => world.visible.filter(row => row[cell]).length;
    let fewest = Infinity;
    for (let cell = 0; cell < world.surface.cellCount; cell++) {
      if (shownIn(cell) > 0) fewest = Math.min(fewest, shownIn(cell));
    }
    expect(fewest).toBe(2);
    for (const seed of [1, 2, 3, 4, 5]) {
      const { maze } = findInterchangeMaze(world, { stations: 4, folds: 3, seed, mustWalk, sparing: true, maxAttempts: 5 });
      expect(shownIn(maze.start)).toBe(fewest);
    }
  });

  it('is not what was asked for when it does not walk in both, and says so', () => {
    const { world, mustWalk } = starAt(2);
    // Two folds cannot get from the star to the cube: they are three apart.
    const { maze, exact } = findInterchangeMaze(world, { stations: 4, folds: 2, seed: 1, mustWalk, maxAttempts: 30 });
    expect(exact).toBe(false);
    expect(maze.folds === 2 && unwalked(maze, mustWalk) === 0).toBe(false);
  });
});
