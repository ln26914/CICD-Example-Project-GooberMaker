// Turns a Goober into an SVG string. Colors are validated hex codes from the model,
// so they are safe to place directly into the markup.

// TASK: draw the body's color pattern (clipped to the body shape later)
function bodyFill(g) {
  const [a, b, c] = g.colors;
  // Conditional: solid = one flat color covering everything
  if (g.pattern === 'solid') return `<rect x="0" y="0" width="300" height="300" fill="${a}"/>`;
  // Conditional: split = two halves, rotated by the angle
  if (g.pattern === 'split-vertical') {
    return `<g transform="rotate(${g.angle - 90} 150 150)"><rect width="150" height="300" fill="${a}"/><rect x="150" width="150" height="300" fill="${b}"/></g>`;
  }
  // Conditional: diagonal split = two colors divided by a line at the chosen angle
  if (g.pattern === 'diagonal-split') {
    return `<g transform="rotate(${g.angle} 150 150)"><rect x="-100" y="-100" width="500" height="250" fill="${a}"/><rect x="-100" y="150" width="500" height="250" fill="${b}"/></g>`;
  }
  // Otherwise: diagonal bands = three stripes, rotated by the angle
  return `<g transform="rotate(${g.angle} 150 150)"><rect x="-100" y="-100" width="500" height="170" fill="${a}"/><rect x="-100" y="70" width="500" height="80" fill="${b}"/><rect x="-100" y="150" width="500" height="250" fill="${c}"/></g>`;
}

// TASK: find which body color sits under the point (x, y), so limbs can match it.
// It undoes the pattern's rotation, then checks which segment the point falls in.
export function colorAt(g, x, y) {
  const [a, b, c] = g.colors;
  // Conditional: a solid body has only one segment
  if (g.pattern === 'solid') return a;
  // Rotation (in degrees) that bodyFill applies to this pattern
  const deg = g.pattern === 'split-vertical' ? g.angle - 90 : g.angle;
  const rad = (deg * Math.PI) / 180;
  const dx = x - 150;
  const dy = y - 150;
  // Move the point into the pattern's own (unrotated) coordinates
  const px = 150 + dx * Math.cos(rad) + dy * Math.sin(rad);
  const py = 150 - dx * Math.sin(rad) + dy * Math.cos(rad);
  // Conditional: split = left half is color 1, right half is color 2
  if (g.pattern === 'split-vertical') return px < 150 ? a : b;
  // Conditional: diagonal split = above the dividing line is color 1, below is color 2
  if (g.pattern === 'diagonal-split') return py < 150 ? a : b;
  // Bands: top stripe is color 1, middle is color 2, bottom is color 3
  if (py < 70) return a;
  return py < 150 ? b : c;
}

// TASK: draw both eyes in the chosen style
function eyes(g) {
  const style = g.eyes;
  // Draws one eye centered at horizontal position x
  const eye = (x) => {
    // Conditional: happy = a ^ shape
    if (style === 'happy') return `<path d="M${x - 14} 150 l14 -12 l14 12" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"/>`;
    // Conditional: grumpy = round eye with a slanted brow
    if (style === 'grumpy') return `<circle cx="${x}" cy="148" r="16" fill="#111"/><path d="M${x - 20} 126 L${x + 20} 136" stroke="#111" stroke-width="6" stroke-linecap="round"/>`;
    // Otherwise (glossy / wink's open eye): dark circle with a white highlight
    return `<circle cx="${x}" cy="148" r="17" fill="#111"/><circle cx="${x - 5}" cy="142" r="6" fill="#fff"/>`;
  };
  // The closed eye used by "wink"
  const wink = `<path d="M186 150 q14 -14 28 0" fill="none" stroke="#111" stroke-width="6" stroke-linecap="round"/>`;
  // Conditional: wink replaces the right eye with the closed one
  return eye(110) + (style === 'wink' ? wink : eye(200));
}

// TASK: draw the mouth in the chosen style
function mouth(g) {
  // Conditional: open = filled shape with an outline
  if (g.mouth === 'open') return `<path d="M135 182 q20 34 40 0 z" fill="#e0405a" stroke="#111" stroke-width="3"/>`;
  // Conditional: cat = a "w" shape
  if (g.mouth === 'cat') return `<path d="M135 182 q10 12 20 0 q10 12 20 0" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/>`;
  // Otherwise: a simple smile curve
  return `<path d="M135 182 q20 18 40 0" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round"/>`;
}

// TASK: draw one accessory using its tint color
function accessory(a) {
  const c = a.tint;
  // Conditional (switch): pick the drawing that matches the accessory type
  switch (a.type) {
    case 'hat': // brim + dome
      return `<ellipse cx="150" cy="78" rx="70" ry="14" fill="${c}"/><path d="M95 78 q55 -60 110 0z" fill="${c}"/>`;
    case 'crown': // zigzag points
      return `<path d="M105 80 l10 -34 l22 22 l13 -30 l13 30 l22 -22 l10 34z" fill="${c}" stroke="#0003" stroke-width="2"/>`;
    case 'headset': // arched band + two ear cups
      return `<path d="M62 160 q-8 -110 88 -110 q96 0 88 110" fill="none" stroke="#333" stroke-width="8"/><rect x="48" y="130" width="26" height="46" rx="10" fill="${c}"/><rect x="226" y="130" width="26" height="46" rx="10" fill="${c}"/>`;
    default: // glasses: two lenses + bridge
      return `<g fill="none" stroke="${c}" stroke-width="5"><circle cx="110" cy="148" r="26"/><circle cx="200" cy="148" r="26"/><path d="M136 148 h38"/></g>`;
  }
}

// TASK: draw the held item near the right hand (empty string if none)
function held(item) {
  // Conditional: one drawing per item
  if (item === 'burger') return `<g transform="translate(222 218)"><ellipse cx="0" cy="-12" rx="30" ry="14" fill="#d9993d"/><rect x="-30" y="-8" width="60" height="8" fill="#6b3a1e"/><rect x="-30" y="0" width="60" height="5" fill="#f2c230"/><ellipse cx="0" cy="12" rx="30" ry="10" fill="#d9993d"/></g>`;
  if (item === 'plate') return `<g transform="translate(222 228)"><ellipse rx="40" ry="10" fill="#f4f1ea" stroke="#0002"/><rect x="-22" y="-14" width="44" height="12" rx="6" fill="#d9a85c"/></g>`;
  if (item === 'car') return `<g transform="translate(222 228)"><path d="M-34 8 v-14 l16 -12 h34 l18 12 v14z" fill="#b8bec6" stroke="#0004"/><circle cx="-18" cy="10" r="8" fill="#222"/><circle cx="18" cy="10" r="8" fill="#222"/></g>`;
  return ''; // no item
}

// TASK: build the full SVG, back to front: ground shadow, feet, hands, body, cheeks, face, accessories, item
export function renderGoober(g) {
  // Conditional: oval bodies are taller than round ones
  const ry = g.shape === 'oval' ? 120 : 105;
  // Soft dark edge drawn around fuzzy parts so hands, feet, and body read as separate shapes
  const OUTLINE = 'stroke="#00000040" stroke-width="3"';
  // Hands sit at the sides; a raised hand is drawn higher up
  const hand = (side) => {
    const x = side === 'left' ? 52 : 248; // left or right edge
    const y = g.hands[side] === 'raised' ? 130 : 200; // raised or resting height
    // Fill with whichever body segment the hand sits on, so it always matches
    return `<circle cx="${x}" cy="${y}" r="30" fill="${colorAt(g, x, y)}" ${OUTLINE}/>`;
  };
  const foot = (x, c) => `<circle cx="${x}" cy="268" r="30" fill="${c}" ${OUTLINE}/>`;
  // Loop (map): draw every accessory the goober is wearing
  const accs = g.accessories.map(accessory).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 320" role="img" aria-label="${g.name.replace(/[<>&"]/g, '')}">
<defs>
<clipPath id="body"><ellipse cx="150" cy="160" rx="105" ry="${ry}"/></clipPath>
<radialGradient id="shade" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>
<filter id="fuzz" x="-10%" y="-10%" width="120%" height="120%">
<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="4" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feColorMatrix in="n" type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="gray"/>
<feBlend in="gray" in2="d" mode="soft-light" result="b"/>
<feComposite in="b" in2="d" operator="in"/>
</filter>
<filter id="lift" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000" flood-opacity=".3"/></filter>
<filter id="ground" x="-30%" y="-150%" width="160%" height="400%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<ellipse cx="150" cy="298" rx="115" ry="13" fill="#000" opacity=".3" filter="url(#ground)"/>
<g filter="url(#lift)">
<g filter="url(#fuzz)">${foot(100, g.colors[0])}${foot(200, g.colors[2])}${hand('left')}${hand('right')}</g>
<g filter="url(#fuzz)"><g clip-path="url(#body)">${bodyFill(g)}<rect width="300" height="300" fill="url(#shade)"/></g><ellipse cx="150" cy="160" rx="105" ry="${ry}" fill="none" ${OUTLINE}/></g>
<circle cx="88" cy="176" r="12" fill="${g.blush}" opacity=".8"/><circle cx="222" cy="176" r="12" fill="${g.blush}" opacity=".8"/>
${eyes(g)}${mouth(g)}${accs}${held(g.held)}
</g>
</svg>`;
}