// Lullock's sound: wind chimes synthesized live with WebAudio — no audio
// files, no network. A soft pentatonic ladder; one note leaves the ladder
// each time a star settles, and the whole voice quiets as the night deepens.

import { CONFIG } from './config.js';

export class Chimes {
  constructor(world) {
    this.world = world;
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null; // silence is better than a crash on an odd browser
    }
  }

  // Notes still on the ladder: the ladder loses its top note per settled piece.
  liveNotes() {
    const gone = this.world.settled;
    return CONFIG.chimeNotes.slice(0, Math.max(1, CONFIG.chimeNotes.length - gone));
  }

  // How quiet the night has grown: full voice at dusk, a whisper by the end.
  voiceLevel() {
    return 1 - (this.world.settled / CONFIG.pieceCount) * 0.65;
  }

  chime(freq, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(CONFIG.chimeGain * this.voiceLevel(), t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
    gain.connect(this.master);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = freq * 2.76; // a chime's inharmonic shimmer
    const og = this.ctx.createGain();
    og.gain.value = 0.18;
    overtone.connect(og);
    og.connect(gain);
    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + 3.4);
    overtone.stop(t0 + 3.4);
  }

  // A settled star rings the next note still on the ladder, then a soft echo.
  onSettle(settledCount) {
    const notes = this.liveNotes();
    const note = notes[(settledCount - 1) % notes.length];
    this.chime(note);
    this.chime(note * 1.5, 0.35);
  }

  // The breathing cue opens with one low, long tone, barely there.
  onBreath() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.05, t0 + 2);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 8);
    gain.connect(this.master);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 110;
    osc.connect(gain);
    osc.start(t0);
    osc.stop(t0 + 8.2);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.1);
    }
  }
}
