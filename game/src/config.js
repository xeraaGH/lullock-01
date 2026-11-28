// Lullock tuning: one slow moon dial, five settling stars, dusk that deepens
// one step per settled piece, then a short 4-7-8 breathing cue. Nothing here
// hurries: every number below is chosen so the session drifts, never rushes.

export const CONFIG = {
  width: 1280,
  height: 800,
  // The dial the player turns, and the five star pieces riding on it.
  pieceCount: 5,
  dialRadius: 215,
  dialCenter: { x: 640, y: 400 },
  // A piece settles when it drifts within this angle of its home slot.
  settleTolerance: 0.12, // radians, about 7 degrees of gentle slack
  // Drag and keys turn the dial; inertia fades slowly so it never spins fast.
  maxTurnSpeed: 0.55, // radians per second, a slow hand, not a flick
  inertiaDamping: 1.6, // per second; the dial coasts to a soft stop
  keyTurnSpeed: 0.42, // radians per second while an arrow key is held
  // Dusk deepens one step per settled piece: six stops, bright dusk to near-night.
  // Each stop: sky top, sky bottom, horizon glow, star brightness, moon glow.
  duskSteps: [
    { top: '#3a4a7d', bottom: '#9a86b8', horizon: '#e8b48a', stars: 0.35, moon: 0.55 },
    { top: '#2f3c6e', bottom: '#7d6ea6', horizon: '#d99a7c', stars: 0.5, moon: 0.65 },
    { top: '#26305e', bottom: '#625a92', horizon: '#c08368', stars: 0.62, moon: 0.75 },
    { top: '#1d2549', bottom: '#4c4680', horizon: '#a06c58', stars: 0.74, moon: 0.85 },
    { top: '#141a38', bottom: '#372f66', horizon: '#7d5548', stars: 0.86, moon: 0.95 },
    { top: '#0b0e24', bottom: '#241f4a', horizon: '#5a3f3c', stars: 1.0, moon: 1.0 },
  ],
  // Sky life: stars that were always there, fireflies that gather as pieces settle.
  starCount: 140,
  fireflyCount: 42,
  // Wind-chime voice: a soft pentatonic ladder. One note leaves the ladder
  // each time a piece settles, so the sound thins as the night deepens.
  chimeNotes: [523.25, 587.33, 659.25, 698.46, 783.99, 880.0],
  chimeGain: 0.16,
  // The closing breath: 4 in, 7 hold, 8 out, twice through, then stillness.
  breath: { inhale: 4, hold: 7, exhale: 8, cycles: 2 },
  // Hint lines the game whispers, never shouts.
  hints: {
    start: 'turn the moon slowly — drag it, or use the arrow keys',
    mid: 'the night is deepening… keep turning, gently',
    dim: 'one star left to tuck in',
    breath: 'Lullock — one slow turn, then breathe',
  },
};
