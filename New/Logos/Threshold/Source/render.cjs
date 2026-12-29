const sharp = require("sharp");
const ink = "#141413",
  paper = "#f7f5f0";
const path = (d) => '<path fill-rule="evenodd" d="' + d + '"/>';
const g = (x, y, k, v, ky = k) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ") scale(" +
  k +
  " " +
  ky +
  ')">' +
  v +
  "</g>";
const vec = (w, h, body, fill = ink, title = "Garreth Dean Productions") =>
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
  w +
  '" height="' +
  h +
  '" viewBox="0 0 ' +
  w +
  " " +
  h +
  '"><title>' +
  title +
  '</title><g fill="' +
  fill +
  '">' +
  body +
  "</g></svg>";
const fill = (c, v) => '<g fill="' + c + '">' + v + "</g>";

const circle = (x, y, r) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';

const trans = (v, s) => '<g transform="' + v + '">' + s + "</g>",
  rot = (d, s) => trans("rotate(" + d + ")", s);
const rect = (x, y, w, h) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>';

// Outlined studio name and subtitle, with the same paths as Masters/Studio.svg.
const wordmark = require("./wordmark.json");
const P = Math.PI,
  cos = Math.cos,
  sin = Math.sin,
  clamp = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  ease = (x, a, b) => smooth((x - a) / (b - a)),
  lerp = (a, b, t) => a + (b - a) * t;
const poly = (a) =>
  path(
    "M" + a.map((q) => q.map((v) => v.toFixed(3)).join(" ")).join("L") + "Z",
  );

const op = (a, v) =>
  a <= 0 ? "" : a >= 1 ? v : '<g opacity="' + a + '">' + v + "</g>";
const coal = "#070809",
  cream = "#f5f2eb",
  signal = "#ed3826",
  slate = "#9da1a1",
  darkred = "#d52d20";

const limb = (a, b, h, p) =>
  g(
    a[0],
    a[1],
    1,
    rot(
      (-Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / P,
      g(0, 0, 1, p, Math.hypot(b[1] - a[1], b[0] - a[0]) / h),
    ),
  );
const jacket = path(
  "M-3.8 -35L-8 -34L-6.5 -30L-11.4 -28Q-13 -26 -12 -23L-9 -17L-8 -9L-9 -6L-8 -5L-9.5 2L-3.5 2L-3 1L4 2.4L9.5 1L8.7 -5L9 -7L8 -10L9 -17L12 -23Q13 -26 11.4 -28L6.5 -30L8 -34L3 -35Z",
);
const head = path(
  "M-4 -32L-3.7 -36L-5.3 -38L-5 -39L-6.3 -41L-5.6 -42L-6.4 -43.5L-5.7 -43.5L-6.2 -45L-5.4 -44.6Q-6 -47 -3.2 -48L-4.1 -48.1Q-2.7 -49.3 -.5 -49L-.8 -49.8Q3 -50 4.4 -48L4.1 -48.9Q6.6 -47 5.6 -44L6.3 -44.6L5.5 -41.7L6.1 -41.5L5.4 -39L4.7 -38L5.4 -37.5L3.7 -36L4 -32Z",
);
const trouser = path(
  "M-5.2 -1Q-6 7 -4.7 14L-4 18L-4.7 21L-4.1 24Q.4 27 4.1 24L4 21L4.9 14L5.8 1Q4 -6 -5.2 -1Z",
);
const lower = path(
  "M-4 -1L-4.6 3L-4 6L-4.2 9L-3 18L-3.6 20L-3 22L-3.2 24H3.2L3.5 22L2.8 20L3.9 10L4.1 5L4.6 3L4 -1Z",
);
const boot = path("M-2.6 -2H2.9L3.2 4Q2.9 4.9 -2.7 4.3L-3.3 2Z");
const armA = path(
  "M-3.6 1Q-3.3 -4 1 -3.2Q4.1 -2.4 3.6 2L3.1 9L3.7 10L3.3 13L3.9 15Q3.3 19 -.5 19Q-3.2 18 -3 15L-3.5 13Z",
);
const armB = path(
  "M-3 -1L-3.6 4L-2.9 8L-2.7 13L-1.6 13L-1.8 15L-2.3 16L-2 19L-1.5 18L-1.3 20Q.5 21 1.7 19L2.1 16L1.7 13L2.3 13L3 7L3.6 3L3 0Z",
);
// Fixed pose for the last frame of the walk.
function person(phase = 0.33, stop = 0) {
  const b = phase * P * 2,
    amp = 1 - stop,
    hipY = -49.3 + amp * (1.16 * cos(2 * b - 0.9) - 0.15),
    sway = 1.51 * sin(b - 0.24) * amp,
    twist = cos(b) * amp;
  let arms = "",
    legs = "";
  for (let s of [-1, 1]) {
    const c = (phase + (s === -1 ? 0.5 : 0)) % 1,
      z = cos(c * P * 2) * amp,
      sw = sin(c * P * 2) * amp;
    const planted = c < 0.58,
      transfer = planted ? 0 : (c - 0.58) / 0.42;
    const lift = amp * (planted ? 0 : Math.pow(sin(transfer * P), 1.25));
    const hip = [s * 4.53 + sway, hipY + s * sw * 0.48],
      ankle = [
        s * (6.35 - 1.95 * amp + lift * 1.3) + sway * 0.13,
        -4.4 - z * 3.1 - 9 * lift,
      ];
    const knee = [
      s * (5.14 - lift * 0.98) + sway * 0.58,
      hipY + 22.9 + z * 0.33 + lift * 1.35,
    ];
    legs +=
      limb(hip, knee, 24, trouser) +
      limb(knee, ankle, 24, lower) +
      g(...ankle, 1, rot(s * (4 + lift * 8), boot), 1 + lift * 0.48);
    const shoulder = [
      s * (10.55 + z * 0.64) + sway * 0.42,
      hipY - 24.8 + sw * 0.83,
    ];
    const elbow = [
      s * (13.9 + z * 1.2) + sway * 0.28,
      shoulder[1] + 16.5 - z * z,
    ];
    const hand = [
      s * (14.7 + z * 1.93) + sway * 0.25,
      elbow[1] + 16.5 - 2.2 * z * z + 2.4 * z,
    ];
    arms += limb(shoulder, elbow, 17, armA) + limb(elbow, hand, 17, armB);
  }
  return (
    legs +
    arms +
    g(sway, hipY, 1, rot(-1.6 * twist - 1.5 * sway, jacket)) +
    g(0.52 * sway, hipY, 1, rot(-1.2 * twist, head))
  );
}

const sid =
  "Q-14 -99 26 -90Q71 -79 75 -33L73 -23Q70 -19 78 -9L92 10Q95 16 81 18Q78 19 80 25L82 31L74 35Q82 39 78 44Q73 48 77 57C82 72 70 76 48 74Q23 70 22 96";
const arc = "M-67 96Q-53 70 -60 46C-79 8 -76 -44 -46 -71" + sid;
const ray = path(
  "M-77 96C-48 38 -119 14 -75 -55Q-60 -78 -31 -84C-71 -55 -78 -12 -60 25C-49 49 -46 78 -53 96Z",
);
const shape = (p, q) => {
  let trail = g(6 - 30 * p, 0, 1, fill(slate, ray)),
    red = g(6 - 30 * p - 33 * q, 0, 1, fill("#db3324", ray));
  let doorA = "L-6 69V-19L-50 -7V69L-67 96Z";
  let face = path(arc + doorA);
  return op(q, red) + op(p, trail) + fill(cream, face);
};
// Interpolation and two-bone inverse kinematics.
const ramp = (t, a, b) => {
  let u = clamp((t - a) / (b - a));
  return u ** 3 * (10 + u * (6 * u - 15));
};
const mm = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const diff = (a, b) => a.map((v, i) => v - b[i]),
  mag = (a) => Math.hypot(...a);
const add = (a, b, w = 1) => a.map((x, i) => x + b[i] * w);
const unit = (a) => a.map((v) => v / mag(a));
const dot = (a, b) => a.reduce((r, x, i) => r + x * b[i], 0);
const solve = (hip, ankle, pole, a, b) => {
  let dir = diff(ankle, hip),
    d = mag(dir),
    v = unit(dir),
    p = unit(add(pole, v, -dot(v, pole)));
  let r = (a * a + d * d - b * b) / (2 * d),
    h = Math.sqrt(Math.max(0.65, a * a - r * r));
  return add(add(hip, v, r), p, h);
};
function key(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    let [b, y, db] = pts[i],
      [a, x, da] = pts[i - 1];
    if (t <= b) {
      let u = (t - a) / (b - a);
      return (
        lerp(x, y, smooth(u)) + (b - a) * u * (1 - u) * ((1 - u) * da - u * db)
      );
    }
  }
  return pts.at(-1)[1];
}
// The timing grid uses 30 units per second. Each unit spans two 60 fps frames.
const step = 17.25;
const contact = (i) => (i <= 5 ? 18 + i * 36 : i === 6 ? 230 : 233);
const center = (t) =>
  key(t, [
    [-60, (-60 * 36) / step, 36 / step],
    [5 * step, 180, 36 / step],
    [6 * step, 214.2, 1.71],
    [7 * step, 231.5, 0.24],
    [131, 232.7, 0],
  ]);
function foot(t, s) {
  const off = s < 0 ? 1 : 0,
    ix = 2 * Math.floor((t / step - off) / 2) + off,
    c = (t / step - ix) / 2;
  let pos = (i) => [s * (i < 6 ? 3.5 : i === 6 ? 5.4 : 5.7), 0, contact(i)];
  let start = pos(ix),
    end = pos(ix + 2);
  const toe = 9.6,
    heel = 3.35,
    base = 4.3;
  let theta = 0,
    local = 0,
    a = start,
    dy = 0;
  if (ix < 6) {
    let power = ix === 5 ? 0.51 : 1;
    if (c < 0.09) {
      theta = 0.24 * (1 - ease(c, 0, 0.09));
      local = -heel;
    } else if (c < 0.61) {
      theta = -0.91 * power * ease(c, 0.395, 0.61);
      local = toe;
    } else {
      let u = (c - 0.61) / 0.39,
        b = ix === 5 ? 0.11 : 0.24;
      const z0 = toe * (1 - cos(0.91 * power)) + base * sin(0.91 * power),
        y0 = toe * sin(0.91 * power) + base * cos(0.91 * power);
      let last = -heel * (1 - cos(b)) - base * sin(b);
      a = mm(start, end, smooth(u));
      a[2] =
        start[2] +
        key(u, [
          [0, z0, 0],
          [0.22, z0 + 4 * power, 49 * power],
          [0.55, 0.56 * (end[2] - start[2]), (end[2] - start[2]) * 1.9],
          [0.87, end[2] - start[2] + last - 0.3, 12],
          [1, end[2] - start[2] + last, 0],
        ]);
      a[0] += s * 1.1 * sin(P * u);
      dy = key(u, [
        [0, y0 - base, 0],
        [0.24, 9.42 * power, 0],
        [0.64, 2.1 * power, -14 * power],
        [0.88, 1.8 * power, -3 * power],
        [1, base * cos(b) + heel * sin(b) - base, 0],
      ]);
      dy +=
        0.58 * sin(P * u) ** 2 +
        0.13 * power * ease(u, 0, 0.053) * (1 - ease(u, 0.08, 0.23));
      theta = key(u, [
        [0, -0.91 * power, 0],
        [0.12, -1.025 * power, 0],
        [0.7, 0.1 * power, 1.6 * power],
        [0.85, b + 0.05, 0],
        [1, b, 0],
      ]);
    }
  } else if (ix <= 7 && c < 0.09) {
    theta = (ix === 6 ? 0.24 : 0.11) * (1 - ease(c, 0, 0.09));
    local = -heel;
  }
  const ankle = [
    a[0],
    local ? base * cos(theta) - local * sin(theta) : base + dy,
    a[2] + local * (1 - cos(theta)) - base * sin(theta),
  ];
  const ground = (f, h = 0) => [
    ankle[0] + s * 0.065 * f,
    ankle[1] + (h - base) * cos(theta) + f * sin(theta),
    ankle[2] + f * cos(theta) - (h - base) * sin(theta),
  ];
  return { ankle, ground, ix, c, theta };
}
function actor(t) {
  const b = (P * t) / step,
    A = 1 - ease(t, 92, 129),
    z = center(t);
  let sway = 1.94 * sin(b - 0.04) * A + 0.42 * ease(t, 106, 131);
  let y =
    49.55 -
    A * (1.05 * cos(2 * b - 1.42) + 0.45) -
    0.44 * ease(t, 116, 124) +
    0.44 * ease(t, 124, 134);
  const pelvis = [sway, y, z],
    torso = [0.72 * sway, y + 25.25, z + 3.46 * A],
    skull = [
      0.48 * sway + 0.24 * sin(b - 0.72) * A,
      y +
        36.25 -
        0.91 * A +
        A * (0.45 * cos(2 * b - 1.42) - 0.11 * sin(2 * b - 1.42)),
      z + (5.95 + 0.13 * sin(2 * b - 0.92)) * A,
    ];
  let sides = [];
  for (let s of [-1, 1]) {
    const leg = foot(t, s),
      hip = add(pelvis, [
        s * 4.43,
        0.67 * A * s * sin(b),
        s * 1.36 * A * cos(b),
      ]);
    const knee = solve(hip, leg.ankle, [s * 0.105, 0, 1], 23.73, 23.63);
    const arm = s * cos(b - 0.27) * A;
    const shoulder = add(torso, [
      s * 10.25,
      -0.86 * s * A * sin(b - 0.27),
      -s * 2.7 * cos(b - 0.21) * A,
    ]);
    const swing = -0.393 * arm - 0.129 + 0.1 * (1 - A);
    const bend =
      swing +
      0.367 -
      0.147 * arm -
      0.09 * sin(b - 0.22) * s * A -
      0.16 * (1 - A);
    const elbow = add(shoulder, [
      s * (3.25 + 0.8 * arm),
      -16.85 * cos(swing),
      16.85 * sin(swing),
    ]);
    const hand = add(elbow, [
      s * (0.5 + 1.6 * arm),
      -14.1 * cos(bend),
      14.1 * sin(bend),
    ]);
    sides.push({ s, leg, hip, knee, shoulder, elbow, hand });
  }
  return { pelvis, torso, skull, sides, A, b };
}

// Anatomical sections, in local space relative to the base of the skull.
// Each section gives height, half-width, posterior and anterior limits, and optional fore-aft offset.
const faceRings = [
  [1.32, 1.08, 3.54, 5.06],
  [1.49, 1.92, 1.4, 5.56],
  [1.84, 2.52, 0.46, 5.78],
  [2.46, 3.37, -0.66, 5.75],
  [3.0, 3.74, -2.16, 5.43],
  [3.38, 4.0, -3.56, 5.67],
  [3.66, 4.16, -4.06, 5.82],
  [3.91, 4.28, -4.69, 5.46],
  [4.15, 4.43, -4.94, 5.93],
  [4.59, 4.58, -5.24, 5.61],
  [5.19, 4.71, -5.51, 5.42],
  [5.82, 4.78, -5.62, 5.33],
  [6.62, 4.85, -5.74, 5.11],
  [7.38, 4.83, -5.83, 5.49],
  [7.89, 4.8, -5.77, 5.66],
  [8.95, 4.71, -5.44, 5.34],
  [10.23, 4.43, -5.15, 4.93],
  [11.3, 3.95, -4.23, 4.32],
  [12.5, 2.5, -2.87, 2.69],
  [13.07, 0.6, -1, 0.88],
];
const hairRings = [
  [2.4, 1.6, -4.8, -3.1],
  [3.1, 3.2, -5.22, -2],
  [4.97, 4.1, -6.2, -0.25],
  [6.25, 4.96, -6.43, 0.2],
  [7.86, 5.01, -6.55, 2.85],
  [8.32, 5.21, -6.66, 3.09],
  [9.24, 5.3, -6.6, 4.35],
  [9.93, 5.31, -6.36, 5.55],
  [10.6, 5.34, -5.98, 5.99],
  [11.53, 5.15, -5.38, 6.11],
  [12.3, 4.65, -4.65, 5.57],
  [13.05, 3.77, -3.84, 4.39],
  [13.63, 2.43, -2.98, 3.43],
  [13.92, 0.86, -1.34, 1.59],
];
const facets = [
  [
    [-3.1, 12.9, 1.3],
    [-1.4, 14.32, 0.09],
    [2, 13.41, 3.8],
    [0, 12.3, 5.9],
  ],
  [
    [-3.91, 11, 2],
    [-1.2, 12.14, 5.74],
    [-3.14, 10.3, 4.5],
    [1, 10.3, 4.2],
  ],
  [
    [0.92, 12, 4.2],
    [1.36, 12.74, 4.7],
    [2, 11.8, 6.07],
    [2.6, 11.23, 2.1],
  ],
  [
    [-4.1, 11, -2.5],
    [-3.1, 11.58, -5.34],
    [0.8, 13.47, -2.45],
    [1, 10, -4],
  ],
  [
    [-4.3, 5.8, -1.2],
    [-4.7, 7, -3.98],
    [-4.3, 4.25, -2.44],
    [-1.5, 3.7, -3.4],
  ],
  [
    [4.92, 7.5, -1.48],
    [5.43, 6.23, -1.56],
    [4.1, 5.23, -1.6],
    [3.85, 7.1, -1.2],
  ],
  [
    [0, 5.89, -6.15],
    [0.9, 5.31, -6.24],
    [1, 4.65, -4.91],
    [-1.99, 4.6, -5.53],
  ],
];
const ring = ([y, w, z0, z1, x0 = 0], n = 24) =>
  Array.from({ length: n }, (_, i) => [
    x0 + w * sin((i * 2 * P) / n),
    y,
    (z0 + z1) / 2 + ((z1 - z0) / 2) * cos((i * 2 * P) / n),
  ]);
const lumps = [
  faceRings,
  hairRings,
  [
    [4.94, 0.39, 4.3, 5.5],
    [5.28, 1.2, 4.1, 6.75],
    [5.6, 0.93, 4.5, 6.99],
    [6.1, 0.71, 4.35, 6.44],
    [7.52, 0.67, 4.2, 5.48],
  ],
  ...[-1, 1].map((s) => [
    [4.06, 0.43, -0.4, 0.31, s * 4.4],
    [5.6, 0.79, -1.3, 0.74, s * 4.6],
    [6.31, 0.69, -1.21, 0.81, s * 4.68],
    [6.94, 0.44, -0.94, 0.42, s * 4.58],
  ]),
].map((ls) => ls.map((row) => ring(row)));
function headForm(t, pose, proj) {
  const { skull, torso, A, b } = pose;
  const yaw = 0.048 * A * sin(b - 0.47) - 0.051 * sin(P * ramp(t, 39, 90));
  const pitch =
    0.043 * A +
    0.014 * A * sin(2 * b - 1.85) -
    0.057 * sin(P * ramp(t, 72, 126));
  const roll = 0.019 * sin(b - 0.43) * A;
  function vertex([x, y, z]) {
    const f = z * cos(pitch) + y * sin(pitch),
      h = y * cos(pitch) - z * sin(pitch);
    const u = x * cos(yaw) + f * sin(yaw),
      v = f * cos(yaw) - x * sin(yaw);
    return proj([
      skull[0] + u * cos(roll) - h * sin(roll),
      skull[1] + h * cos(roll) + u * sin(roll),
      skull[2] + v,
    ]).slice(0, 2);
  }
  let groups = [];
  for (const rings of lumps) {
    let prev = null;
    for (const r of rings) {
      let curr = r.map(vertex);
      if (prev) groups.push(hull(prev.concat(curr)));
      prev = curr;
    }
  }
  for (const piece of facets) groups.push(hull(piece.map(vertex)));
  const baseRing = ring([4, 3.8, -3.49, 4.88]).map((p) =>
    proj(add(torso, p)).slice(0, 2),
  );
  const neckRing = ring([4.3, 3.14, -4.24, 2.46]).map(vertex);
  groups.push(hull(baseRing.concat(neckRing)));
  // A single nonzero fill eliminates raster seams between the sections.
  return (
    '<path d="' +
    groups.map((p) => p.split(' d="')[1].split('"')[0]).join("") +
    '"/>'
  );
}

function coatForm(pose, proj) {
  const { pelvis, torso, sides, A, b } = pose;
  const axis = diff(sides[1].shoulder, sides[0].shoulder);
  let out = [],
    prev;
  for (const row of [
    [-2.1, 9.7, -6.49, 6.7],
    [1, 9.3, -6.4, 6.9],
    [5, 8.5, -5.7, 6.64],
    [6, 8.87, -5.98, 6.5],
    [8, 8.56, -5.74, 6.48],
    [15, 9.31, -6.48, 6.85],
    [20.7, 10.22, -7.12, 6.73],
    [24.3, 11.84, -7.03, 6.6],
    [26.8, 11.64, -6.53, 6.26],
    [28.33, 9.99, -5.9, 5.7],
    [30.4, 6.19, -5.1, 5.03],
    [31.23, 6.51, -5.66, 5.25],
    [33.67, 7.05, -6.42, 5.24],
    [34.42, 6.75, -6.47, 5.16],
  ]) {
    const [y] = row,
      q = ease(y, 4, 26),
      p = mm(pelvis, torso, y / 25.25);
    const belt = ring(row).map(([x, h, z]) => {
      let f = ease(y, 29, 34),
        lean = z < 0 ? 0 : 1;
      return proj([
        p[0] + x,
        p[1] + (q * axis[1] * x) / 20.5 - f * (0.18 * z + lean * 0.36),
        p[2] + z + x * lerp(0.112 * A * cos(b), axis[2] / 20.5, q),
      ]).slice(0, 2);
    });
    if (prev) out.push(hull(prev.concat(belt)));
    prev = belt;
  }
  return (
    '<path d="' +
    out.map((p) => p.split(' d="')[1].split('"')[0]).join("") +
    '"/>'
  );
}
function hull(pts) {
  let x = pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const row = (r) => {
    let a = [];
    for (let p of r) {
      while (a.length >= 2) {
        let i = a.at(-2),
          j = a.at(-1);
        if ((j[0] - i[0]) * (p[1] - i[1]) - (j[1] - i[1]) * (p[0] - i[0]) > 0)
          break;
        a.pop();
      }
      a.push(p);
    }
    a.pop();
    return a;
  };
  return poly(row(x).concat(row([...x].reverse())));
}
function draw(t, cam) {
  const pose = actor(t),
    { pelvis, torso, skull, sides, A, b } = pose,
    view = sin(cam.angle);
  const proj = ([x, y, z]) => {
    if (cam.shadow) {
      x += y * 1.52 * view;
      z -= y * cam.long;
      y = 0;
    }
    let d = z - cam.z,
      f = cam.scale / (1 + (d * cos(cam.angle) - x * view) / cam.distance);
    return [
      cam.x + f * (x * cos(cam.angle) + d * view),
      cam.h + f * (cam.height - y),
      f,
    ];
  };
  function rig(a, b, baseHeight, form, width = 1) {
    let u = proj(a),
      v = proj(b),
      k = (width * (u[2] + v[2])) / 2;
    return g(
      u[0],
      u[1],
      1,
      rot(
        (-Math.atan2(v[0] - u[0], v[1] - u[1]) * 180) / P,
        g(0, 0, k, form, Math.hypot(u[1] - v[1], u[0] - v[0]) / baseHeight),
      ),
    );
  }
  let result = "",
    joints = [];
  for (let { s, hip, leg, knee, shoulder, elbow, hand } of sides) {
    let toe = leg.ground(9.6),
      heel = leg.ground(-3.35);
    let shoePTS = [
      [-3.35, 0],
      [-3.35, 3.8],
      [-1.4, 6.3],
      [2.5, 6.2],
      [4.3, 3.5],
      [8.6, 2.4],
      [9.6, 1.3],
      [9.6, 0.38],
      [8.6, 0],
      [4.7, 0],
      [3, 0.45],
      [1, 0],
    ];
    const [kx, ky, ks] = proj(knee);
    result += circle(kx, ky, 4.24 * ks);
    let boot = hull(
      shoePTS.flatMap(([z, h]) =>
        [1, -1].map((s) =>
          proj(add(leg.ground(z, h), [s * (z > 8.5 ? 1.9 : 2.91), 0, 0])).slice(
            0,
            2,
          ),
        ),
      ),
    );
    result +=
      rig(hip, knee, 24, trouser, 1.04) +
      rig(knee, leg.ankle, 24, lower, 1) +
      boot;
    result += rig(shoulder, elbow, 17, armA) + rig(elbow, hand, 14, armB);
    joints.push({ toe: proj(toe), heel: proj(heel), top: proj(leg.ankle), s });
  }
  result += coatForm(pose, proj);
  result += headForm(t, pose, proj);
  return { result, joints, proj };
}

// Swing from the side to a rear view as the door resolves into the logo.
const camera = (t) => {
  let pull = ramp(t, 21, 130),
    k = ramp(t, 42, 131),
    ang = 1.415 * (1 - ramp(t, 25, 97)),
    z = center(t);
  let x = key(t, [
    [0, 430, 10.8],
    [29, 735, 10.3],
    [56, 917, 3.8],
    [78, 955, 0.25],
    [112, 950.15, 0],
  ]);
  let scale = 5.46 * Math.exp(-0.00215 * z) * Math.pow(1.1032 / 3.312, k);
  let height = lerp(64, 58, pull);
  let h = lerp(440, 393 + 70 * 1.97 - 58 * 1.1032, pull);
  return {
    x,
    h,
    scale: lerp(scale, 1.1032, ease(t, 111, 133)),
    height,
    z,
    distance: (520 * 5.46) / scale,
    angle: ang,
  };
};
function act(t) {
  let cam = camera(t),
    { result, joints, proj } = draw(t, cam);
  let settle = ease(t, 123, 136),
    fade = ease(t, 0, 10) * (1 - ease(t, 207, 224));
  let a = ramp(t, 17, 134);
  let size = 1.97 * Math.pow(25, 1 - a),
    mx = 960 - 5 * 1.97,
    my = lerp(788, 393 + 1.97 * 70, a);
  let back = g(
    mx + 28 * size,
    my - 70 * size,
    size,
    shape(ease(t, 97, 128), ease(t, 111, 143)),
  );
  let floor = "",
    slabs = "";
  const shadow = ease(t, 68, 109);
  for (let { heel, toe, top, s } of joints) {
    let alpha = ease(
      Math.min(
        cam.height - (heel[1] - cam.h) / heel[2],
        cam.height - (toe[1] - cam.h) / toe[2],
      ),
      0,
      8,
    );
    let fy = cam.h + top[2] * cam.height;
    let midx = (toe[0] + heel[0]) * 0.5;
    let contactX = lerp(heel[0], toe[0], ease(heel[1] - toe[1], -7, 7));
    floor += op(
      (1 - alpha) * 0.45,
      '<ellipse cx="' +
        contactX +
        '" cy="' +
        fy +
        '" rx="' +
        top[2] * 6.4 +
        '" ry="' +
        top[2] * 0.94 +
        '" fill="#1e0a09" />',
    );
    let fx = lerp(midx, mx, shadow),
      front = lerp(fy - 1.4 * cam.scale, my - 1.6 * size, ease(t, 106, 135));
    let w = lerp(3 * top[2], 4.3 * size, shadow),
      fw = lerp(21, 14 * size, shadow);
    let bx = lerp(midx - 5, mx, shadow),
      by = lerp(fy + 112, my + 26 * size, shadow);
    slabs += poly([
      [fx - w, front],
      [fx + w, front],
      [bx + fw, by],
      [bx - fw, by],
    ]);
  }
  let legs =
    op(1 - ease(settle, 0.36, 1), result) +
    op(ease(settle, 0, 0.68), g(mx, my, 1.1032, person(0.25, 0.48)));
  let name = g(
    960,
    660,
    0.96,
    op(ease(t, 130, 148), g(0, 8 * (1 - ease(t, 130, 148)), 1, wordmark.head)) +
      op(ease(t, 139, 158), wordmark.sub),
  );
  const reflection =
    t >= 91
      ? ""
      : op(
          0.38 * (1 - ease(t, 62, 91)),
          fill(
            signal,
            draw(t, {
              ...cam,
              shadow: true,
              long: 1.95 - 1.09 * ramp(t, 43, 86),
            }).result,
          ),
        );
  let bottom = cam.h + cam.height * cam.scale;
  let cast =
    '<defs><linearGradient id="shade" x1="0" x2="0" y1="' +
    (bottom - 7) +
    '" y2="' +
    (bottom + cam.scale * 21) +
    '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="0.62" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="light" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080"><rect width="1920" height="1080" fill="url(#shade)"/></mask></defs><g mask="url(#light)">' +
    reflection +
    "</g>";
  let action =
    cast +
    op(1 - shadow, floor) +
    op(shadow, fill(signal, slabs)) +
    back +
    fill(signal, legs) +
    fill(cream, name);
  return vec(
    1920,
    1080,
    fill(coal, rect(0, 0, 1920, 1080)) + op(fade, action),
    cream,
  );
}

const { spawn } = require("node:child_process");
const { once } = require("node:events");
async function render(file) {
  if (!file || require("node:fs").existsSync(file))
    throw Error("Provide a new output path for the MP4.");
  const ff = spawn(
    "ffmpeg",
    [
      "-hide_banner",
      "-v",
      "error",
      "-n",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "-s",
      "1920x1080",
      "-r",
      "60",
      "-i",
      "pipe:0",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-threads",
      "4",
      "-crf",
      "14",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      file,
    ],
    { windowsHide: true, stdio: ["pipe", "ignore", "inherit"] },
  );
  const end = once(ff, "exit");
  let last = "";
  for (let t = 0; t < 450; t++) {
    if (t <= 320 || t >= 414)
      last = await sharp(Buffer.from(act(t / 2)))
        .removeAlpha()
        .raw()
        .toBuffer();
    if (last.length !== 1920 * 1080 * 3) throw Error("frame size");
    if (!ff.stdin.write(last)) await once(ff.stdin, "drain");
  }
  ff.stdin.end();
  let [code] = await end;
  if (code) throw Error(code);
  console.log("Rendered " + file);
}
render(process.argv[2]);
