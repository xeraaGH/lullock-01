// Lullock boot: a fixed-step loop so the dial turns the same on any machine,
// plus the ?shot= staging path the screenshots are taken from.

import { CONFIG } from './config.js';
import { World } from './world.js';
import { render } from './render.js';
import { Input } from './input.js';
import { Chimes } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const params = new URLSearchParams(location.search);

if (params.has('shot')) {
  // Staged scene: play the real rules forward, paint once, signal readiness.
  stageShot(ctx, params);
} else {
  const seed = (Date.now() % 2147483647) || 1;
  const world = new World(seed);
  const audio = new Chimes(world);
  const input = new Input(canvas, world, audio);
  world.onSettle = (_piece, settledCount) => audio.onSettle(settledCount);
  world.onBreath = () => audio.onBreath();
  window.__lullock = { world, input, audio };

  // Fixed-step update (1/60 s) with a render each animation frame.
  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;
  function frame(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP) {
      input.update(STEP / 1000);
      world.update(STEP / 1000);
      acc -= STEP;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
