// Differences as data. The generator picks slots and kinds from the seeded stream and
// writes difference records; applyDifference folds one record into a cloned scene; and
// computeActualDiffs re-derives the difference list by comparing two scenes field by
// field. Generator and verifier share nothing but the scene data, so when the verifier
// says the answer list equals the drawn difference over 500 seeds, it means it.
//
// The six kinds: color (another SLOT_COLORS entry), remove (present -> false), add (an
// addOnly entity appears), move (x and y both shift), flip (mirrored) and text (a sign
// board shows another word).

import { SIGN_WORDS, SLOT_COLORS } from './config.js';
import { cloneScene, entityById, quadrantOf } from './scene.js';
import { pick, randInt, shuffled } from './random.js';

export const KIND_COLOR = 'color';
export const KIND_REMOVE = 'remove';
export const KIND_ADD = 'add';
export const KIND_MOVE = 'move';
export const KIND_FLIP = 'flip';
export const KIND_TEXT = 'text';

const MOVE_KINDS = new Set(['lantern', 'item', 'pot', 'crate', 'star', 'flag', 'cat', 'balloon']);
const FLIP_KINDS = new Set(['lantern', 'item', 'flag', 'cat']);

/** The kinds a slot can take, by its kind and whether it starts present. */
export function kindsFor(entity) {
  if (entity.addOnly) return [KIND_ADD];
  const kinds = [KIND_COLOR, KIND_REMOVE];
  if (MOVE_KINDS.has(entity.kind)) kinds.push(KIND_MOVE);
  if (FLIP_KINDS.has(entity.kind)) kinds.push(KIND_FLIP);
  if (entity.kind === 'sign') kinds.push(KIND_TEXT);
  return kinds;
}

/** The scene fields a kind changes; the verifier expects exactly these to differ. */
export function fieldsFor(kind) {
  if (kind === KIND_COLOR) return ['color'];
  if (kind === KIND_REMOVE || kind === KIND_ADD) return ['present'];
  if (kind === KIND_MOVE) return ['x', 'y'];
  if (kind === KIND_FLIP) return ['flip'];
  if (kind === KIND_TEXT) return ['text'];
  return [];
}

function makeDifference(random, entity, subtle) {
  const kind = pick(random, kindsFor(entity));
  const diff = { slotId: entity.id, kind, quadrant: quadrantOf(entity.x, entity.y) };
  if (kind === KIND_COLOR) {
    // Early waves jump anywhere in the palette; later waves step to a neighbour colour.
    let to = randInt(random, SLOT_COLORS.length);
    if (subtle) to = (entity.color + (random() < 0.5 ? 1 : SLOT_COLORS.length - 1)) % SLOT_COLORS.length;
    if (to === entity.color) to = (to + 3) % SLOT_COLORS.length;
    diff.to = to;
  } else if (kind === KIND_MOVE) {
    const step = subtle ? 16 : 26;
    diff.dx = (random() < 0.5 ? -step : step);
    diff.dy = (random() < 0.5 ? -step : step);
    // Keep the moved slot inside the panel: reflect the shift at the edges.
    if (entity.x + diff.dx < 24 || entity.x + diff.dx > 576) diff.dx = -diff.dx;
    if (entity.y + diff.dy < 24 || entity.y + diff.dy > 536) diff.dy = -diff.dy;
    diff.quadrant = quadrantOf(entity.x + diff.dx, entity.y + diff.dy);
  } else if (kind === KIND_TEXT) {
    let to = randInt(random, SIGN_WORDS.length);
    if (to === entity.text) to = (to + 1) % SIGN_WORDS.length;
    diff.to = to;
  }
  return diff;
}

/**
 * The spawn queue for one game: `count` difference records on distinct slots, in spawn
 * order. The first `earlyCount` are drawn bold, the rest subtle. Deterministic per seed.
 */
export function generateQueue(random, scene, count, earlyCount) {
  const order = shuffled(random, scene);
  const queue = [];
  for (const entity of order) {
    if (queue.length >= count) break;
    queue.push(makeDifference(random, entity, queue.length >= earlyCount));
  }
  return queue;
}

/** Fold one difference record into a scene (mutates the scene it is given). */
export function applyDifference(scene, diff) {
  const e = entityById(scene, diff.slotId);
  if (!e) return;
  if (diff.kind === KIND_COLOR) e.color = diff.to;
  else if (diff.kind === KIND_REMOVE) e.present = false;
  else if (diff.kind === KIND_ADD) e.present = true;
  else if (diff.kind === KIND_MOVE) { e.x += diff.dx; e.y += diff.dy; }
  else if (diff.kind === KIND_FLIP) e.flip = !e.flip;
  else if (diff.kind === KIND_TEXT) e.text = diff.to;
}

/** A right-hand scene: a clone of the base with every record applied. */
export function sceneWithDifferences(base, diffs) {
  const right = cloneScene(base);
  for (const diff of diffs) applyDifference(right, diff);
  return right;
}

const COMPARED_FIELDS = ['present', 'color', 'text', 'flip', 'x', 'y'];

/**
 * Re-derive the differences between two scenes by comparing every field of every entity.
 * Returns one record per changed entity: { slotId, fields } with fields in fixed order.
 */
export function computeActualDiffs(base, right) {
  const out = [];
  for (const b of base) {
    const r = entityById(right, b.id);
    if (!r) { out.push({ slotId: b.id, fields: ['missing'] }); continue; }
    const fields = COMPARED_FIELDS.filter((f) => b[f] !== r[f]);
    if (fields.length > 0) out.push({ slotId: b.id, fields });
  }
  return out;
}
