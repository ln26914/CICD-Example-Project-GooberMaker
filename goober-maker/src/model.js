// Goober model: no DOM access, so it is fast to unit test.
export const SCHEMA_VERSION = 1; // bump when the saved JSON format changes

// Allowed values for each option. Anything else in a file gets rejected.
export const ENUMS = {
  shape: ['round', 'oval'],
  pattern: ['solid', 'split-vertical', 'diagonal-split', 'diagonal-bands'],
  eyes: ['glossy', 'wink', 'happy', 'grumpy'],
  mouth: ['smile', 'open', 'cat'],
  handPos: ['down', 'raised', 'holding'],
  held: ['burger', 'plate', 'car'],
};

// Each accessory type fits one slot, so a goober can't wear two hats.
export const ACCESSORY_SLOTS = {
  hat: 'head',
  crown: 'head',
  headset: 'head',
  glasses: 'face',
};

// ---- Validation helpers (used when reading untrusted JSON) ----
const HEX = /^#[0-9a-f]{6}$/i;

// Keep a number inside [min, max]; use the default d if it isn't a real number
const clamp = (n, min, max, d) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
// Keep v only if it's in the allowed list; otherwise use the default d
const pick = (v, list, d) => (list.includes(v) ? v : d);
// Keep v only if it's a #rrggbb color string; otherwise use the default d
const color = (v, d) => (typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : d);
// Treat anything that isn't a plain object (null, arrays, numbers) as an empty object
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// A wearable item (hat, crown, headset, glasses) with a tint color.
export class Accessory {
  constructor(type, tint = '#2fa8d8') {
    this.type = type;
    this.tint = tint;
  }

  // Which body slot this accessory uses ("head" or "face")
  get slot() {
    return ACCESSORY_SLOTS[this.type];
  }

  // TASK: convert to a plain object for saving as JSON
  toJSON() {
    return { type: this.type, color: this.tint };
  }

  // TASK: rebuild an accessory from saved data, or return null if it's invalid
  static fromJSON(raw) {
    const r = obj(raw);
    // Conditional: reject unknown types (hasOwn also blocks tricks like "__proto__")
    if (!Object.hasOwn(ACCESSORY_SLOTS, r.type)) return null;
    return new Accessory(r.type, color(r.color, '#2fa8d8'));
  }
}

// The root object: everything about one goober.
export class Goober {
  // TASK: set up a default goober
  constructor() {
    this.name = 'Goober';
    this.shape = 'round';
    this.pattern = 'solid';
    this.colors = ['#e8452c', '#f2b632', '#2f6fb5']; // body colors 1-3
    this.angle = 45; // rotation of the pattern, in degrees
    this.eyes = 'glossy';
    this.mouth = 'smile';
    this.blush = '#f4a0b0';
    this.hands = { left: 'down', right: 'down' };
    this.accessories = [];
    this.held = null; // name of the held item, or null
  }

  // TASK: put on an accessory, replacing anything already in the same slot
  setAccessory(type, tint) {
    this.accessories = this.accessories.filter((a) => a.slot !== ACCESSORY_SLOTS[type]);
    // Conditional: an empty type just clears the slot
    if (type) this.accessories.push(new Accessory(type, tint));
  }

  // TASK: convert to a plain object for saving (JSON.stringify calls this)
  toJSON() {
    return {
      schemaVersion: SCHEMA_VERSION,
      name: this.name,
      body: { shape: this.shape, pattern: this.pattern, colors: [...this.colors], angle: this.angle },
      face: { eyes: this.eyes, mouth: this.mouth, blush: this.blush },
      limbs: { hands: { ...this.hands } },
      accessories: this.accessories.map((a) => a.toJSON()),
      held: this.held,
    };
  }

  // TASK: rebuild a goober from untrusted data.
  // Unknown or invalid fields fall back to defaults instead of throwing.
  static fromJSON(raw) {
    const g = new Goober(); // start from defaults
    const r = obj(raw);
    const body = obj(r.body);
    const face = obj(r.face);
    const hands = obj(obj(r.limbs).hands);

    // Conditional: use the name only if it's a non-empty string (max 30 characters)
    g.name = typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 30) : g.name;
    g.shape = pick(body.shape, ENUMS.shape, g.shape);
    g.pattern = pick(body.pattern, ENUMS.pattern, g.pattern);
    // Conditional: colors must be an array; otherwise treat as empty
    const cols = Array.isArray(body.colors) ? body.colors : [];
    // Loop (map): check each of the 3 colors, keeping the default where invalid
    g.colors = g.colors.map((d, i) => color(cols[i], d));
    g.angle = clamp(body.angle, 0, 180, g.angle);
    g.eyes = pick(face.eyes, ENUMS.eyes, g.eyes);
    g.mouth = pick(face.mouth, ENUMS.mouth, g.mouth);
    g.blush = color(face.blush, g.blush);
    g.hands = {
      left: pick(hands.left, ENUMS.handPos, 'down'),
      right: pick(hands.right, ENUMS.handPos, 'down'),
    };
    // Loop: read at most 8 accessories, skipping invalid ones
    const list = Array.isArray(r.accessories) ? r.accessories : [];
    for (const a of list.slice(0, 8)) {
      const acc = Accessory.fromJSON(a);
      // Conditional: only wear valid accessories (setAccessory enforces one per slot)
      if (acc) g.setAccessory(acc.type, acc.tint);
    }
    g.held = pick(r.held, ENUMS.held, null);
    return g;
  }
}

export const MAX_FILE_CHARS = 20000; // reject files bigger than this

// TASK: turn the text of an uploaded file into a goober, or throw a friendly error.
export function parseGooberFile(text) {
  // Conditional: block non-text or oversized input before parsing
  if (typeof text !== 'string' || text.length > MAX_FILE_CHARS) {
    throw new Error('File is too large to be a goober.');
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    // The text wasn't valid JSON
    throw new Error('File is not valid JSON.');
  }
  return Goober.fromJSON(data);
}
