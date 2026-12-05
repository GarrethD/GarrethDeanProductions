type Point = { x: number; y: number };
type Curve = { root: Point; lower: Point; upper: Point; tip: Point };

const roots = [
  [-.07, .90, .14, .88, .22, .39, .48, .47, 42, .49],
  [.15, 1.09, -.04, .71, .31, .70, .29, .17, 37, .57],
  [-.10, .41, .12, .17, .18, .53, .42, .34, 30, .30],
  [.39, -.13, .57, .15, .16, .34, .34, .65, 36, .44],
  [.77, -.12, .92, .16, .54, .08, .60, .51, 39, .58],
  [1.10, .23, .95, .48, .76, .13, .70, .62, 33, .36],
  [1.11, .90, .84, .98, .83, .51, .49, .61, 43, .64],
  [.62, 1.13, .85, .79, .37, .83, .59, .29, 47, .69],
  [.98, 1.05, 1.05, .73, .71, .96, .78, .38, 29, .23],
  [.12, -.10, .18, .41, .70, .31, .55, .28, 27, .20],
  [.35, 1.10, .42, .62, .68, .87, .70, .43, 26, .24],
];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function noise(index: number) {
  const sample = Math.sin((index + 1) * 127.1) * 43758.5453;
  return sample - Math.floor(sample);
}

function at(curve: Curve, t: number): Point {
  const remain = 1 - t;
  const a = remain ** 3;
  const b = 3 * remain * remain * t;
  const c = 3 * remain * t * t;
  const d = t ** 3;
  return {
    x: a * curve.root.x + b * curve.lower.x + c * curve.upper.x + d * curve.tip.x,
    y: a * curve.root.y + b * curve.lower.y + c * curve.upper.y + d * curve.tip.y,
  };
}

function bend(curve: Curve, t: number, life: number): Point {
  const point = at(curve, t);
  const dx = curve.tip.x - curve.root.x;
  const dy = curve.tip.y - curve.root.y;
  const length = Math.hypot(dx, dy) || 1;
  const wave = Math.min(33, length * .078) * t ** 1.16 * Math.sin(t * 9.5 + life * .98);
  return { x: point.x - dy / length * wave, y: point.y + dx / length * wave };
}

function scorch(x: number, purgeAge: number) {
  const age = purgeAge - (.17 + x * .87);
  return smooth(age / .14) * (1 - smooth((age - .15) / .68));
}

export function createGrowthRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const { width, height } = canvas;
  const cellWidth = 6;
  const cellHeight = 8;
  const columns = width / cellWidth;
  const rows = height / cellHeight;
  const cells = columns * rows;
  const glyphs = " .:;=+*#%@01X";
  const tones = [
    "#281720", "#51303d", "#8d4a56", "#c77779", "#edb6aa",
    "#241b28", "#56424e", "#8d6a71", "#c6a19b", "#f0d7c6",
    "#39141c", "#721e2a", "#b93438", "#ef6461", "#ffae91",
    "#451515", "#922918", "#eb4c23", "#ff9238", "#ffe4a0",
    "#4e202c", "#933a44", "#c65359", "#f18a7d", "#ffc0a0",
  ];
  const atlas = document.createElement("canvas");
  atlas.width = glyphs.length * cellWidth;
  atlas.height = tones.length * cellHeight;
  const ink = atlas.getContext("2d");
  if (!ink) return;
  ink.font = "8px monospace";
  ink.textBaseline = "middle";
  tones.forEach((tone, row) => {
    ink.fillStyle = tone;
    for (let glyph = 1; glyph < glyphs.length; glyph++) {
      ink.fillText(glyphs[glyph], glyph * cellWidth, (row + .5) * cellHeight);
    }
  });

  const depths = new Float32Array(cells);
  const texture = Float32Array.from({ length: cells }, (_, index) => noise(index));
  const marks = new Uint8Array(cells);
  const shades = new Uint8Array(cells);
  const particles = Array.from({ length: 155 }, (_, i) => ({
    born: .10 + noise(4 * i) * 1.2,
    rise: .15 + noise(4 * i + 1) * .5,
    drift: (noise(4 * i + 2) - .54) * .39,
    height: .46 + noise(4 * i + 3) * .55,
  }));

  const drawMark = (glyph: number, shade: number, column: number, row: number) => {
    context.drawImage(atlas, glyph * cellWidth, shade * cellHeight, cellWidth, cellHeight,
      column * cellWidth, row * cellHeight, cellWidth, cellHeight);
  };

  function stamp(point: Point, nx: number, ny: number, radius: number, depth: number, ridge: number, heat: number, scar: number, tip: number) {
    const left = Math.max(0, Math.floor((point.x - radius) / cellWidth));
    const right = Math.min(columns - 1, Math.floor((point.x + radius) / cellWidth));
    const top = Math.max(0, Math.floor((point.y - radius) / cellHeight));
    const bottom = Math.min(rows - 1, Math.floor((point.y + radius) / cellHeight));

    for (let row = top; row <= bottom; row++) {
      const dy = ((row + .5) * cellHeight - point.y) / radius;
      for (let column = left; column <= right; column++) {
        const dx = ((column + .5) * cellWidth - point.x) / radius;
        const distance = dx * dx + dy * dy;
        if (distance > 1) continue;

        const index = row * columns + column;
        const roundness = Math.sqrt(1 - distance);
        const surface = depth + roundness * radius * .008;
        if (surface <= depths[index]) continue;
        depths[index] = surface;

        const cross = dx * nx + dy * ny;
        const glint = Math.max(0, 1 - Math.abs(cross + .36) * 3);
        const light = (.19 + .38 * roundness + .24 * glint + .16 * ridge
          + (texture[index] - .5) * .24 + heat * .19 + tip * .19) * (1 - .63 * scar);
        const level = Math.round(clamp(light) * 9);
        const palette = tip > .47 ? 20 : cross < -.29 ? 5 : heat > .28 || (cross > .28 && ridge > .54) ? 10 : 0;
        marks[index] = level > 5 && texture[index] > .83 ? 10 + index % 3 : level;
        shades[index] = palette + Math.floor(level / 2);
      }
    }
  }

  function tube(curve: Curve, reach: number, size: number, depth: number, life: number, strike: number, purgeAge: number, steps: number) {
    let point = curve.root;
    for (let step = 1; step <= steps; step++) {
      const t = reach * step / steps;
      const next = bend(curve, t, life);
      const dx = next.x - point.x;
      const dy = next.y - point.y;
      const length = Math.hypot(dx, dy) || 1;
      const ridge = .5 + .5 * Math.cos(t * 72 + life * .9);
      const scar = scorch(clamp(point.x / width), purgeAge);
      const near = strike * t ** 2.7;
      const radius = Math.max(3, size * ((1 - t) ** .68 * (.86 + ridge * .19) + 1.72 * near) * (1 - .66 * scar));
      stamp(next, -dy / length, dx / length, radius, depth + near * .91 + t * .1, ridge, near, scar, smooth((t - .76) / .21));
      point = next;
    }
  }

  function flame(purgeAge: number) {
    if (purgeAge < 0 || purgeAge >= 2.05) return;

    const front = -.12 + purgeAge * 1.19;
    const time = purgeAge * 11;
    for (let row = 0; row < rows; row++) {
      const y = row / rows;
      const wave = .046 * Math.sin(y * 10 - time * .66) + .022 * Math.sin(y * 35 + time);
      for (let column = 0; column < columns; column++) {
        const x = column / columns;
        const trail = front - x + wave;
        if (trail < -.025 || trail > .55) continue;
        const index = row * columns + column;
        const turbulence = .21 * Math.sin(x * 49 + y * 18 - time)
          + .14 * Math.sin(x * 99 - y * 23 + time * 1.35);
        const crest = Math.min(smooth((trail + .025) / .10), 1 - smooth((trail - .13) / .42));
        const tongue = smooth((y - .18 + turbulence) / .56);
        const heat = crest * (.31 + .59 * tongue + turbulence + (texture[index] - .5) * .36);
        if (heat < .16) continue;
        const level = Math.round(clamp(heat * 1.25) * 9);
        marks[index] = level;
        shades[index] = 15 + Math.floor(level / 2);
      }
    }

    for (const ember of particles) {
      const age = purgeAge - ember.born;
      if (age < 0 || age > .81) continue;
      const x = Math.floor((-.18 + ember.born * 1.19 + ember.drift * age) * columns);
      const y = Math.floor((ember.height - ember.rise * age) * rows);
      if (x >= 0 && x < columns && y >= 0 && y < rows) {
        const index = y * columns + x;
        marks[index] = age < .32 ? 7 : 3;
        shades[index] = age < .32 ? 19 : 17;
      }
    }
  }

  return (time: number, target: Point, focus: number, impact: Point, lashAge: number, purgeAge: number) => {
    depths.fill(-Infinity);
    marks.fill(0);

    roots.forEach(([rx, ry, lx, ly, ux, uy, tx, ty, size, depth], index) => {
      const life = time + index * .91;
      const age = lashAge - index * .015;
      const leading = (index + Math.floor(impact.x * 3)) % 3 === 0;
      const strike = smooth(age / .16) * (1 - smooth((age - .17) / .56))
        * (leading ? .84 + .16 * noise(index) : .22 + .27 * noise(index));
      const pull = focus * (.47 + .41 * noise(index + 15));
      const spread = (index - (roots.length - 1) / 2) * .034;
      const tipX = mix(tx + .058 * Math.sin(life * 1.14), target.x + spread, pull);
      const tipY = mix(ty + .10 * Math.cos(life * .94), target.y + .085 * Math.sin(index * 2.1), pull);
      const recoil = scorch(clamp(tipX), purgeAge) * .30;
      const curve: Curve = {
        root: { x: rx * width, y: ry * height },
        lower: { x: (lx + .024 * Math.sin(life)) * width, y: (ly + .032 * Math.cos(life * .9)) * height },
        upper: {
          x: (ux + (target.x - tx) * pull * .45 + .041 * Math.cos(life * .76)) * width,
          y: (uy + (target.y - ty) * pull * .42 + .08 * Math.sin(life * 1.04)) * height,
        },
        tip: {
          x: mix(mix(tipX, rx, recoil), impact.x + spread * 1.58, strike) * width,
          y: mix(mix(tipY, ry, recoil), impact.y + .17 * Math.sin(index * 2.3), strike) * height,
        },
      };
      const grow = smooth((time - index * .105) / 1.70);
      const reach = clamp(.28 + grow * (.69 + .03 * Math.sin(life * .83)) + strike * .18);
      tube(curve, reach, size, depth, life, strike, purgeAge, 84);

      for (let branch = 0; branch < 2; branch++) {
        const joint = .32 + branch * .27 + .055 * noise(index + branch * 12);
        if (reach <= joint) continue;
        const start = bend(curve, joint, life);
        const next = bend(curve, joint + .025, life);
        const heading = Math.atan2(next.y - start.y, next.x - start.x) + (branch ? 1.03 : -1.05);
        const length = (56 + 70 * noise(index * 2 + branch)) * (1 + .26 * strike);
        const curl = .43 * Math.sin(life + branch * 2);
        const branchCurve: Curve = {
          root: start,
          lower: { x: start.x + Math.cos(heading) * length * .35, y: start.y + Math.sin(heading) * length * .35 },
          upper: { x: start.x + Math.cos(heading + curl) * length * .86, y: start.y + Math.sin(heading + curl) * length * .86 },
          tip: { x: start.x + Math.cos(heading + curl + .38) * length, y: start.y + Math.sin(heading + curl + .38) * length },
        };
        tube(branchCurve, smooth((reach - joint) * 2.7), size * .29, depth - .025, life, strike * .30, purgeAge, 26);
      }
    });
    flame(purgeAge);

    context.clearRect(0, 0, width, height);
    for (let index = 0; index < cells; index++) {
      const glyph = marks[index];
      const column = index % columns;
      const row = Math.floor(index / columns);
      if (glyph) {
        drawMark(glyph, shades[index], column, row);
      } else if (texture[index] > .985) {
        context.globalAlpha = .45;
        drawMark(1, texture[index] > .996 ? 11 : 2, column, row);
        context.globalAlpha = 1;
      }
    }
  };
}
