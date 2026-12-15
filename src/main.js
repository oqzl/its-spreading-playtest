// IT'S SPREADING: boot and the one loop. The right picture of a night market is a fake,
// and a new difference spreads into it every few seconds — the quadrant it will land in
// glitches first (the telegraph), NEXT IN counts it down, and seven unfound differences
// lose the market. Clear all three waves to win.
//
// ?seed=N fixes the market and the spawn queue. ?scene=cover|play|win|lose (with &seed=N)
// stages a frozen scene for screenshots instead of running the loop. ?auto=1 starts play
// at once (used by the automated play-through check).

import { FIND_GRACE_SECONDS, FIND_RADIUS, HINT_COST_SECONDS, MAX_UNFOUND, PANEL, TELEGRAPH_SECONDS, WAVES } from './config.js';
import { createRandom } from './random.js';
import { buildScene, cloneScene, entityById } from './scene.js';
import { applyDifference, generateQueue } from './diffs.js';
import { createRenderer, paintScene, SCREEN_LOSE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const TOTAL = WAVES.reduce((n, w) => n + w.spawns, 0);
const params = new URLSearchParams(window.location.search);
const sceneName = params.get('scene') ?? params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function waveOf(spawnIndex) {
  let edge = 0;
  for (let i = 0; i < WAVES.length; i += 1) {
    edge += WAVES[i].spawns;
    if (spawnIndex < edge) return i;
  }
  return WAVES.length - 1;
}

function anchor(scene, diff) {
  const e = entityById(scene, diff.slotId);
  return e ? { x: e.x, y: e.y } : { x: 0, y: 0 };
}

const game = {
  screen: SCREEN_TITLE,
  base: null,
  right: null,
  queue: [],
  spawnIndex: 0,
  active: [],
  found: [],
  score: 0,
  combo: 0,
  bestCombo: 0,
  timer: WAVES[0].interval,
  hintT: 0,
  hintQuadrant: -1,
  missT: 0,
  missPanel: 0,
  missPoint: { x: 0, y: 0 },
  waveBannerT: 0,
  time: 0,
  lastTickSecond: -1,
  pointer: { inside: false, panel: 0, x: 0, y: 0 },
};

function announce(message) { status.textContent = message; }

function startGame() {
  const random = createRandom(seed * 7919 + 13);
  game.base = buildScene(random);
  game.queue = generateQueue(random, game.base, TOTAL, WAVES[0].spawns);
  game.right = cloneScene(game.base);
  game.spawnIndex = 0;
  game.active = [];
  game.found = [];
  game.score = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.timer = 2.2; // the first difference lands quickly, so the first ten seconds teach the loop
  game.hintT = 0;
  game.waveBannerT = 1.6;
  game.screen = SCREEN_PLAY;
  renderer.setScenes(paintScene(game.base), paintScene(game.right));
  announce('Playing. Differences are spreading into the right picture.');
}

function spawnNext() {
  const diff = game.queue[game.spawnIndex];
  if (!diff) return;
  const before = waveOf(game.spawnIndex);
  applyDifference(game.right, diff);
  game.active.push(diff);
  game.spawnIndex += 1;
  renderer.setRight(paintScene(game.right));
  sfx.spawn();
  if (game.spawnIndex < TOTAL) {
    game.timer = WAVES[waveOf(game.spawnIndex)].interval;
    if (waveOf(game.spawnIndex) !== before) { game.waveBannerT = 1.6; sfx.wave(); }
  }
  if (game.active.length >= MAX_UNFOUND) {
    game.screen = SCREEN_LOSE;
    sfx.lose();
    announce(`Game over. ${MAX_UNFOUND} differences piled up.`);
  }
}

function tryFind(panel, x, y) {
  const scene = panel === 1 ? game.right : game.base;
  let best = null;
  let bestDist = FIND_RADIUS;
  for (const diff of game.active) {
    const p = anchor(scene, diff);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= bestDist) { best = diff; bestDist = d; }
  }
  if (best) {
    game.active = game.active.filter((d) => d !== best);
    game.found.push(best);
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    game.score += 100 + (game.combo - 1) * 25;
    if (game.spawnIndex < TOTAL) game.timer += FIND_GRACE_SECONDS;
    sfx.find();
    announce(`Found. ${game.active.length} unfound.`);
    if (game.spawnIndex >= TOTAL && game.active.length === 0) {
      game.screen = SCREEN_WIN;
      sfx.win();
      announce(`Market saved. Score ${game.score}.`);
    }
  } else {
    game.combo = 0;
    game.missT = 0.45;
    game.missPanel = panel;
    game.missPoint = { x, y };
    sfx.miss();
  }
}

function useHint() {
  if (game.screen !== SCREEN_PLAY || game.active.length === 0) return;
  const oldest = game.active[0];
  game.hintQuadrant = oldest.quadrant;
  game.hintT = 1.6;
  if (game.spawnIndex < TOTAL) game.timer = Math.max(0.35, game.timer - HINT_COST_SECONDS);
  sfx.hint();
  announce('Hint shown. The next difference comes sooner.');
}

function view() {
  const next = game.queue[game.spawnIndex];
  return {
    screen: game.screen,
    wave: waveOf(Math.min(game.spawnIndex, TOTAL - 1)) + 1,
    unfound: game.active.length,
    foundCount: game.found.length,
    score: game.score,
    combo: game.combo,
    bestCombo: game.bestCombo,
    nextIn: game.timer,
    nextQuadrant: next ? next.quadrant : 0,
    hasNext: game.spawnIndex < TOTAL,
    hintT: game.hintT,
    hintQuadrant: game.hintQuadrant,
    missT: game.missT,
    missPanel: game.missPanel,
    missPoint: game.missPoint,
    waveBannerT: game.waveBannerT,
    time: game.time,
    pointer: game.pointer,
    markers: game.found.map((d) => ({ left: anchor(game.base, d), right: anchor(game.right, d) })),
    unfoundPoints: game.active.map((d) => anchor(game.right, d)),
  };
}

function update(dt) {
  game.time += dt;
  if (game.hintT > 0) game.hintT -= dt;
  if (game.missT > 0) game.missT -= dt;
  if (game.waveBannerT > 0) game.waveBannerT -= dt;
  if (game.screen !== SCREEN_PLAY) return;
  if (game.spawnIndex < TOTAL) {
    game.timer -= dt;
    const whole = Math.ceil(game.timer);
    if (game.timer <= TELEGRAPH_SECONDS && whole !== game.lastTickSecond) {
      game.lastTickSecond = whole;
      sfx.telegraph();
    }
    if (game.timer <= 0) spawnNext();
  }
}

// ---- input ------------------------------------------------------------------

canvas.addEventListener('pointerdown', (event) => {
  sfx.unlock();
  const f = renderer.fieldPoint(event.clientX, event.clientY);
  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_WIN || game.screen === SCREEN_LOSE) {
    startGame();
    return;
  }
  if (game.screen !== SCREEN_PLAY) return;
  const at = renderer.locate(f.x, f.y);
  if (at) tryFind(at.panel, at.x, at.y);
});

canvas.addEventListener('pointermove', (event) => {
  const f = renderer.fieldPoint(event.clientX, event.clientY);
  const at = renderer.locate(f.x, f.y);
  if (at) game.pointer = { inside: true, panel: at.panel, x: at.x, y: at.y };
  else game.pointer.inside = false;
});
canvas.addEventListener('pointerleave', () => { game.pointer.inside = false; });

window.addEventListener('keydown', (event) => {
  sfx.unlock();
  if (event.code === 'Space' || event.code === 'Enter') {
    if (game.screen === SCREEN_TITLE || game.screen === SCREEN_WIN || game.screen === SCREEN_LOSE) startGame();
    else if (game.screen === SCREEN_PAUSED) game.screen = SCREEN_PLAY;
    event.preventDefault();
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (game.screen === SCREEN_PLAY) { game.screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (game.screen === SCREEN_PAUSED) { game.screen = SCREEN_PLAY; announce('Playing.'); }
  } else if (event.code === 'KeyH') useHint();
  else if (event.code === 'KeyM') announce(sfx.toggleMute() ? 'Muted.' : 'Sound on.');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.screen === SCREEN_PLAY) game.screen = SCREEN_PAUSED;
});

// A hook for the automated play-through: it reports the live state and where the active
// differences sit in field coordinates, so a driver can click them like a player would.
window.__game = {
  snapshot() {
    return {
      screen: game.screen,
      unfound: game.active.length,
      found: game.found.length,
      spawned: game.spawnIndex,
      score: game.score,
      wave: waveOf(Math.min(game.spawnIndex, TOTAL - 1)) + 1,
    };
  },
  activePoints() {
    return game.active.map((d) => {
      const p = anchor(game.right, d);
      return { x: PANEL.rightX + p.x, y: PANEL.y + p.y };
    });
  },
  start() { startGame(); },
};

// ---- boot -------------------------------------------------------------------

function runShot(name) {
  const staged = stageShot(name, seed);
  if (!staged) return false;
  game.base = staged.base;
  game.right = staged.right;
  renderer.setScenes(paintScene(staged.base), paintScene(staged.right));
  let painted = 0;
  function paint() {
    renderer.draw({ ...staged.view, pointer: game.pointer });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return true;
}

function runGame() {
  // A neutral market behind the title panel.
  const random = createRandom(seed * 7919 + 13);
  game.base = buildScene(random);
  game.right = cloneScene(game.base);
  renderer.setScenes(paintScene(game.base), paintScene(game.right));
  if (params.get('auto') === '1') startGame();
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    renderer.draw(view());
  }
  announce("IT'S SPREADING. Click or press Space to start.");
  requestAnimationFrame(frame);
}

if (sceneName) { if (!runShot(sceneName)) runGame(); }
else runGame();
