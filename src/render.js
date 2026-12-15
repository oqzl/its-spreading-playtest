// Drawing only. paintScene paints one picture (base or right) into a 600x560 offscreen
// canvas from scene data alone; the renderer then composes a frame from the two offscreens
// plus the HUD, markers, telegraph glitch, hint flash and loupe. Scenes are repainted only
// when a difference lands, never per frame.

import { FIELD, FONT, HUD, MAX_UNFOUND, PANEL, PALETTE, SIGN_WORDS, SLOT_COLORS, TELEGRAPH_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// ---- one entity -----------------------------------------------------------

function drawEntity(ctx, e) {
  const c = SLOT_COLORS[e.color] ?? PALETTE.gold;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === 'moon') {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d2440';
    ctx.beginPath(); ctx.arc(11, -7, 23, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'star') {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.quadraticCurveTo(2, -2, 10, 0); ctx.quadraticCurveTo(2, 2, 0, 10);
    ctx.quadraticCurveTo(-2, 2, -10, 0); ctx.quadraticCurveTo(-2, -2, 0, -10);
    ctx.fill();
  } else if (e.kind === 'lantern') {
    ctx.fillStyle = shade(c, 0.55);
    ctx.fillRect(-9, -25, 18, 6); ctx.fillRect(-9, 19, 18, 6);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,20,10,0.35)'; ctx.lineWidth = 1.5;
    for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(dx, -19); ctx.lineTo(dx, 19); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    ctx.beginPath(); ctx.ellipse(e.flip ? -6 : 6, -4, 4.5, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(e.flip ? -5 : 5, 25); ctx.lineTo(e.flip ? -5 : 5, 36); ctx.stroke();
    ctx.fillStyle = PALETTE.danger; ctx.fillRect((e.flip ? -5 : 5) - 3, 36, 6, 9);
  } else if (e.kind === 'flag') {
    ctx.strokeStyle = PALETTE.wood; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, -8); ctx.stroke();
    ctx.fillStyle = c;
    const dir = e.flip ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(dir * 34, 2); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
  } else if (e.kind === 'awning') {
    const w = 188; const h = 36;
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i % 2 ? PALETTE.paper : c;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + (w / 6) * i, -h / 2);
      ctx.lineTo(-w / 2 + (w / 6) * (i + 1), -h / 2);
      ctx.lineTo(-w / 2 + (w / 6) * (i + 1) - 6, h / 2);
      ctx.lineTo(-w / 2 + (w / 6) * i - 6, h / 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-w / 2, h / 2 - 4, w, 4);
  } else if (e.kind === 'sign') {
    ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, -44); ctx.lineTo(-24, -22); ctx.moveTo(24, -44); ctx.lineTo(24, -22); ctx.stroke();
    roundRect(ctx, -42, -23, 84, 46, 6);
    ctx.fillStyle = shade(c, 0.8); ctx.fill();
    ctx.strokeStyle = PALETTE.paper; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = PALETTE.paper;
    ctx.font = `bold 21px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(SIGN_WORDS[e.text] ?? '', 0, 1);
  } else if (e.kind === 'item') {
    drawItem(ctx, e, c);
  } else if (e.kind === 'pot') {
    ctx.fillStyle = shade(c, 0.85);
    ctx.beginPath(); ctx.ellipse(0, 6, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(c, 0.6); ctx.fillRect(-13, -14, 26, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-6, 0, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'crate') {
    ctx.fillStyle = PALETTE.wood; ctx.fillRect(-23, -15, 46, 30);
    ctx.fillStyle = c; ctx.fillRect(-23, -5, 46, 9);
    ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 2; ctx.strokeRect(-23, -15, 46, 30);
  } else if (e.kind === 'cat') {
    ctx.fillStyle = '#23232e';
    ctx.beginPath(); ctx.ellipse(0, 6, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e.flip ? -11 : 11, -4, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo((e.flip ? -11 : 11) - 7, -10); ctx.lineTo((e.flip ? -11 : 11) - 4, -18); ctx.lineTo((e.flip ? -11 : 11) - 1, -10);
    ctx.moveTo((e.flip ? -11 : 11) + 1, -10); ctx.lineTo((e.flip ? -11 : 11) + 4, -18); ctx.lineTo((e.flip ? -11 : 11) + 7, -10);
    ctx.fill();
    ctx.strokeStyle = '#23232e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(e.flip ? 15 : -15, 10); ctx.quadraticCurveTo(e.flip ? 26 : -26, 2, e.flip ? 24 : -24, -8); ctx.stroke();
    ctx.fillStyle = c; ctx.fillRect((e.flip ? -11 : 11) - 5, 0, 10, 4);
  } else if (e.kind === 'balloon') {
    ctx.strokeStyle = 'rgba(240,240,240,0.6)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(5, 30, 0, 44); ctx.stroke();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.ellipse(-5, -6, 4.5, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawItem(ctx, e, c) {
  if (e.sub === 'dango') {
    ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, -26); ctx.stroke();
    const cols = [c, '#f6d8e0', '#bfe3b0'];
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.arc(0, -16 + i * 15, 9.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (e.sub === 'bottle') {
    ctx.fillStyle = c;
    roundRect(ctx, -9, -6, 18, 28, 4); ctx.fill();
    ctx.fillRect(-4, -20, 8, 15);
    ctx.fillStyle = PALETTE.paper; ctx.fillRect(-9, 2, 18, 9);
  } else if (e.sub === 'fan') {
    const dir = e.flip ? -1 : 1;
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(0, 12);
    ctx.arc(0, 12, 25, Math.PI * 1.12, Math.PI * 1.88);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,0.4)'; ctx.lineWidth = 1.5;
    for (const a of [1.3, 1.5, 1.7]) {
      ctx.beginPath(); ctx.moveTo(0, 12);
      ctx.lineTo(Math.cos(a * Math.PI) * 25, 12 + Math.sin(a * Math.PI) * 25); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = PALETTE.woodDark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, 27); ctx.stroke();
  } else if (e.sub === 'mask') {
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(e.flip ? -6 : 6, -3, 4.5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(e.flip ? 6 : -6, -3, 4.5, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 3, 7, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (e.sub === 'fish') {
    const dir = e.flip ? -1 : 1;
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-dir * 18, 0); ctx.lineTo(-dir * 30, -9); ctx.lineTo(-dir * 30, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#14141c';
    ctx.beginPath(); ctx.arc(dir * 12, -2, 2.4, 0, Math.PI * 2); ctx.fill();
  } else {
    // corn
    ctx.fillStyle = c;
    roundRect(ctx, -8, -20, 16, 38, 8); ctx.fill();
    ctx.fillStyle = 'rgba(120,70,0,0.35)';
    for (let r = 0; r < 4; r += 1) for (let q = 0; q < 2; q += 1) ctx.fillRect(-5 + q * 7, -15 + r * 9, 3.5, 3.5);
    ctx.fillStyle = '#3fae6a';
    ctx.beginPath(); ctx.moveTo(-8, 18); ctx.lineTo(0, 6); ctx.lineTo(8, 18); ctx.closePath(); ctx.fill();
  }
}

// ---- fixed dressing + entities = one picture -------------------------------

function paintDressing(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.62, PALETTE.skyBottom);
  sky.addColorStop(0.621, PALETTE.ground);
  sky.addColorStop(1, PALETTE.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL.width, PANEL.height);
  ctx.strokeStyle = PALETTE.groundLine; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 348); ctx.lineTo(PANEL.width, 348); ctx.stroke();
  // Lantern strings: two gentle catenary wires.
  ctx.strokeStyle = 'rgba(10,10,16,0.8)'; ctx.lineWidth = 2;
  for (const [y, sag] of [[88, 20], [156, 16]]) {
    ctx.beginPath(); ctx.moveTo(0, y - 8);
    ctx.quadraticCurveTo(PANEL.width / 2, y + sag, PANEL.width, y - 8); ctx.stroke();
  }
  // Stall frames: posts, roofs' backs and counters for the three stalls.
  for (let s = 0; s < 3; s += 1) {
    const sx = 16 + s * 192;
    ctx.fillStyle = PALETTE.woodDark;
    ctx.fillRect(sx + 4, 262, 8, 190); ctx.fillRect(sx + 172, 262, 8, 190);
    ctx.fillStyle = PALETTE.wood;
    ctx.fillRect(sx, 424, 184, 14);
    ctx.fillStyle = shade(PALETTE.wood, 0.8);
    ctx.fillRect(sx, 438, 184, 52);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(sx, 438, 184, 52);
  }
}

/** Paint a whole picture from scene data into a fresh 600x560 canvas. */
export function paintScene(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL.width;
  canvas.height = PANEL.height;
  const ctx = canvas.getContext('2d');
  paintDressing(ctx);
  for (const e of scene) if (e.present) drawEntity(ctx, e);
  return canvas;
}

// ---- the frame --------------------------------------------------------------

const QUADRANT_LABELS = ['TOP-LEFT', 'TOP-RIGHT', 'BOTTOM-LEFT', 'BOTTOM-RIGHT'];

function quadrantRect(q) {
  return { x: (q % 2) * (PANEL.width / 2), y: Math.floor(q / 2) * (PANEL.height / 2), w: PANEL.width / 2, h: PANEL.height / 2 };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let leftImage = null;
  let rightImage = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(value, x, y, size, color, align = 'left', weight = 'bold') {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function drawHud(v) {
    text("IT'S SPREADING", 20, 30, 30, PALETTE.text);
    text('the right picture is lying', 20, 60, 15, PALETTE.muted, 'left', 'normal');
    // The big remaining counter: unfound / limit.
    const danger = v.unfound >= MAX_UNFOUND - 2;
    text(`DIFFERENCES ${v.unfound}/${MAX_UNFOUND}`, 470, 42, 34, danger ? PALETTE.danger : PALETTE.text, 'center');
    text(`WAVE ${v.wave}/3`, 700, 42, 24, PALETTE.gold, 'center');
    if (v.screen === SCREEN_PLAY && v.hasNext) {
      const secs = Math.max(0, Math.ceil(v.nextIn));
      text(`NEXT IN ${secs}s`, 862, 42, 30, v.nextIn <= TELEGRAPH_SECONDS ? PALETTE.danger : PALETTE.text, 'center');
      text(`next: ${QUADRANT_LABELS[v.nextQuadrant]}`, 1078, 42, 18, PALETTE.muted, 'center');
    } else if (v.screen === SCREEN_PLAY) {
      text('CLEAR THE REST!', 880, 42, 28, PALETTE.good, 'center');
      text(`SCORE ${v.score}`, 1080, 42, 22, PALETTE.text, 'center');
    } else {
      text(`FOUND ${v.foundCount}`, 880, 42, 26, PALETTE.good, 'center');
      text(`SCORE ${v.score}`, 1080, 42, 26, PALETTE.text, 'center');
    }
    if (v.screen === SCREEN_PLAY) text(`SCORE ${v.score}`, 1260, 42, 20, PALETTE.muted, 'right');
  }

  function drawMarker(x, y, color, radius, t) {
    const pulse = 1 + 0.08 * Math.sin(t * 6);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, radius * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, radius * pulse + 3, 0, Math.PI * 2); ctx.stroke();
  }

  function drawPanel(originX, image, v, isRight) {
    ctx.save();
    ctx.translate(originX, PANEL.y);
    ctx.fillStyle = '#000';
    ctx.fillRect(-3, -3, PANEL.width + 6, PANEL.height + 6);
    if (image) ctx.drawImage(image, 0, 0);
    // Telegraph: the next quadrant glitches on the right picture before the difference lands.
    if (isRight && v.screen === SCREEN_PLAY && v.nextIn <= TELEGRAPH_SECONDS && image) {
      const r = quadrantRect(v.nextQuadrant);
      ctx.save();
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
      for (let i = 0; i < 7; i += 1) {
        const sy = r.y + ((v.time * 977 + i * 131) % r.h);
        const off = ((v.time * 613 + i * 57) % 17) - 8;
        ctx.drawImage(image, r.x, sy, r.w, 9, r.x + off, sy, r.w, 9);
      }
      ctx.globalAlpha = 0.16 + 0.1 * Math.sin(v.time * 30);
      ctx.fillStyle = PALETTE.telegraph;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.restore();
      ctx.strokeStyle = PALETTE.telegraph; ctx.lineWidth = 3;
      ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    }
    // Hint flash: the quadrant of the oldest unfound difference, on both pictures.
    if (v.hintT > 0 && v.hintQuadrant >= 0) {
      const r = quadrantRect(v.hintQuadrant);
      ctx.globalAlpha = Math.min(0.3, v.hintT * 0.3);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
      ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    }
    // Found markers on both pictures, at each picture's own anchor for that slot.
    for (const m of v.markers) {
      const p = isRight ? m.right : m.left;
      drawMarker(p.x, p.y, PALETTE.markerFound, 24, v.time);
    }
    // On a loss every unfound difference lights up on the right picture.
    if (v.screen === SCREEN_LOSE) {
      for (const p of v.unfoundPoints) drawMarker(p.x, p.y, PALETTE.danger, 26, v.time);
    }
    // A miss leaves a brief cross where the player clicked.
    if (v.missT > 0 && v.missPanel === (isRight ? 1 : 0)) {
      ctx.strokeStyle = PALETTE.danger; ctx.lineWidth = 4;
      const { x, y } = v.missPoint;
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y + 11);
      ctx.moveTo(x + 11, y - 11); ctx.lineTo(x - 11, y + 11);
      ctx.stroke();
    }
    ctx.restore();
    text(isRight ? 'RIGHT — the lying picture' : 'LEFT — the true market', originX + PANEL.width / 2, PANEL.y - 12, 15, PALETTE.muted, 'center', 'normal');
  }

  function drawLoupe(v) {
    if (v.screen !== SCREEN_PLAY || !v.pointer.inside) return;
    const image = v.pointer.panel === 1 ? rightImage : leftImage;
    if (!image) return;
    const px = v.pointer.x + (v.pointer.panel === 1 ? PANEL.rightX : PANEL.leftX);
    const py = v.pointer.y + PANEL.y;
    const R = 92; const ZOOM = 2;
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#000'; ctx.fillRect(px - R, py - R, R * 2, R * 2);
    const sw = (R * 2) / ZOOM;
    ctx.drawImage(image, v.pointer.x - sw / 2, v.pointer.y - sw / 2, sw, sw, px - R, py - R, R * 2, R * 2);
    ctx.restore();
    ctx.strokeStyle = PALETTE.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2); ctx.stroke();
    text('x2', px, py + R + 14, 13, PALETTE.muted, 'center', 'normal');
  }

  function drawPanelBox(title, lines, prompt, accent) {
    const w = 640; const h = 150 + lines.length * 34 + 60;
    const x = (FIELD.width - w) / 2; const y = (FIELD.height - h) / 2;
    ctx.fillStyle = 'rgba(8,9,14,0.68)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    roundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = '#1d2230'; ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 2.5; ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 42, accent, 'center');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 118 + i * 34, 20, PALETTE.text, 'center', 'normal'));
    text(prompt, FIELD.width / 2, y + h - 36, 21, PALETTE.gold, 'center');
  }

  /** Paint one frame from the view state main.js builds. */
  function draw(v) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawHud(v);
    drawPanel(PANEL.leftX, leftImage, v, false);
    drawPanel(PANEL.rightX, rightImage, v, true);
    drawLoupe(v);
    text('Click a difference in either picture  ·  H hint (next comes sooner)  ·  P pause  ·  M mute  ·  hover = x2 loupe', FIELD.width / 2, HUD.helpY + 22, 16, PALETTE.muted, 'center', 'normal');
    if (v.screen === SCREEN_TITLE) {
      drawPanelBox("IT'S SPREADING", [
        'The right market is a fake. A new difference spreads into it every few seconds.',
        'The glitch shows which quarter it will land in. NEXT IN counts it down.',
        `Let ${MAX_UNFOUND} pile up and the market is lost. Clear all 3 waves to win.`,
      ], 'Click or press Space to start', PALETTE.gold);
    } else if (v.screen === SCREEN_PAUSED) {
      drawPanelBox('PAUSED', ['The spreading will wait for you.'], 'Press P to resume', PALETTE.text);
    } else if (v.waveBannerT > 0 && v.screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(8,9,14,0.45)';
      ctx.fillRect(0, FIELD.height / 2 - 52, FIELD.width, 104);
      text(`WAVE ${v.wave}`, FIELD.width / 2, FIELD.height / 2, 52, PALETTE.gold, 'center');
    } else if (v.screen === SCREEN_WIN) {
      drawPanelBox('MARKET SAVED', [
        `You cleared all 3 waves.  Found ${v.foundCount} differences.`,
        `Score ${v.score}   ·   Best combo x${v.bestCombo}`,
      ], 'Click or press Space to play again', PALETTE.good);
    } else if (v.screen === SCREEN_LOSE) {
      drawPanelBox('IT SPREAD', [
        `${MAX_UNFOUND} differences piled up. The lit circles are the ones that got away.`,
        `Found ${v.foundCount}   ·   Score ${v.score}`,
      ], 'Click or press Space to try again', PALETTE.danger);
    }
  }

  return {
    draw,
    setScenes(left, right) { leftImage = left; rightImage = right; },
    setRight(image) { rightImage = image; },
    /** Field coordinates -> { panel, x, y } panel-local, or null outside both panels. */
    locate(fieldX, fieldY) {
      const y = fieldY - PANEL.y;
      if (y < 0 || y >= PANEL.height) return null;
      if (fieldX >= PANEL.leftX && fieldX < PANEL.leftX + PANEL.width) return { panel: 0, x: fieldX - PANEL.leftX, y };
      if (fieldX >= PANEL.rightX && fieldX < PANEL.rightX + PANEL.width) return { panel: 1, x: fieldX - PANEL.rightX, y };
      return null;
    },
    /** A browser event's client point -> field coordinates. */
    fieldPoint(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const ratio = canvas.width / rect.width;
      return { x: ((clientX - rect.left) * ratio - view.x) / view.scale, y: ((clientY - rect.top) * ratio - view.y) / view.scale };
    },
  };
}
