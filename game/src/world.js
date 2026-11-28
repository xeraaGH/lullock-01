// Lullock's world: the moon dial, its five star pieces, drifting fireflies,
// and the dusk that deepens one step each time a piece settles. One session,
// one puzzle: turn, settle, dim, breathe. No counters of worth, no hurry.

import { CONFIG } from './config.js';

// A small seeded random so staged screenshots replay the same quiet sky.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = mulberry32(seed);
    this.time = 0;
    this.dialAngle = -0.6; // the dial starts a little off home, inviting a turn
    this.turnSpeed = 0;
    this.settled = 0; // pieces tucked into their constellation slots
    this.phase = 'turning'; // 'turning' | 'breathing' | 'rest'
    this.breathTime = 0;
    this.lastSettleAt = -10;

    // Home slots ring the dial evenly, but each carries its own offset from
    // its star's riding position — so the stars settle one at a time, in turn,
    // as the dial is turned, never all at once. The offsets below put the five
    // starting gaps at 0.35, 0.65, 0.95, 1.25 and 1.55 radians, each well clear
    // of the settle tolerance and well clear of its neighbours.
    const slotJitter = [0.62, 0.32, 0.02, -0.28, -0.58];
    this.slots = [];
    for (let i = 0; i < CONFIG.pieceCount; i++) {
      this.slots.push(-Math.PI / 2 + (i * Math.PI * 2) / CONFIG.pieceCount + slotJitter[i]);
    }
    // Each star piece rides the dial at its own fixed offset from the dial angle.
    this.pieces = [];
    for (let i = 0; i < CONFIG.pieceCount; i++) {
      const offset = (i * Math.PI * 2) / CONFIG.pieceCount;
      this.pieces.push({ offset, settled: false, settleGlow: 0, slot: this.slots[i] });
    }

    // The night sky: stars that twinkle faintly, fireflies that drift and gather.
    this.stars = [];
    for (let i = 0; i < CONFIG.starCount; i++) {
      this.stars.push({
        x: this.random() * CONFIG.width,
        y: this.random() * CONFIG.height * 0.62,
        r: 0.6 + this.random() * 1.5,
        twinkle: this.random() * Math.PI * 2,
        speed: 0.4 + this.random() * 0.9,
      });
    }
    this.fireflies = [];
    for (let i = 0; i < CONFIG.fireflyCount; i++) {
      this.fireflies.push({
        x: 60 + this.random() * (CONFIG.width - 120),
        y: 120 + this.random() * (CONFIG.height - 260),
        phase: this.random() * Math.PI * 2,
        drift: 0.2 + this.random() * 0.5,
        gather: -1, // index of the settled piece this firefly has joined, or -1
        gatherT: 0,
      });
    }
  }

  // Current dusk step: one per settled piece, 0 (bright dusk) to 5 (near-night).
  get dusk() {
    return Math.min(this.settled, CONFIG.duskSteps.length - 1);
  }

  // Where a piece sits on the dial right now.
  pieceAngle(piece) {
    return wrapAngle(this.dialAngle + piece.offset);
  }

  // Distance from a piece to its home slot, in radians.
  pieceGap(piece) {
    return Math.abs(wrapAngle(this.pieceAngle(piece) - piece.slot));
  }

  // The nearest unsettled piece, for the gentle guiding glow.
  nearestGap() {
    let best = Infinity;
    for (const piece of this.pieces) {
      if (!piece.settled) best = Math.min(best, this.pieceGap(piece));
    }
    return best;
  }

  update(dt) {
    this.time += dt;
    // The dial coasts: inertia fades slowly, never a spin.
    this.dialAngle = wrapAngle(this.dialAngle + this.turnSpeed * dt);
    this.turnSpeed *= Math.exp(-CONFIG.inertiaDamping * dt);
    if (Math.abs(this.turnSpeed) < 0.005) this.turnSpeed = 0;

    // A piece settles the moment it drifts into its slot.
    for (const piece of this.pieces) {
      if (piece.settled) {
        piece.settleGlow = Math.min(1, piece.settleGlow + dt * 0.5);
        continue;
      }
      if (this.pieceGap(piece) < CONFIG.settleTolerance) {
        piece.settled = true;
        piece.settleGlow = 0.2;
        this.settled++;
        this.lastSettleAt = this.time;
        this.onSettle?.(piece, this.settled);
        // A few fireflies drift over to keep the settled star company.
        let joined = 0;
        for (const fly of this.fireflies) {
          if (fly.gather === -1 && joined < 4) {
            fly.gather = this.pieces.indexOf(piece);
            fly.gatherT = 0;
            joined++;
          }
        }
      }
    }

    // Fireflies drift; gathered ones circle their star softly.
    for (const fly of this.fireflies) {
      fly.phase += dt * fly.drift;
      if (fly.gather >= 0) fly.gatherT = Math.min(1, fly.gatherT + dt * 0.4);
    }

    if (this.settled >= CONFIG.pieceCount && this.phase === 'turning') {
      this.phase = 'breathing';
      this.breathTime = 0;
      this.onBreath?.();
    }
    if (this.phase === 'breathing') {
      this.breathTime += dt;
      const cycle = CONFIG.breath.inhale + CONFIG.breath.hold + CONFIG.breath.exhale;
      if (this.breathTime >= cycle * CONFIG.breath.cycles) this.phase = 'rest';
    }
  }

  // Breathing cue state: which part of the 4-7-8 breath we are in, 0..1 through it.
  breathState() {
    const { inhale, hold, exhale } = CONFIG.breath;
    const cycle = inhale + hold + exhale;
    const t = this.breathTime % cycle;
    if (t < inhale) return { word: 'breathe in', part: 'in', progress: t / inhale };
    if (t < inhale + hold) return { word: 'hold…', part: 'hold', progress: (t - inhale) / hold };
    return { word: 'breathe out', part: 'out', progress: (t - inhale - hold) / exhale };
  }

  // Hint line for the current moment of the session.
  hint() {
    if (this.phase !== 'turning') return CONFIG.hints.breath;
    if (this.settled === 0) return CONFIG.hints.start;
    if (this.settled >= CONFIG.pieceCount - 1) return CONFIG.hints.dim;
    return CONFIG.hints.mid;
  }
}
