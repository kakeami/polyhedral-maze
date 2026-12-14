/**
 * Wiring for the interchange maze: ruling -> world -> maze -> scene.
 *
 * A maze is named by a ruling, a number of stations, a number of folds on the
 * way, and a seed. It is made here every time (`core/kinetic/interchange.ts`):
 * an attempt is a fraction of a millisecond to a dozen and one to ten of them
 * is the usual number, so there is nothing to ship and nothing to cache. Where
 * what was asked for is not to be had — more stations than a coarse ruling
 * has room for — the nearest found is shown and the status line says what it
 * is.
 *
 * The object, the surface and the folds between its shapes are the folding
 * page's, unchanged, and so is the scene. What differs is the printing — no
 * shape is a perfect maze here, and is not meant to be — and what showing the
 * solution means: the way from start to goal crosses shapes, so it is played
 * rather than drawn, a walk and a fold at a time (`FoldSceneContext.playRoute`).
 *
 * The pattern is the folding page's too — eight cubes or eight half cubes and
 * a sheet of notes — with this maze's marks on the pieces and this maze's rule
 * in the notes (`render/interchange-sheet-model.ts`).
 *
 * Which object is the folding page's select, and what differs between the two
 * is the object's to say (`interchange-objects.ts`): its rulings, the floors
 * of the two sliders, the shapes the way has to walk in, and the symbols.
 */

import { buildSurface } from '../core/kinetic/surface.ts';
import type { KineticSurface } from '../core/kinetic/surface.ts';
import type { FoldGraph } from '../core/kinetic/fold-path.ts';
import { poseDistances } from '../core/kinetic/fold-path.ts';
import { buildInterchangeWorld, createInterchangeSearch, unwalked } from '../core/kinetic/interchange.ts';
import type { InterchangeMaze, InterchangeWorld } from '../core/kinetic/interchange.ts';
import { buildKineticPieces, kineticWalls } from '../render/kinetic-geometry.ts';
import { interchangeRouteLegs, stationGlyph } from '../render/interchange-geometry.ts';
import type { RouteLeg } from '../render/interchange-geometry.ts';
import { createFoldScene } from '../render/fold-scene.ts';
import { exportInterchangePDF } from '../render/pdf-kinetic-sheets.ts';
import { MAZE_STYLE } from '../render/scene-constants.ts';
import { SCENE_PRESETS } from '../render/scene-presets.ts';
import { createInterchangeControls } from './interchange-controls.ts';
import {
  INTERCHANGE_OBJECTS, interchangeObject, mustWalkLines, walkedStates,
} from './interchange-objects.ts';
import type { InterchangeMechanism, InterchangeObject } from './interchange-objects.ts';
import {
  clampInterchangeParams, decodeInterchangeParams, encodeInterchangeMaze, encodeInterchangeParams,
  foldCeiling, randomSeed,
} from './interchange-param-codec.ts';
import type { InterchangeParams } from './interchange-param-codec.ts';

/** Everything that depends on the object and the ruling alone, kept so the sliders cost nothing. */
interface Ruling {
  object: InterchangeObject;
  mech: InterchangeMechanism;
  surface: KineticSurface;
  graph: FoldGraph;
  world: InterchangeWorld;
  labels: string[];
  /** The lines the way has to take a step in. */
  mustWalk: number[];
}

interface Build {
  ruling: Ruling;
  maze: InterchangeMaze;
  legs: RouteLeg[];
  /** What this maze was asked for: with the ruling, its name. */
  asked: { stations: number; folds: number; seed: number };
}

/** How long one frame may spend looking for a maze before the browser gets a turn. */
const SLICE_MS = 12;

export function initInterchangeApp(viewportEl: HTMLElement, controlsEl: HTMLElement) {
  const opening = decodeInterchangeParams(window.location.search);
  const scene = createFoldScene(viewportEl, opening.style);
  const controls = createInterchangeControls(controlsEl, opening);

  const rulings = new Map<string, Ruling>();
  let build: Build | null = null;
  let object = interchangeObject(opening.object);
  let cells = opening.cells;
  let stations = opening.stations;
  let folds = opening.folds;
  let seed = opening.seed;
  /** Which shape it stands in, among the shapes walked in. */
  let poseIndex = opening.pose;
  let buildToken = 0;

  function rulingFor(of: InterchangeObject, next: number): Ruling {
    const key = `${of.id}/${next}`;
    const had = rulings.get(key);
    if (had) return had;
    const mech = of.create(next);
    const surface = buildSurface(mech, { maxStates: mech.states.length });
    const graph = mech.foldGraph();
    const lines = walkedStates(mech);
    const made: Ruling = {
      object: of,
      mech,
      surface,
      graph,
      world: buildInterchangeWorld(surface, lines, poseDistances(graph)),
      labels: lines.map(state => mech.poses[state]!.label),
      mustWalk: mustWalkLines(of, mech),
    };
    rulings.set(key, made);
    return made;
  }

  function currentParams(): InterchangeParams {
    return {
      ...controls.getParams(), object: object.id, cells, stations, folds, seed, pose: poseIndex,
    };
  }

  /** The panel brought round to the object: its rulings, its floors, its button. */
  function showObject() {
    controls.setObject(object.id);
    controls.setBounds(object.minStations, object.minFolds, foldCeiling(object, stations));
    controls.setRulings(object.rulings, cells);
    controls.setStations(stations);
    controls.setFolds(folds);
    controls.setExportLabel(`Export ${object.piece}s PDF`);
  }

  function syncUrl() {
    history.replaceState(null, '', encodeInterchangeParams(currentParams()) || window.location.pathname);
  }

  function refreshMetrics() {
    if (!build) return;
    const { ruling, maze } = build;
    const { world, mech } = ruling;
    const shown = world.visible[poseIndex];
    const reached = maze.reached[poseIndex];
    let cellsHere = 0;
    let walkableHere = 0;
    for (let cell = 0; cell < mech.cells.length; cell++) {
      if (shown?.[cell]) cellsHere++;
      if (reached?.[cell]) walkableHere++;
    }
    controls.setMetrics({
      stations: `${maze.stations.length}  ${maze.stations.map((_, i) => ruling.object.symbols[i % ruling.object.symbols.length]!.char).join(' ')}`,
      folds: maze.folds,
      steps: maze.steps,
      shapesOnTheWay: new Set(maze.route.map(leg => leg.line)).size,
      shapes: world.lines.length,
      stationsOffTheWay: maze.offRoute,
      walkableHere,
      cellsHere,
      pieceCells: { label: ruling.object.pieceCells, count: mech.cells.length / mech.pieceCount },
    });
  }

  function show(next: Build, keepPose: boolean) {
    build = next;
    const { ruling, maze } = next;
    const { mech, surface, world } = ruling;
    poseIndex = keepPose ? Math.min(poseIndex, world.lines.length - 1) : 0;
    scene.setModel({
      pieces: buildKineticPieces(
        mech, surface, maze, { start: maze.start, goal: maze.goal }, { stations: maze.stations },
      ),
      states: mech.states,
      graph: ruling.graph,
      wallsByPose: mech.states.map((_, state) =>
        kineticWalls(mech, surface, maze, surface.visibleOfState(state))),
      visibleByPose: mech.states.map((_, state) => surface.visibleOfState(state)),
      decals: maze.stations.map((cell, index) => ({
        piece: mech.cells[cell]!.piece,
        cell,
        pairs: stationGlyph(mech.cells[cell]!, index, ruling.object.symbols),
        color: MAZE_STYLE.markers.stationColor,
      })),
    });
    scene.setPose(world.lines[poseIndex]!);
    scene.setAutoRotate(controls.isAutoRotating());
    controls.setPoses(ruling.labels, poseIndex);
    controls.setSeed(seed);
    refreshMetrics();
    scene.playRoute(controls.isShowingSolution() ? next.legs : null);
    syncUrl();
  }

  /** Puts a maze on screen: at once if it is found within a frame, a frame at a time if not. */
  function rebuild(keepPose: boolean) {
    const token = ++buildToken;
    const ruling = rulingFor(object, cells);
    const asked = { stations, folds, seed };
    const search = createInterchangeSearch(ruling.world, {
      ...asked, mustWalk: ruling.mustWalk, sparing: ruling.object.sparing,
    });
    const slice = (): boolean => {
      const until = performance.now() + SLICE_MS;
      while (performance.now() < until) if (search.step()) return true;
      return false;
    };
    const finish = () => {
      const { maze, exact } = search.result();
      controls.setProgress(null);
      controls.setBusy(false);
      controls.setStatus(exact ? '' : nearestNote(ruling, maze));
      show({
        ruling,
        maze,
        legs: interchangeRouteLegs(ruling.mech, ruling.surface, ruling.world, maze),
        asked,
      }, keepPose);
    };
    if (slice()) {
      finish();
      return;
    }
    controls.setBusy(true);
    controls.setStatus('Looking for a maze with that way through it...');
    const pump = () => {
      if (token !== buildToken) return;
      if (slice()) {
        finish();
        return;
      }
      controls.setProgress(search.attempts / search.maxAttempts);
      requestAnimationFrame(pump);
    };
    requestAnimationFrame(pump);
  }

  /** What to say when the maze on show is not quite the one asked for. */
  function nearestNote(ruling: Ruling, maze: InterchangeMaze): string {
    const got: string[] = [];
    if (maze.stations.length !== stations) got.push(`${maze.stations.length} stations`);
    if (maze.folds !== folds) got.push(`${maze.folds} folds on the way`);
    if (maze.offRoute < 1) got.push('no station off the way');
    if (!maze.covered) got.push('some cells nowhere walkable');
    if (unwalked(maze, ruling.mustWalk) > 0) {
      got.push(`not walked in both the ${ruling.object.mustWalk.join(' and the ')}`);
    }
    return `Nearest found: ${got.join(', ') || 'not quite that'}. Shuffle for another seed.`;
  }

  controls.onPose(index => {
    if (!build) return;
    // Asked for a shape: the answer stops playing, since it would fold the
    // object away from what was asked for a moment later.
    if (controls.isShowingSolution()) {
      controls.setShowingSolution(false);
      scene.playRoute(null);
    }
    poseIndex = index;
    scene.setPose(build.ruling.world.lines[index]!, { animate: true });
  });

  controls.onObject(id => {
    const next = interchangeObject(id);
    if (next.id === object.id) return;
    object = next;
    // What was asked of the last object, brought within what this one offers.
    ({ cells, stations, folds } = clampInterchangeParams(currentParams()));
    showObject();
    rebuild(false);
  });

  controls.onRuling(next => {
    if (next === cells) return;
    cells = next;
    rebuild(true);
  });

  controls.onStations(next => {
    if (next === stations) return;
    stations = next;
    // Fewer stations may allow fewer folds: the slider is brought within them.
    folds = Math.min(folds, foldCeiling(object, stations));
    controls.setBounds(object.minStations, object.minFolds, foldCeiling(object, stations));
    controls.setFolds(folds);
    rebuild(true);
  });

  controls.onFolds(next => {
    if (next === folds) return;
    folds = next;
    rebuild(true);
  });

  controls.onSeed(next => {
    if (next === seed) return;
    seed = next;
    rebuild(true);
  });

  controls.onAction('shuffle-seed', () => {
    seed = randomSeed();
    rebuild(true);
  });

  controls.onAction('shuffle-all', () => {
    object = INTERCHANGE_OBJECTS[Math.floor(Math.random() * INTERCHANGE_OBJECTS.length)] ?? object;
    const offered = object.rulings;
    cells = offered[Math.floor(Math.random() * offered.length)] ?? cells;
    // Within what is found at once at any ruling: the far ends of both
    // sliders are for a visitor who asks, not for a shuffle.
    stations = object.minStations + Math.floor(Math.random() * 6);
    folds = object.minFolds + Math.floor(Math.random() * (object.quickFolds - object.minFolds + 1));
    folds = Math.min(folds, foldCeiling(object, stations));
    seed = randomSeed();
    const style = SCENE_PRESETS[Math.floor(Math.random() * SCENE_PRESETS.length)];
    if (style) {
      controls.setStyle(style.id);
      scene.setPreset(style.id);
    }
    showObject();
    rebuild(false);
  });

  controls.onAction('solution', () => {
    if (build) scene.playRoute(controls.isShowingSolution() ? build.legs : null);
    syncUrl();
  });

  controls.onAction('style', () => {
    scene.setPreset(controls.style());
    syncUrl();
  });

  controls.onAction('auto-rotate', () => {
    scene.setAutoRotate(controls.isAutoRotating());
    syncUrl();
  });

  // The pattern is a sheet a piece and takes a moment to draw, so the button
  // says so before the work starts rather than after it.
  controls.onAction('export-pdf', () => {
    if (!build) return;
    const { ruling, maze, asked } = build;
    controls.setExportBusy(true);
    setTimeout(() => {
      try {
        const url = window.location.origin + window.location.pathname
          + encodeInterchangeMaze({ object: ruling.object.id, cells: ruling.mech.cellsPerFace, ...asked });
        const { object: of } = ruling;
        const plan = exportInterchangePDF(
          ruling.mech, ruling.world, maze, asked, { url, symbols: of.symbols, mustWalk: of.mustWalk },
        );
        controls.showToast(
          `${plan.sheets.length} sheets — ${ruling.mech.pieceCount} ${of.piece}s `
          + `${plan.edgeMm.toFixed(0)} mm on a side`,
        );
      } catch (error) {
        controls.showToast(`Export failed: ${(error as Error).message}`);
      } finally {
        controls.setExportBusy(false);
      }
    }, 0);
  });

  controls.onAction('copy-url', () => {
    const url = window.location.origin + window.location.pathname
      + encodeInterchangeParams(currentParams());
    navigator.clipboard.writeText(url).then(
      () => controls.showToast('URL copied'),
      () => controls.showToast('Could not copy the URL'),
    );
  });

  // The scene speaks in the mechanism's states; the panel in the shapes that
  // are walked in. A fold only ever lands on one of those.
  scene.onArrive(state => {
    if (!build) return;
    const index = build.ruling.world.lines.indexOf(state);
    if (index < 0) return;
    poseIndex = index;
    controls.setPose(index);
    refreshMetrics();
    syncUrl();
  });

  window.addEventListener('resize', () => scene.resize());
  controls.setObjects(INTERCHANGE_OBJECTS, object.id);
  showObject();
  rebuild(true);
}
