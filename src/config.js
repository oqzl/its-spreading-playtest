// Every tuning number and colour of IT'S SPREADING in one place. The playfield is a fixed
// 1280x720 logical area; each picture panel is 600x560 inside it, and every rule below is
// written against panel-local coordinates so the two panels can share one scene model.

export const FIELD = { width: 1280, height: 720 };

/** Where the two panels sit in the field, and the panel's own size. */
export const PANEL = { width: 600, height: 560, leftX: 20, rightX: 660, y: 84 };

/** The HUD strip above the panels and the help strip below them. */
export const HUD = { height: 84, helpY: 656 };

/** Unfound differences that end the game when they pile up. */
export const MAX_UNFOUND = 7;

/** A find pushes the next spawn this many seconds later; a hint pulls it this many sooner. */
export const FIND_GRACE_SECONDS = 2.0;
export const HINT_COST_SECONDS = 2.0;

/** The glitch telegraph on the next spawn's quadrant runs for this long before it lands. */
export const TELEGRAPH_SECONDS = 1.6;

/** Clicks this close (panel pixels) to a difference's anchor count as finding it. */
export const FIND_RADIUS = 36;

/** The three waves: how many differences spawn, and the seconds between spawns. */
export const WAVES = [
  { spawns: 8, interval: 8.0 },
  { spawns: 10, interval: 5.0 },
  { spawns: 12, interval: 3.5 },
];

/** Colours a mutable slot can wear; a colour difference steps to another entry. */
export const SLOT_COLORS = ['#e5534b', '#f28c28', '#f2c94c', '#3fae6a', '#3f8fbf', '#8a5fc0', '#e56aa0', '#e8e3d5'];

export const PALETTE = {
  backdrop: '#0d0f16',
  skyTop: '#131a2e',
  skyBottom: '#2a2138',
  ground: '#241c26',
  groundLine: '#3a2c33',
  wood: '#5a4030',
  woodDark: '#3c2a20',
  paper: '#f4e8c8',
  ink: '#2b2118',
  text: '#f2ead8',
  muted: '#9a92a8',
  danger: '#ff5147',
  good: '#7be382',
  gold: '#f2c94c',
  marker: '#7be382',
  markerFound: '#ffd94d',
  telegraph: '#ff5147',
};

export const FONT = '"Hiragino Kaku Gothic ProN", "Yu Gothic", system-ui, sans-serif';

/** Sign boards cycle through these words; a text difference swaps one for another. */
export const SIGN_WORDS = ['団子', '焼芋', '祭', '夜市', '甘酒', '焼鳥', '灯籠', '綿菓子'];
