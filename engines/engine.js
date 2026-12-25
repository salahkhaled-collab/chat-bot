// Engine geometry and timing. Angles are in degrees, lengths in scene units.
export const R = 0.7; // crank radius (half the stroke)
export const L = 2.3; // connecting rod length
export const LIFT = 0.125; // full valve lift
export const CAM_BASE = 0.36; // cam base circle radius
const OPEN = 260; // crank degrees a valve stays open
export const EX_PEAK = 250; // cycle angle of full exhaust lift
export const IN_PEAK = 470; // cycle angle of full intake lift

export const mod = (a, n) => ((a % n) + n) % n;
const rad = (d) => (d * Math.PI) / 180;

// order: firing order. bank: tilt of each cylinder from vertical. x: position along the crank.
export const ENGINES = {
  i4: {
    name: 'Inline-4', order: [1, 3, 4, 2],
    bank: [0, 0, 0, 0], x: [-3, -1, 1, 3],
    blurb: 'Four cylinders in a row, two pistons up while two are down. Short, cheap and simple, so it is the engine in most everyday cars.',
  },
  v6: {
    name: 'V6', order: [1, 2, 3, 4, 5, 6],
    bank: [-30, 30, -30, 30, -30, 30], x: [-2.3, -1.7, -0.3, 0.3, 1.7, 2.3],
    blurb: 'Two rows of three, 60° apart. Six cylinders in a block barely longer than a three-cylinder, so it fits sideways in a family car.',
  },
  v8: {
    name: 'V8', order: [1, 8, 4, 3, 6, 5, 7, 2],
    bank: [45, -45, 45, -45, 45, -45, 45, -45], x: [-3.2, -2.8, -1.2, -0.8, 0.8, 1.2, 2.8, 3.2],
    blurb: 'Two rows of four, 90° apart, with each facing pair sharing one crank pin. A cylinder fires every quarter turn, so the push never stops.',
  },
  boxer: {
    name: 'Boxer-4', order: [1, 3, 2, 4],
    bank: [90, -90, 90, -90], x: [-1.5, -0.5, 0.5, 1.5],
    blurb: 'Cylinders lie flat and facing pairs punch in and out together, cancelling each other’s shake. Low and wide, as in Subarus and Porsches.',
  },
};

export const STROKES = ['Power', 'Exhaust', 'Intake', 'Compression'];

// Crank angle at which cylinder i (0-based) starts its power stroke.
export const fireAt = (e, i) => (e.order.indexOf(i + 1) * 720) / e.order.length;
// Crank pin angle that puts cylinder i at the top of its bore exactly when it fires.
export const pinAngle = (e, i) => mod(e.bank[i] - fireAt(e, i), 360);
// 0 to 720: how far cylinder i is through its cycle. 0 is the start of the power stroke.
export const cycle = (e, i, crank) => mod(crank - fireAt(e, i), 720);
export const stroke = (c) => Math.floor(mod(c, 720) / 180);

// Wrist pin height above the crank centre, and rod lean (radians), at cycle angle c.
export function slider(c) {
  const s = R * Math.sin(rad(c));
  return { y: R * Math.cos(rad(c)) + Math.sqrt(L * L - s * s), lean: -Math.asin(s / L), pinY: R * Math.cos(rad(c)), pinZ: s };
}

// Valve lift at cycle angle c for a cam whose peak is at `peak`.
export function lift(c, peak) {
  const d = mod(c - peak + 360, 720) - 360;
  return Math.abs(d) >= OPEN / 2 ? 0 : (LIFT / 2) * (1 + Math.cos((2 * Math.PI * d) / OPEN));
}

// Cam outline that produces lift() through a flat follower: the envelope of its contact lines.
// Points are [across, along], with the nose along +.
export function camOutline(n = 120) {
  const w = (4 * Math.PI) / rad(OPEN); // the cam turns at half crank speed
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * 2 * Math.PI - Math.PI;
    const inside = Math.abs(a) < rad(OPEN) / 4;
    const p = CAM_BASE + (inside ? (LIFT / 2) * (1 + Math.cos(w * a)) : 0);
    const dp = inside ? (-LIFT / 2) * w * Math.sin(w * a) : 0;
    return [p * Math.sin(a) + dp * Math.cos(a), p * Math.cos(a) - dp * Math.sin(a)];
  });
}
