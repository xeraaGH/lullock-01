// Lullock's drawing: a soft dusk sky, a crescent moon dial, drifting fireflies,
// and the breathing ember. Low contrast on purpose — readable as it darkens,
// never bright, never flashing.

import { CONFIG } from './config.js';
import { wrapAngle } from './world.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
}

// Blend between the two nearest dusk steps so the dimming is smooth, never a jump.
// The blend eases toward the next step for a few seconds after each settle.
function duskBlend(world) {
  const steps = CONFIG.duskSteps;
  const from = steps[world.dusk];
  const to = steps[Math.min(world.dusk + 1, steps.length - 1)];
  const since = world.time - world.lastSettleAt;
  const t = world.dusk >= steps.length - 1 ? 0 : Math.min(1, Math.max(0, since / 4));
  const ease = t * t * (3 - 2 * t);
  return {
    top: mixHex(from.top, to.top, ease),
    bottom: mixHex(from.bottom, to.bottom, ease),
    horizon: mixHex(from.horizon, to.horizon, ease),
    stars: lerp(from.stars, to.stars, ease),
    moon: lerp(from.moon, to.moon, ease),
  };
}

function drawStars(ctx, world, dusk) {
  for (const star of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * star.speed + star.twinkle);
    ctx.globalAlpha = dusk.stars * tw * 0.9;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHills(ctx, dusk) {
  // Two soft hill ridges at the bottom, darker than the sky, framing the dial.
  ctx.fillStyle = dusk.bottom;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, 800);
  ctx.lineTo(0, 690);
  ctx.bezierCurveTo(220, 640, 420, 700, 640, 668);
  ctx.bezierCurveTo(860, 636, 1060, 700, 1280, 664);
  ctx.lineTo(1280, 800);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.moveTo(0, 800);
  ctx.lineTo(0, 740);
  ctx.bezierCurveTo(260, 700, 520, 752, 780, 724);
  ctx.bezierCurveTo(980, 706, 1140, 744, 1280, 726);
  ctx.lineTo(1280, 800);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx, world, dusk) {
  for (const fly of world.fireflies) {
    let x = fly.x + Math.sin(fly.phase * 0.9) * 26;
    let y = fly.y + Math.cos(fly.phase * 0.7) * 18;
    if (fly.gather >= 0) {
      const piece = world.pieces[fly.gather];
      const pa = world.pieceAngle(piece);
      const gx = CONFIG.dialCenter.x + Math.cos(pa) * CONFIG.dialRadius;
      const gy = CONFIG.dialCenter.y + Math.sin(pa) * CONFIG.dialRadius;
      const gt = fly.gatherT * fly.gatherT * (3 - 2 * fly.gatherT);
      x = lerp(x, gx + Math.sin(fly.phase * 1.6) * 26, gt);
      y = lerp(y, gy + Math.cos(fly.phase * 1.3) * 26, gt);
    }
    const glow = 0.35 + 0.3 * Math.sin(fly.phase * 2.2);
    ctx.globalAlpha = Math.max(0.12, glow) * (0.5 + dusk.stars * 0.5);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = Math.max(0.05, glow * 0.35) * (0.5 + dusk.stars * 0.5);
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSlot(ctx, world, slot, i) {
  const { x, y } = CONFIG.dialCenter;
  const sx = x + Math.cos(slot) * CONFIG.dialRadius;
  const sy = y + Math.sin(slot) * CONFIG.dialRadius;
  const piece = world.pieces[i];
  // The home slot: a faint dotted ring that fills softly once its star settles.
  ctx.strokeStyle = piece.settled ? '#ffe9a8' : 'rgba(232,236,255,0.45)';
  ctx.lineWidth = piece.settled ? 2 : 1.2;
  ctx.setLineDash([2, 6]);
  ctx.globalAlpha = piece.settled ? 0.95 : 0.6;
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (piece.settled) {
    ctx.globalAlpha = 0.25 + 0.15 * piece.settleGlow;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sx, sy, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, x, y, r, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const a2 = a + Math.PI / 5;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    const qx = x + Math.cos(a2) * r * 0.42;
    const qy = y + Math.sin(a2) * r * 0.42;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    ctx.lineTo(qx, qy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawDial(ctx, world, dusk) {
  const { x, y } = CONFIG.dialCenter;
  // The ring the dial turns on.
  ctx.strokeStyle = 'rgba(232,236,255,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, CONFIG.dialRadius, 0, Math.PI * 2);
  ctx.stroke();
  // The nearest star gets a soft guiding glow when it is almost home.
  const gap = world.nearestGap();
  if (world.phase === 'turning' && gap < 0.6) {
    ctx.globalAlpha = (0.6 - gap) * 0.5;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x, y, CONFIG.dialRadius + 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Home slots, then the riding star pieces, then the crescent moon at the hub.
  world.slots.forEach((slot, i) => drawSlot(ctx, world, slot, i));
  for (const piece of world.pieces) {
    const a = world.pieceAngle(piece);
    const px = x + Math.cos(a) * CONFIG.dialRadius;
    const py = y + Math.sin(a) * CONFIG.dialRadius;
    const settled = piece.settled;
    const r = settled ? 15 : 13;
    if (!settled) {
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#cdd6ff';
      ctx.beginPath();
      ctx.arc(px, py, r + 9, 0, Math.PI * 2);
      ctx.fill();
    }
    drawStar(ctx, px, py, r, settled ? '#ffe9a8' : '#dfe6ff', settled ? 0.95 : 0.9);
  }
  // Crescent moon hub, turning with the dial: a true crescent path, so the
  // sky behind it is never erased.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.dialAngle * 0.25);
  ctx.globalAlpha = dusk.moon;
  ctx.fillStyle = '#f4ead0';
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.arc(26, -14, 54, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawConstellation(ctx, world) {
  // Settled stars join into one slow constellation arc.
  const settled = world.pieces.filter((p) => p.settled);
  if (settled.length < 2) return;
  ctx.strokeStyle = 'rgba(255,233,168,0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  settled.forEach((piece, i) => {
    const a = world.pieceAngle(piece);
    const px = CONFIG.dialCenter.x + Math.cos(a) * CONFIG.dialRadius;
    const py = CONFIG.dialCenter.y + Math.sin(a) * CONFIG.dialRadius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
}

function drawText(ctx, world, dusk) {
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(240,238,255,${0.55 + dusk.stars * 0.35})`;
  ctx.font = '300 30px Georgia, serif';
  ctx.fillText('Lullock', 640, 84);
  ctx.font = 'italic 300 17px Georgia, serif';
  ctx.fillStyle = `rgba(240,238,255,${0.45 + dusk.stars * 0.3})`;
  ctx.fillText('the bedtime puzzle that dims you to sleep', 640, 112);
  // The quiet hint at the foot of the screen.
  ctx.font = '300 18px Georgia, serif';
  ctx.fillStyle = 'rgba(240,238,255,0.72)';
  ctx.fillText(world.hint(), 640, 756);
}

function drawBreath(ctx, world, dusk) {
  const state = world.breathState();
  const { x, y } = CONFIG.dialCenter;
  // The ember swells on the in-breath, rests on the hold, fades on the out-breath.
  let size;
  if (state.part === 'in') size = lerp(46, 120, state.progress);
  else if (state.part === 'hold') size = 120;
  else size = lerp(120, 46, state.progress);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 2.1);
  glow.addColorStop(0, 'rgba(255,196,120,0.55)');
  glow.addColorStop(0.5, 'rgba(255,170,110,0.16)');
  glow.addColorStop(1, 'rgba(255,170,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, size * 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,232,200,0.95)';
  ctx.font = '300 34px Georgia, serif';
  ctx.fillText(state.word, 640, 210);
  ctx.font = 'italic 300 18px Georgia, serif';
  ctx.fillStyle = 'rgba(240,238,255,0.75)';
  ctx.fillText('Lullock — one slow turn, then breathe', 640, 756);
  ctx.font = '300 15px Georgia, serif';
  ctx.fillStyle = 'rgba(240,238,255,0.5)';
  ctx.fillText('close your eyes when you are ready — the night will keep', 640, 716);
}

export function render(ctx, world) {
  const dusk = duskBlend(world);
  const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  sky.addColorStop(0, dusk.top);
  sky.addColorStop(0.75, dusk.bottom);
  sky.addColorStop(1, dusk.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  drawStars(ctx, world, dusk);
  drawHills(ctx, dusk);
  drawFireflies(ctx, world, dusk);
  if (world.phase === 'breathing' || world.phase === 'rest') {
    drawBreath(ctx, world, dusk);
  } else {
    drawConstellation(ctx, world);
    drawDial(ctx, world, dusk);
  }
  if (world.phase !== 'breathing' && world.phase !== 'rest') drawText(ctx, world, dusk);
  // A soft vignette keeps the edges sleepy at every dusk step.
  const vig = ctx.createRadialGradient(640, 400, 300, 640, 400, 720);
  vig.addColorStop(0, 'rgba(8,8,20,0)');
  vig.addColorStop(1, 'rgba(8,8,20,0.35)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}
