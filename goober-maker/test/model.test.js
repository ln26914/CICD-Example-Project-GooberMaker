// Unit tests for the goober model, factory, and renderer.
// They run with Node's built-in test runner (`npm test`) and need no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Goober, parseGooberFile } from '../src/model.js';
import { GooberFactory } from '../src/factory.js';
import { renderGoober, colorAt } from '../src/render.js';

// TEST: saving then loading a goober should not change anything.
test('toJSON/fromJSON round-trips', () => {
  const g = GooberFactory.random('abc');
  // Convert to JSON data, rebuild a goober from it, and convert again:
  // the two results must be identical
  assert.deepEqual(Goober.fromJSON(g.toJSON()).toJSON(), g.toJSON());
});

// TEST: random goobers are repeatable for a seed, but vary between seeds.
test('same seed gives the same goober; different seeds differ', () => {
  // Same seed twice -> identical goobers
  assert.deepEqual(GooberFactory.random('s1').toJSON(), GooberFactory.random('s1').toJSON());
  // Loop (map): make one goober for each of five seeds, saved as text.
  // A Set keeps only unique values, so its size is how many different goobers we got.
  const seen = new Set(['a', 'b', 'c', 'd', 'e'].map((s) => JSON.stringify(GooberFactory.random(s))));
  // At least two seeds must produce different goobers
  assert.ok(seen.size > 1);
});

// TEST: bad values in a hand-edited file are replaced by defaults, not trusted.
test('invalid fields fall back to defaults', () => {
  const g = Goober.fromJSON({
    name: 42, // not a string
    body: { shape: 'cube', colors: ['red', '#12345g', '#ABCDEF'], angle: 9999 }, // unknown shape, 2 bad colors, angle too big
    face: { eyes: '<script>' }, // not an allowed eye style
    held: 'sword', // not an allowed item
  });
  const d = new Goober(); // a default goober to compare against
  assert.equal(g.name, d.name); // bad name -> default name
  assert.equal(g.shape, 'round'); // unknown shape -> round
  // First two colors are invalid -> defaults; the valid third is kept (lowercased)
  assert.deepEqual(g.colors, [d.colors[0], d.colors[1], '#abcdef']);
  assert.equal(g.angle, 180); // angle clamped to the 0-180 range
  assert.equal(g.eyes, 'glossy'); // bad eye style -> default
  assert.equal(g.held, null); // bad item -> nothing held
});

// TEST: junk instead of an object should never crash, just give a default goober.
test('non-object input yields a default goober', () => {
  // Loop: try each kind of bad input (null, number, string, array, undefined)
  for (const bad of [null, 5, 'x', [], undefined]) {
    assert.deepEqual(Goober.fromJSON(bad).toJSON(), new Goober().toJSON());
  }
});

// TEST: each slot (head, face) holds one accessory; invalid types are skipped.
test('only one accessory per slot', () => {
  const g = Goober.fromJSON({
    // hat and crown both use the head slot; "__proto__" is not a real accessory
    accessories: [{ type: 'hat' }, { type: 'crown' }, { type: 'glasses' }, { type: '__proto__' }],
  });
  // The crown replaced the hat, glasses stayed, and "__proto__" was ignored
  assert.deepEqual(g.accessories.map((a) => a.type), ['crown', 'glasses']);
});

// TEST: older save files that lack newer fields still load (forward compatibility).
test('old files missing newer fields still load', () => {
  const g = Goober.fromJSON({ schemaVersion: 1, name: 'Old' });
  assert.equal(g.name, 'Old'); // the name we gave is kept; everything else defaults
});

// TEST: the file reader rejects broken or oversized uploads, accepts good ones.
test('parseGooberFile rejects bad or oversized files', () => {
  assert.throws(() => parseGooberFile('{nope'), /valid JSON/); // not valid JSON
  assert.throws(() => parseGooberFile('x'.repeat(30000)), /too large/); // over the size limit
  assert.equal(parseGooberFile('{"name":"Ok"}').name, 'Ok'); // a small valid file works
});

// TEST: the renderer produces an SVG for every body pattern and shape.
test('renderer outputs an svg for every pattern and shape', () => {
  // Loop: every pattern...
    for (const pattern of ['solid', 'split-vertical', 'diagonal-split', 'diagonal-bands']) {
    // Loop (nested): ...combined with every shape
    for (const shape of ['round', 'oval']) {
      const g = GooberFactory.random('r');
      g.pattern = pattern;
      g.shape = shape;
      // Output must start with <svg and end with </svg>
      assert.match(renderGoober(g), /^<svg[\s\S]*<\/svg>$/);
    }
  }
});

// TEST: hands take the color of the body segment they sit on.
test('hand color matches the nearest body segment', () => {
  const g = new Goober();
  g.colors = ['#111111', '#222222', '#333333'];
  // Hand positions used by the renderer: left x=52, right x=248; resting y=200, raised y=130

  // Solid body: every hand is color 1
  g.pattern = 'solid';
  assert.equal(colorAt(g, 52, 200), '#111111');
  assert.equal(colorAt(g, 248, 200), '#111111');

  // Vertical split (angle 90 = no rotation): left hand color 1, right hand color 2
  g.pattern = 'split-vertical';
  g.angle = 90;
  assert.equal(colorAt(g, 52, 200), '#111111');
  assert.equal(colorAt(g, 248, 200), '#222222');

  // Horizontal bands (angle 0): a resting hand is in the bottom band, a raised hand in the middle
  g.pattern = 'diagonal-bands';
  g.angle = 0;
  assert.equal(colorAt(g, 52, 200), '#333333');
  assert.equal(colorAt(g, 52, 130), '#222222');

  // Rotating the bands 180 degrees flips them vertically: the resting hand (y=200)
  // lands in the middle band and the raised hand (y=130) in the bottom band
  g.angle = 180;
  assert.equal(colorAt(g, 52, 200), '#222222');
  assert.equal(colorAt(g, 52, 130), '#333333');
});

// TEST: the 2-color diagonal split divides the body along a line at the chosen angle.
test('diagonal split uses two colors and follows the angle', () => {
  const g = new Goober();
  g.colors = ['#111111', '#222222', '#333333'];
  g.pattern = 'diagonal-split';

  // Angle 0 = a flat horizontal divide: a raised hand (y=130) is above it, a resting hand (y=200) below
  g.angle = 0;
  assert.equal(colorAt(g, 52, 130), '#111111');
  assert.equal(colorAt(g, 52, 200), '#222222');

  // Angle 180 flips the two colors
  g.angle = 180;
  assert.equal(colorAt(g, 52, 130), '#222222');
  assert.equal(colorAt(g, 52, 200), '#111111');
});

// TEST: the fuzz, outline, and shadow effects are present in the rendered SVG.
test('renderer includes fuzz, outline, and shadow effects', () => {
  const svg = renderGoober(new Goober());
  assert.match(svg, /id="fuzz"/); // fuzzy texture and edges
  assert.match(svg, /id="lift"/); // drop shadow under the goober
  assert.match(svg, /id="ground"/); // soft shadow on the ground
  assert.match(svg, /stroke="#00000040"/); // outline between hands and body
});