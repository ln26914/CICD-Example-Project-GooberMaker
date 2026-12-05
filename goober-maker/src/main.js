// Browser UI: shows the goober, builds the controls, and saves/loads it.
import { Goober, ENUMS, ACCESSORY_SLOTS, parseGooberFile } from './model.js';
import { GooberFactory } from './factory.js';
import { renderGoober } from './render.js';

const KEY = 'goober-maker:current'; // localStorage key for the cached goober
const $ = (id) => document.getElementById(id);

// Start from the cached goober if there is one, otherwise make a random one
let goober = load() ?? GooberFactory.random();

// TASK: read the cached goober from the browser (null if missing or broken)
function load() {
  try {
    const text = localStorage.getItem(KEY);
    // Conditional: nothing cached yet
    return text ? parseGooberFile(text) : null;
  } catch {
    return null; // storage blocked or cached data invalid
  }
}

// TASK: show a status message to the user
function say(text) {
  $('msg').textContent = text;
}

// TASK: redraw the goober and cache it in the browser
function update() {
  $('stage').innerHTML = renderGoober(goober);
  try {
    localStorage.setItem(KEY, JSON.stringify(goober));
  } catch {
    say('Could not save to this browser.');
  }
}

// TASK: add a labelled control to the form
function field(label, control) {
  const l = document.createElement('label');
  l.append(label, control);
  $('controls').append(l);
}

// TASK: add a dropdown. get() reads the current value, set() applies a new one.
function select(label, options, get, set) {
  const s = document.createElement('select');
  // Loop: add one <option> per choice (empty value is shown as "none")
  for (const o of options) s.add(new Option(o || 'none', o));
  s.value = get() ?? '';
  // When changed: apply the value ("" becomes null), then redraw
  s.onchange = () => { set(s.value || null); update(); };
  field(label, s);
}

// TASK: add a color picker for body color number i
function colorInput(label, i) {
  const c = document.createElement('input');
  c.type = 'color';
  c.value = goober.colors[i];
  c.oninput = () => { goober.colors[i] = c.value; update(); };
  field(label, c);
}

let angleSlider = null; // kept so the pattern dropdown can grey it out for solid bodies

// TASK: add a slider that rotates the color pattern (disabled for solid bodies)
function angleInput() {
  const r = document.createElement('input');
  r.type = 'range';
  r.min = 0;
  r.max = 180;
  r.step = 5;
  r.value = goober.angle;
  r.disabled = goober.pattern === 'solid'; // a solid body has no pattern to rotate
  r.oninput = () => { goober.angle = Number(r.value); update(); };
  angleSlider = r;
  field('Pattern angle', r);
}

// TASK: (re)build every control so they match the current goober
function build() {
  $('controls').replaceChildren(); // clear old controls first
  select('Shape', ENUMS.shape, () => goober.shape, (v) => (goober.shape = v));
   select('Pattern', ENUMS.pattern, () => goober.pattern, (v) => {
    goober.pattern = v;
    // Conditional: the angle slider only matters when there is a pattern
    if (angleSlider) angleSlider.disabled = v === 'solid';
  });
  angleInput();
  colorInput('Color 1', 0);
  colorInput('Color 2', 1);
  colorInput('Color 3', 2);
  select('Eyes', ENUMS.eyes, () => goober.eyes, (v) => (goober.eyes = v));
  select('Mouth', ENUMS.mouth, () => goober.mouth, (v) => (goober.mouth = v));
  select('Right hand', ENUMS.handPos, () => goober.hands.right, (v) => (goober.hands.right = v));
  select('Holding', ['', ...ENUMS.held], () => goober.held, (v) => (goober.held = v));
  select('Wearing', ['', ...Object.keys(ACCESSORY_SLOTS)], () => goober.accessories[0]?.type,
    (v) => {
      goober.accessories = [];
      // Conditional: "none" leaves the goober bare
      if (v) goober.setAccessory(v, '#2fa8d8');
    });

  // Buttons row
  const row = document.createElement('div');
  row.className = 'row';
  const btn = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = fn;
    row.append(b);
  };

  // Button: replace the goober with a new random one
  btn('Random goober', () => { goober = GooberFactory.random(); build(); update(); say('New goober.'); });

  // Button: download the goober as a .json file
  btn('Download JSON', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(goober, null, 2)], { type: 'application/json' }));
    a.download = `${goober.name}.json`;
    a.click();
    URL.revokeObjectURL(a.href); // free the temporary link
  });

  // File picker: load a goober from an uploaded .json file
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'application/json,.json';
  file.setAttribute('aria-label', 'Upload goober JSON');
  file.onchange = async () => {
    try {
      goober = parseGooberFile(await file.files[0].text());
      build(); update(); say('Goober loaded.');
    } catch (e) {
      say(e.message); // invalid or oversized files show their error here
    }
  };
  $('controls').append(row, file);
}

// Draw everything once on page load
build();
update();
export { Goober };
