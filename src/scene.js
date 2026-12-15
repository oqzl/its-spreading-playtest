// The night market as data. A scene is a flat list of entities in panel-local coordinates
// (600x560); the left picture is the base scene and the right picture is the same list with
// difference records applied. The renderer draws nothing that is not in this list (the sky,
// the stall frames and the ground are fixed dressing painted under it), so the list of
// differences and the drawn difference can never drift apart: the verifier proves it.
//
// Every entity carries the same fields: id, kind, sub (item flavour), x, y, color (an index
// into SLOT_COLORS), text (an index into SIGN_WORDS, signs only), flip and present.
// Entities with addOnly start absent and exist so an "add" difference has somewhere to land.

import { SIGN_WORDS, SLOT_COLORS } from './config.js';
import { randInt } from './random.js';

let nextId = 0;

function entity(kind, x, y, options = {}) {
  const e = {
    id: nextId,
    kind,
    sub: options.sub ?? '',
    x,
    y,
    color: options.color ?? 0,
    text: options.text ?? -1,
    flip: options.flip ?? false,
    present: options.present ?? true,
    addOnly: options.addOnly ?? false,
  };
  nextId += 1;
  return e;
}

/** The quadrant of a panel point: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right. */
export function quadrantOf(x, y) {
  return (y >= 280 ? 2 : 0) + (x >= 300 ? 1 : 0);
}

/**
 * Build the base (left) scene for a seed. The layout is fixed so a player learns the market;
 * the colours and sign words come from the seeded stream, so each seed is a new market.
 */
export function buildScene(random) {
  nextId = 0;
  const list = [];
  const color = () => randInt(random, SLOT_COLORS.length);

  // Sky: the moon and a scatter of stars.
  list.push(entity('moon', 508, 52, { color: 2 }));
  const starSpots = [[36, 36], [120, 58], [205, 30], [288, 52], [368, 34], [448, 66], [556, 118], [70, 128]];
  for (const [x, y] of starSpots) list.push(entity('star', x, y, { color: random() < 0.5 ? 7 : 2 }));

  // Two strings of lanterns across the top.
  for (let i = 0; i < 6; i += 1) list.push(entity('lantern', 48 + i * 102, 104, { color: color(), flip: random() < 0.5 }));
  for (let i = 0; i < 5; i += 1) list.push(entity('lantern', 96 + i * 102, 172, { color: color(), flip: random() < 0.5 }));

  // Pennant flags on poles between the stalls.
  list.push(entity('flag', 200, 208, { color: color(), flip: false }));
  list.push(entity('flag', 396, 208, { color: color(), flip: true }));

  // Three stalls: an awning, a hanging sign and three goods on each counter.
  const itemSubs = ['dango', 'bottle', 'fan', 'mask', 'fish', 'corn'];
  for (let s = 0; s < 3; s += 1) {
    const sx = 16 + s * 192;
    list.push(entity('awning', sx + 92, 252, { color: color() }));
    list.push(entity('sign', sx + 92, 316, { color: color(), text: randInt(random, SIGN_WORDS.length) }));
    for (let k = 0; k < 3; k += 1) {
      list.push(entity('item', sx + 40 + k * 52, 448, { sub: itemSubs[(s * 3 + k) % itemSubs.length], color: color(), flip: random() < 0.5 }));
    }
  }

  // Ground dressing that can still change: pots and crates along the street.
  list.push(entity('pot', 52, 512, { color: color() }));
  list.push(entity('pot', 548, 516, { color: color() }));
  list.push(entity('crate', 300, 520, { color: color() }));
  list.push(entity('crate', 128, 528, { color: color() }));

  // Add-only entities: absent from the true market, present only when a difference adds them.
  list.push(entity('cat', 300, 224, { color: 1, present: false, addOnly: true }));
  list.push(entity('balloon', 566, 216, { color: 0, present: false, addOnly: true }));
  list.push(entity('lantern', 300, 138, { color: 4, present: false, addOnly: true }));

  return list;
}

/** A deep copy of a scene, so applying differences never touches the base list. */
export function cloneScene(scene) {
  return scene.map((e) => ({ ...e }));
}

/** The entity with this id, or undefined. */
export function entityById(scene, id) {
  return scene.find((e) => e.id === id);
}
