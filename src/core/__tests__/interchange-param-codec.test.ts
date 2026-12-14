import { describe, it, expect } from 'vitest';
import {
  DEFAULT_INTERCHANGE_PARAMS, INTERCHANGE_LIMITS, clampInterchangeParams,
  decodeInterchangeParams, encodeInterchangeMaze, encodeInterchangeParams, foldCeiling, nearestRuling,
} from '../../ui/interchange-param-codec.ts';
import { DEFAULT_INTERCHANGE_OBJECT, interchangeObject } from '../../ui/interchange-objects.ts';

const infinity = DEFAULT_INTERCHANGE_OBJECT;
const star = interchangeObject('star-cube');

describe('the interchange maze in a URL', () => {
  it('says nothing when nothing has changed', () => {
    expect(encodeInterchangeParams(DEFAULT_INTERCHANGE_PARAMS)).toBe('');
    expect(decodeInterchangeParams('')).toEqual(DEFAULT_INTERCHANGE_PARAMS);
  });

  it('round-trips what someone was looking at', () => {
    const params = clampInterchangeParams({
      ...DEFAULT_INTERCHANGE_PARAMS,
      cells: infinity.rulings.at(-1)!, stations: 9, folds: 4, seed: 8675309,
      pose: 3, showSolution: true, autoRotate: false, style: 'obsidian',
    });
    expect(decodeInterchangeParams(encodeInterchangeParams(params))).toEqual(params);
  });

  it('carries the two things the maze is asked for', () => {
    const encoded = encodeInterchangeParams({ ...DEFAULT_INTERCHANGE_PARAMS, stations: 7, folds: 3 });
    expect(encoded).toContain('stations=7');
    expect(encoded).toContain('folds=3');
  });

  it('brings a link back inside what the page offers', () => {
    const { maxStations, maxFolds, maxSeed } = INTERCHANGE_LIMITS;
    const { minStations, minFolds } = infinity;
    const wild = decodeInterchangeParams('?n=99&stations=500&folds=-3&seed=1e12&pose=-4');
    expect(infinity.rulings).toContain(wild.cells);
    expect(wild.stations).toBe(maxStations);
    expect(wild.folds).toBe(minFolds);
    expect(wild.seed).toBe(maxSeed);
    expect(wild.pose).toBe(0);
    expect(decodeInterchangeParams('?stations=0&folds=40').stations).toBe(minStations);
    expect(decodeInterchangeParams('?stations=0&folds=40').folds).toBe(maxFolds);
    expect(infinity.rulings).toContain(nearestRuling(infinity, 0));
    // A parameter that is there and empty names nothing.
    expect(decodeInterchangeParams('?seed=').seed).toBe(DEFAULT_INTERCHANGE_PARAMS.seed);
  });
});

describe('which object', () => {
  it('is left out for the infinity cube, so a link from before there was a choice opens the same maze', () => {
    expect(encodeInterchangeParams({ ...DEFAULT_INTERCHANGE_PARAMS, seed: 7 })).toBe('?seed=7');
    expect(decodeInterchangeParams('?seed=7').object).toBe(infinity.id);
  });

  it('round-trips the star cube', () => {
    const params = clampInterchangeParams({
      ...DEFAULT_INTERCHANGE_PARAMS, object: star.id, cells: 5, stations: 6, folds: 4, seed: 11,
    });
    const encoded = encodeInterchangeParams(params);
    expect(encoded).toContain('object=star-cube');
    expect(decodeInterchangeParams(encoded)).toEqual(params);
  });

  it('opens a link to an object the page does not have on the default', () => {
    expect(decodeInterchangeParams('?object=hex-ring&seed=3').object).toBe(infinity.id);
  });

  it("brings the ruling and both sliders within the star cube's own floors", () => {
    // A link made for the infinity cube, opened on the star cube.
    const opened = decodeInterchangeParams('?object=star-cube&n=10&stations=2&folds=1');
    expect(star.rulings).toContain(opened.cells);
    expect(opened.cells).toBe(Math.max(...star.rulings));
    expect(opened.stations).toBe(star.minStations);
    expect(opened.folds).toBe(star.minFolds);
    // The default folds are below its floor, so a bare link says how many.
    expect(decodeInterchangeParams('?object=star-cube').folds).toBe(star.minFolds);
  });

  it('offers no more folds than three stations allow on the star cube, and leaves the infinity cube as it was', () => {
    const { maxFolds } = INTERCHANGE_LIMITS;
    expect(foldCeiling(star, 3)).toBe(3);
    expect(foldCeiling(star, 4)).toBe(maxFolds);
    expect(decodeInterchangeParams('?object=star-cube&stations=3&folds=5').folds).toBe(3);
    expect(decodeInterchangeParams('?object=star-cube&stations=4&folds=5').folds).toBe(5);
    // A printed link names its maze by what it asked for: nothing of it is lowered.
    for (let stations = infinity.minStations; stations <= INTERCHANGE_LIMITS.maxStations; stations++) {
      expect(foldCeiling(infinity, stations)).toBe(maxFolds);
    }
    expect(decodeInterchangeParams('?stations=2&folds=5').folds).toBe(5);
  });
});

describe('the link a printed pattern carries', () => {
  const looking = clampInterchangeParams({
    ...DEFAULT_INTERCHANGE_PARAMS,
    cells: 3, stations: 7, folds: 3, seed: 5, pose: 2, showSolution: true,
    autoRotate: !DEFAULT_INTERCHANGE_PARAMS.autoRotate, style: 'obsidian',
  });

  it('names the maze: the object, the ruling, the stations, the folds and the seed', () => {
    const starLink = encodeInterchangeMaze({ ...looking, object: star.id });
    expect(decodeInterchangeParams(starLink).object).toBe(star.id);
    const opened = decodeInterchangeParams(encodeInterchangeMaze(looking));
    expect(opened.cells).toBe(looking.cells);
    expect(opened.stations).toBe(looking.stations);
    expect(opened.folds).toBe(looking.folds);
    expect(opened.seed).toBe(looking.seed);
  });

  it('carries nothing of how it was being looked at, least of all the answer playing', () => {
    const link = encodeInterchangeMaze(looking);
    expect(link).toBe('?n=3&stations=7&folds=3&seed=5');
    expect(decodeInterchangeParams(link).showSolution).toBe(DEFAULT_INTERCHANGE_PARAMS.showSolution);
    expect(encodeInterchangeParams(looking)).toContain('solution=1');
  });
});
