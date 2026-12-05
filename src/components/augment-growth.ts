type Point = { x: number; y: number };
type Curve = { root: Point; lower: Point; upper: Point; tip: Point };
type GrowthFrame = {
  time: number;
  target: Point;
  focus: number;
  impact: Point;
  lashAge: number;
  purgeAge: number;
  grip: number;
  releaseAge: number;
};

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

const purgeFireEnd = 1.8;
export const purgeRegrowthStart = 2.2;
const regrowthDuration = 1.45;
const regrowthStagger = .085;
export const purgeDuration = purgeRegrowthStart + regrowthDuration + (roots.length - 1) * regrowthStagger;

const cracks = [
  [[0, 0], [-13, -7], [-28, -10], [-42, -27], [-68, -33]],
  [[0, 0], [9, -15], [25, -23], [33, -47]],
  [[0, 0], [8, 15], [27, 24], [35, 40], [58, 52]],
  [[-28, -10], [-43, 2], [-64, 5]],
  [[27, 24], [48, 16], [67, 25]],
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
  const glyphs = " .:;=+*#%@01XoO/\\-|";
  const slash = glyphs.indexOf("/");
  const backslash = glyphs.indexOf("\\");
  const horizontal = glyphs.indexOf("-");
  const vertical = glyphs.indexOf("|");
  const tones = [
    "#341824", "#662c43", "#9c4a60", "#d47e88", "#f1aba8",
    "#31202c", "#66424e", "#a4717a", "#e5ada7", "#ffe2ce",
    "#3e1322", "#751c35", "#b53b50", "#eb6877", "#ffa38e",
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

  function stamp(point: Point, nx: number, ny: number, radius: number, depth: number,
    t: number, axialScale: number, ridge: number, near: number, scar: number) {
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
        const along = t + (dx * ny - dy * nx) * axialScale;
        const gloss = Math.max(0, 1 - Math.abs(cross + .38 + .13 * ridge) * 3.2);
        const streak = Math.max(0, 1 - Math.abs(cross + .64 - .12 * ridge) * 14);
        const grain = texture[index];
        // The narrow highlight follows the tube, and the ringed underside rolls into shadow.
        const cup = Math.abs((along * 13 + 1) % 1 - .5) * 3.3;
        const cupCross = Math.abs(cross - .40 + .16 * ridge) * 3.1;
        const rim = radius >= 16 && cup * cup + cupCross * cupCross < 1;
        const pit = rim && cup * cup + cupCross * cupCross < .36;
        const light = (.12 + .26 * roundness + .31 * gloss + .36 * streak * (.42 + grain * .58)
          + .18 * ridge + (grain - .5) * .20 + near * .23 + (rim ? .24 : 0)) * (1 - .68 * scar);
        const level = Math.round(clamp(light) * 9);
        const palette = gloss > .44 || streak > .5 ? 5 : rim || cross > .33 ? 10 : near > .24 ? 20 : 0;
        marks[index] = pit ? 2 : rim ? 13 + (level >= 7 ? 1 : 0) : level > 5 && grain > .83 ? 10 + index % 3 : level;
        shades[index] = palette + (pit ? 0 : Math.floor(level / 2));
      }
    }
  }

  function tube(curve: Curve, reach: number, size: number, depth: number, life: number, near: number, purgeAge: number, steps: number) {
    let point = curve.root;
    for (let step = 1; step <= steps; step++) {
      const t = reach * step / steps;
      const next = bend(curve, t, life);
      const dx = next.x - point.x;
      const dy = next.y - point.y;
      const length = Math.hypot(dx, dy) || 1;
      const ridge = .5 + .5 * Math.cos(t * 85 + life * .8);
      const scar = scorch(clamp(point.x / width), purgeAge);
      const swell = near * t ** 3.2;
      const radius = Math.max(3, size * ((1 - t) ** .66 * (.8 + ridge * .24) + 1.52 * swell) * (1 - .66 * scar));
      stamp(next, -dy / length, dx / length, radius, depth + swell * .91 + t * .08,
        t, Math.min(.25, radius * reach / (steps * length)), ridge, swell, scar);
      point = next;
    }
  }

  function filament(start: Point, end: Point, sag: number, life: number, purgeAge: number) {
    const steps = Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 3);
    for (let step = 1; step < steps; step++) {
      const t = step / steps;
      const x = mix(start.x, end.x, t);
      const y = mix(start.y, end.y, t) + 4 * t * (1 - t) * sag;
      const column = Math.floor(x / cellWidth);
      const row = Math.floor(y / cellHeight);
      if (column < 0 || column >= columns || row < 0 || row >= rows) continue;
      const index = row * columns + column;
      if (marks[index] || texture[index] < .20 || scorch(x / width, purgeAge) > .3) continue;
      const glint = Math.sin(t * 18 - life * 2) > .72;
      marks[index] = glint ? 3 : 1;
      shades[index] = glint ? 7 : 2;
    }
  }

  function spatter(impact: Point, age: number) {
    const flight = age - .38;
    if (flight < 0 || flight > .5) return;
    for (let i = 0; i < 38; i++) {
      const angle = noise(i + 303) * Math.PI * 2;
      const spread = noise(i + 390);
      const radius = 20 + spread * (24 + 360 * flight);
      const x = Math.floor((impact.x * width + Math.cos(angle) * radius) / cellWidth);
      const y = Math.floor((impact.y * height + Math.sin(angle) * radius * .70 + flight ** 2 * 106) / cellHeight);
      if (x < 0 || x >= columns || y < 0 || y >= rows || flight > .19 + spread * .31) continue;
      const index = y * columns + x;
      marks[index] = flight < .14 ? 4 + i % 4 : 1 + i % 3;
      shades[index] = flight < .14 ? 23 + i % 2 : 11 + i % 3;
    }
  }

  const crackGlass = (impact: Point, age: number) => {
    const elapsed = age - .42;
    if (elapsed < 0 || elapsed >= 1.03) return;
    const angle = (noise(Math.round(impact.x * columns + impact.y * rows * columns)) - .5) * 1.15;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const opacity = .72 * smooth(elapsed / .085) * (1 - smooth((elapsed - .32) / .71));

    cracks.forEach((path, index) => {
      const progress = smooth((elapsed - (index < 3 ? 0 : .11)) / .22) * (path.length - 1);
      context.globalAlpha = index < 3 ? opacity : opacity * .58;
      let previousCell = -1;
      for (let i = 0; i < progress; i++) {
        const [x, y] = path[i];
        const [nextX, nextY] = path[i + 1];
        const dx = (nextX - x) * cos - (nextY - y) * sin;
        const dy = (nextX - x) * sin + (nextY - y) * cos;
        const glyph = Math.abs(dx) > Math.abs(dy) * 2 ? horizontal
          : Math.abs(dy) > Math.abs(dx) * 2 ? vertical : dx * dy > 0 ? backslash : slash;
        const steps = Math.ceil(Math.hypot(dx, dy) / 3);
        for (let step = 0; step <= steps * Math.min(1, progress - i); step++) {
          const column = Math.floor((impact.x * width + x * cos - y * sin + dx * step / steps) / cellWidth);
          const row = Math.floor((impact.y * height + x * sin + y * cos + dy * step / steps) / cellHeight);
          const cell = row * columns + column;
          if (column < 0 || column >= columns || row < 0 || row >= rows || cell === previousCell) continue;
          drawMark(glyph, index < 3 ? 8 : 7, column, row);
          previousCell = cell;
        }
      }
    });
    context.globalAlpha = 1;
  };

  function flame(purgeAge: number) {
    const front = -.12 + purgeAge * 1.19;
    const time = purgeAge * 11;
    for (let row = 0; row < rows; row++) {
      const y = row / rows;
      const wave = .046 * Math.sin(y * 10 - time * .66) + .022 * Math.sin(y * 35 + time);
      for (let column = 0; column < columns; column++) {
        const x = column / columns;
        const trail = front - x + wave;
        const index = row * columns + column;
        if (trail > .12 + texture[index] * .10) marks[index] = 0;
        if (trail < -.025 || trail > .55) continue;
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

  return ({ time, target, focus, impact, lashAge, purgeAge, grip, releaseAge }: GrowthFrame) => {
    context.clearRect(0, 0, width, height);
    if (purgeAge >= purgeFireEnd && purgeAge < purgeRegrowthStart) return;

    const burning = purgeAge >= 0 && purgeAge < purgeFireEnd;
    const regrowthAge = purgeAge < purgeRegrowthStart ? Infinity : purgeAge - purgeRegrowthStart;
    depths.fill(-Infinity);
    marks.fill(0);

    const spring = releaseAge < .8 ? Math.exp(-5.4 * releaseAge) * Math.cos(releaseAge * 16) : 0;
    const drag = smooth(grip) * (releaseAge === Infinity ? 1 : spring);
    const threads: { start: Point; end: Point; sag: number }[] = [];

    roots.forEach(([rx, ry, lx, ly, ux, uy, tx, ty, size, depth], index) => {
      const regrowth = smooth((regrowthAge - index * regrowthStagger) / regrowthDuration);
      if (regrowth === 0) return;
      const leading = (index + Math.floor(impact.x * 3)) % 3 === 0;
      const age = lashAge - noise(index + 78) * .065 - (leading ? 0 : .065);
      const weight = leading ? .90 + .10 * noise(index) : .29 + .23 * noise(index);
      const coil = smooth(age / .24) * (1 - smooth((age - .265) / .12)) * weight;
      const strike = smooth((age - .265) / .13) * (1 - smooth((age - .42) / .51)) * weight;
      const overshoot = smooth((age - .35) / .06) * (1 - smooth((age - .41) / .15));
      const follow = drag * weight * (1 - coil);
      const near = Math.max(strike, Math.max(0, follow) * .57);
      const life = time + index * .91 + coil * 1.48 + strike * 2.45;
      const pull = focus * (.47 + .41 * noise(index + 15));
      const spread = (index - (roots.length - 1) / 2) * .034;
      const tipX = mix(tx + .058 * Math.sin(life * 1.14), target.x + spread, pull);
      const tipY = mix(ty + .10 * Math.cos(life * .94), target.y + .085 * Math.sin(index * 2.1), pull);
      const recoil = scorch(clamp(tipX), purgeAge) * .30;
      const curl = (index % 2 ? 1 : -1) * coil;
      const queuedX = mix(tipX, rx, coil * .67 + recoil) + (ty - ry) * curl * .16;
      const queuedY = mix(tipY, ry, coil * .67 + recoil) - (tx - rx) * curl * .20;
      const hitX = impact.x + spread * .95 + (impact.x - rx) * overshoot * .17;
      const hitY = impact.y + .089 * Math.sin(index * 2.3) + (impact.y - ry) * overshoot * .20;
      const tip = {
        x: mix(mix(queuedX, hitX, strike), target.x + spread * .63, follow) * width,
        y: mix(mix(queuedY, hitY, strike), target.y + .063 * Math.sin(index * 2.3), follow) * height,
      };
      const curve: Curve = {
        root: { x: rx * width, y: ry * height },
        lower: {
          x: (lx + .024 * Math.sin(life) + curl * .074) * width,
          y: (ly + .032 * Math.cos(life * .9) - curl * .093) * height,
        },
        upper: {
          x: mix((ux + (target.x - tx) * pull * .45 + .041 * Math.cos(life * .76) - curl * .14) * width, tip.x, near * .58),
          y: mix((uy + (target.y - ty) * pull * .42 + .08 * Math.sin(life * 1.04) + curl * .13) * height, tip.y, near * .58),
        },
        tip,
      };
      const grow = smooth((time - index * .105) / 1.70);
      const reach = regrowth * clamp(.28 + grow * (.69 + .03 * Math.sin(life * .83)) + near * .70 - coil * .14);
      tube(curve, reach, size * (1 + coil * .23) * mix(.45, 1, regrowth), depth, life, near, purgeAge, 84);

      for (let branch = 0; branch < 2; branch++) {
        const joint = .32 + branch * .27 + .055 * noise(index + branch * 12);
        if (reach <= joint) continue;
        const start = bend(curve, joint, life);
        const next = bend(curve, joint + .025, life);
        const heading = Math.atan2(next.y - start.y, next.x - start.x) + (branch ? 1.03 : -1.05);
        const length = (56 + 70 * noise(index * 2 + branch)) * (1 + .44 * near - .37 * coil);
        const curl = .58 * Math.sin(life + branch * 2) + coil * .73;
        const branchCurve: Curve = {
          root: start,
          lower: { x: start.x + Math.cos(heading) * length * .35, y: start.y + Math.sin(heading) * length * .35 },
          upper: { x: start.x + Math.cos(heading + curl) * length * .86, y: start.y + Math.sin(heading + curl) * length * .86 },
          tip: { x: start.x + Math.cos(heading + curl + .38) * length, y: start.y + Math.sin(heading + curl + .38) * length },
        };
        const branchReach = smooth((reach - joint) * 2.7);
        tube(branchCurve, branchReach, size * .29, depth - .025, life, near * .32, purgeAge, 26);
        if (branch === 0 && branchReach > .4) {
          threads.push({ start: bend(branchCurve, branchReach * .8, life),
            end: bend(curve, reach * .88, life), sag: 17 + 10 * Math.sin(life * .7) - 13 * near });
        }
      }
    });
    for (const { start, end, sag } of threads) filament(start, end, sag, time, purgeAge);
    spatter(impact, lashAge);
    if (burning) flame(purgeAge);

    const pulse = smooth((lashAge - .37) / .055) * (1 - smooth((lashAge - .43) / .17));
    const hitColumn = impact.x * columns;
    const hitRow = impact.y * rows;
    const grainOpacity = burning ? 0 : .45 * smooth(regrowthAge / regrowthDuration);
    for (let index = 0; index < cells; index++) {
      const glyph = marks[index];
      const column = index % columns;
      const row = Math.floor(index / columns);
      if (glyph) {
        const warp = pulse * (1 - Math.abs(column - hitColumn) / 34) * (1 - Math.abs(row - hitRow) / 18);
        const tear = pulse > 0 && Math.abs(row - hitRow) < 18 && Math.abs(column - hitColumn) < 34 && row % 5 < 2;
        const offset = tear ? warp * (row % 2 ? 2 : -2) : 0;
        if (Math.abs(offset) > .42 && glyph > 3) drawMark(glyph, 11, column - offset * .42, row);
        drawMark(glyph, shades[index], column + offset, row);
      } else if (grainOpacity > 0 && texture[index] > .985) {
        context.globalAlpha = grainOpacity;
        drawMark(1, texture[index] > .996 ? 11 : 2, column, row);
        context.globalAlpha = 1;
      }
    }
    crackGlass(impact, lashAge);
  };
}
