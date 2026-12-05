import { Goober, ENUMS, ACCESSORY_SLOTS } from './model.js';
import { makeRng } from './rng.js';

// Colors the random generator chooses from
const PALETTE = [
  '#e8452c', '#f2b632', '#2f6fb5', '#1b2a5c', '#c98a3e',
  '#8e5fd0', '#f06aa5', '#4fb286', '#f4f0e8', '#2b2b33',
];

export const GooberFactory = {
  // TASK: make a random goober. The same seed always makes the same goober.
  random(seed = Date.now()) {
    const rng = makeRng(seed);
    const g = new Goober();
    g.name = `Goober ${String(seed).slice(0, 8)}`;

    // Body: shape, pattern, three colors, and pattern angle
    g.shape = rng.pick(ENUMS.shape);
    g.pattern = rng.pick(ENUMS.pattern);
    g.colors = [rng.pick(PALETTE), rng.pick(PALETTE), rng.pick(PALETTE)];
    g.angle = rng.pick([0, 45, 90, 135]);

    // Face
    g.eyes = rng.pick(ENUMS.eyes);
    g.mouth = rng.pick(ENUMS.mouth);

    // Conditional: about 60% of goobers wear one random accessory
    if (rng.next() < 0.6) {
      g.setAccessory(rng.pick(Object.keys(ACCESSORY_SLOTS)), rng.pick(PALETTE));
    }
    // Conditional: about 50% hold an item, so the right hand grips it
    if (rng.next() < 0.5) {
      g.held = rng.pick(ENUMS.held);
      g.hands.right = 'holding';
    }
    return g;
  },
};
