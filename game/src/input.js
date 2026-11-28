// Lullock's hands: drag the moon dial around its hub, or nudge it with the
// arrow keys. Both turn it gently — a slow hand, never a flick — and the dial
// coasts to a soft stop when let go. M quiets the chimes.

import { CONFIG } from './config.js';
import { wrapAngle } from './world.js';

export class Input {
  constructor(canvas, world, audio) {
    this.canvas = canvas;
    this.world = world;
    this.audio = audio;
    this.dragging = false;
    this.lastPointerAngle = 0;
    this.keys = new Set();
    this.attach();
  }

  pointerAngle(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CONFIG.width;
    const y = ((event.clientY - rect.top) / rect.height) * CONFIG.height;
    return Math.atan2(y - CONFIG.dialCenter.y, x - CONFIG.dialCenter.x);
  }

  attach() {
    this.canvas.addEventListener('pointerdown', (event) => {
      this.dragging = true;
      this.lastPointerAngle = this.pointerAngle(event);
      this.canvas.setPointerCapture(event.pointerId);
      this.audio.unlock();
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const angle = this.pointerAngle(event);
      let delta = wrapAngle(angle - this.lastPointerAngle);
      this.lastPointerAngle = angle;
      // Clamp each drag step so a wild swipe still turns slowly.
      delta = Math.max(-0.09, Math.min(0.09, delta));
      this.world.dialAngle = wrapAngle(this.world.dialAngle + delta);
      this.world.turnSpeed = delta * 60 * 0.35;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.keys.add(event.key);
        this.audio.unlock();
      }
      if (event.key === 'm' || event.key === 'M') this.audio.toggleMute();
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  update(dt) {
    if (this.dragging) return;
    let dir = 0;
    if (this.keys.has('ArrowLeft')) dir -= 1;
    if (this.keys.has('ArrowRight')) dir += 1;
    if (dir !== 0) {
      this.world.turnSpeed = dir * CONFIG.keyTurnSpeed;
    } else if (Math.abs(this.world.turnSpeed) < CONFIG.keyTurnSpeed) {
      // Keys let go: the dial keeps its coast from world.update's damping.
    }
    // Clamp any speed so the dial can never spin fast.
    const cap = CONFIG.maxTurnSpeed;
    this.world.turnSpeed = Math.max(-cap, Math.min(cap, this.world.turnSpeed));
  }
}
