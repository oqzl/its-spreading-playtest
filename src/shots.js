// Staged scenes for screenshots: ?scene=cover|play|win|lose&seed=N rebuilds a frozen
// mid-game state deterministically from the same generator a real game uses, paints it
// twice and sets window.__shotReady. The cover is the mid-game moment the brief asks for:
// both pictures, found markers, several unfound, the counter and the telegraph frame.

import { WAVES } from './config.js';
import { createRandom } from './random.js';
import { buildScene, entityById } from './scene.js';
import { generateQueue, sceneWithDifferences } from './diffs.js';
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_WIN } from './render.js';

const TOTAL = WAVES.reduce((n, w) => n + w.spawns, 0);

function anchor(scene, diff) {
  const e = entityById(scene, diff.slotId);
  return { x: e.x, y: e.y };
}

function assemble(seed, spawnedCount, foundCount, screen) {
  const random = createRandom(seed * 7919 + 13);
  const base = buildScene(random);
  const queue = generateQueue(random, base, TOTAL, WAVES[0].spawns);
  const spawned = queue.slice(0, spawnedCount);
  const found = spawned.slice(0, foundCount);
  const active = spawned.slice(foundCount);
  const right = sceneWithDifferences(base, spawned);
  return {
    base,
    right,
    view: {
      screen,
      wave: spawnedCount <= WAVES[0].spawns ? 1 : spawnedCount <= WAVES[0].spawns + WAVES[1].spawns ? 2 : 3,
      unfound: active.length,
      foundCount: found.length,
      score: found.length * 110 + 20,
      combo: 2,
      bestCombo: 4,
      nextIn: 1.2,
      nextQuadrant: (queue[spawnedCount] ?? queue[0]).quadrant,
      hasNext: screen === SCREEN_PLAY,
      hintT: 0,
      hintQuadrant: -1,
      missT: 0,
      missPanel: 0,
      missPoint: { x: 0, y: 0 },
      waveBannerT: 0,
      time: 2.4,
      pointer: { inside: false, panel: 0, x: 0, y: 0 },
      markers: found.map((d) => ({ left: anchor(base, d), right: anchor(right, d) })),
      unfoundPoints: active.map((d) => anchor(right, d)),
    },
  };
}

/** The staged state for a screenshot name, or null for an unknown name. */
export function stageShot(name, seed) {
  if (name === 'cover') return assemble(seed, 11, 5, SCREEN_PLAY);
  if (name === 'play') {
    const s = assemble(seed, 3, 1, SCREEN_PLAY);
    s.view.nextIn = 5.2;
    s.view.wave = 1;
    return s;
  }
  if (name === 'win') {
    const s = assemble(seed, TOTAL, TOTAL, SCREEN_WIN);
    s.view.markers = s.view.markers.slice(0, 9);
    s.view.hasNext = false;
    return s;
  }
  if (name === 'lose') {
    const s = assemble(seed, 10, 3, SCREEN_LOSE);
    s.view.hasNext = false;
    return s;
  }
  return null;
}
