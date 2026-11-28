// Staged screenshot scenes: ?shot=start|mid|dim|breath&seed=N plays the real
// rules forward from a fresh world, deterministically, so each frame is what
// real play looks like — never a mock. Sets window.__shotReady once painted.

import { CONFIG } from './config.js';
import { World } from './world.js';
import { render } from './render.js';

// Turn the dial the slow way the rules allow: always toward the nearest
// unsettled star's slot, in small steps, until the target count has settled —
// exactly as a player would, one star at a time.
function settlePieces(world, count) {
  const target = Math.min(count, CONFIG.pieceCount);
  for (let step = 0; step < 3000 && world.settled < target; step++) {
    let nearest = null;
    let bestGap = Infinity;
    for (const piece of world.pieces) {
      if (piece.settled) continue;
      const gap = world.pieceGap(piece);
      if (gap < bestGap) {
        bestGap = gap;
        nearest = piece;
      }
    }
    if (!nearest) break;
    const dir = Math.sign(
      ((nearest.slot - world.pieceAngle(nearest) + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
    );
    world.dialAngle += dir * Math.min(0.02, bestGap);
    world.update(1 / 60);
  }
}

export function stageShot(ctx, params) {
  const seed = Number(params.get('seed') || 1);
  const shot = params.get('shot') || 'start';
  const world = new World(seed);

  if (shot === 'mid') {
    settlePieces(world, 2);
    world.update(2); // let the dusk ease toward its new step
  } else if (shot === 'dim') {
    settlePieces(world, 4);
    world.update(2);
  } else if (shot === 'breath') {
    settlePieces(world, CONFIG.pieceCount);
    // Halfway through the first in-breath: the ember mid-swell, cue readable.
    world.update(CONFIG.breath.inhale * 0.5);
  } else {
    // start: a breath of quiet sky before the first turn.
    world.update(1.5);
  }

  render(ctx, world);
  window.__shotReady = true;
  window.__lullock = { world, shot };
  return world;
}
