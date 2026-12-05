type Corner = readonly [number, number];
type Surface = { depth: number; light: number; tone: 0 | 1 | 2; jaw?: boolean };
type Sample = Surface & { x: number; y: number; grain: number };

const helmet: Corner[] = [[0, -.99], [.32, -.97], [.64, -.79], [.79, -.52], [.76, -.12], [.65, .21], [.49, .43], [.34, .48], [0, .48]];
const socket: Corner[] = [[.09, -.35], [.53, -.49], [.65, -.31], [.54, -.125], [.36, -.095], [.16, -.17]];
const cheek: Corner[] = [[.19, -.12], [.46, -.09], [.68, -.17], [.59, .19], [.43, .32], [.28, .22]];
const ear: Corner[] = [[.65, -.72], [.91, -.69], [1.13, -.42], [1.10, .03], [.92, .39], [.68, .47], [.61, .26]];
const jaw: Corner[] = [[0, .51], [.28, .51], [.42, .48], [.51, .58], [.43, .79], [.23, .95], [0, .97]];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function inside(x: number, y: number, corners: Corner[]) {
  let hit = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

function machineSurface(x: number, y: number): Surface | undefined {
  const ax = Math.abs(x);
  const tooth = (x + .4) / .097 % 1;
  const hasTooth = tooth > .14 && tooth < .88;
  const curve = Math.sqrt(clamp(1 - (x / .84) ** 2));

  if (inside(ax, y, jaw)) {
    if (y < .602 && ax < .35) {
      return hasTooth ? { depth: .51, light: .81, tone: 0, jaw: true } : undefined;
    }
    const cut = Math.abs(y - (.67 + ax * .17)) < .018;
    const vent = y > .73 && y < .78 && ax < .17;
    return { depth: .19 + .27 * curve - .17 * (y - .57), light: cut || vent ? .22 : .64 - ax * .39, tone: vent ? 2 : 0, jaw: true };
  }

  if (!inside(ax, y, helmet)) {
    if (!inside(ax, y, ear)) return;
    const groove = Math.abs(y + .45 - .64 * (ax - .82)) < .027 || ax > 1.04;
    const fastener = Math.hypot(ax - .91, y + .30) < .045 || Math.hypot(ax - .85, y - .12) < .038;
    return { depth: .095 - .40 * (ax - .73), light: groove ? .66 : fastener ? .77 : .38, tone: groove ? 2 : 1 };
  }

  const depth = .17 + .39 * curve;
  if (inside(ax, y, socket)) {
    const sensor = Math.hypot((ax - .37) / .159, (y + .284 + .26 * (ax - .37)) / .073);
    if (sensor < 1.53) return { depth: depth - .105, light: .38 + .62 * clamp(1.35 - sensor), tone: 2 };
    return { depth: depth - .21, light: .15 + .16 * clamp(1.9 - sensor), tone: 1 };
  }

  if (y > -.09 && y < .28 && ax < .042 + (y + .09) * .28) {
    return { depth: depth - .11, light: .17, tone: y > .16 ? 2 : 1 };
  }

  if (y > .366 && ax < .37) {
    return hasTooth ? { depth: .53, light: .87, tone: 0 } : undefined;
  }

  if (inside(ax, y, cheek)) {
    const edge = Math.abs(y - (.09 - ax * .32)) < .019;
    return { depth: depth + .10 + y * .14, light: edge ? .30 : .72 + .12 * curve, tone: edge ? 1 : 0 };
  }

  const crownSeam = Math.abs(y - (-.71 + ax * .46)) < .017 && ax > .08;
  const brow = Math.abs(y - (-.426 - ax * .24)) < .028 && ax > .07 && ax < .59;
  const temple = ax > .64 && y < .015 && y > -.54;
  const ridge = y < -.60 && ax < .08;
  const light = .52 + .16 * curve + .12 * (1 - clamp(Math.abs(y + .22)));
  return {
    depth: depth + (brow ? .075 : 0) + (ridge ? .04 : 0),
    light: crownSeam ? .24 : brow ? .96 : temple ? .51 : light,
    tone: ridge ? 2 : temple ? 1 : 0,
  };
}
function noise(index: number) {
  const value = Math.sin((index + 1) * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function sampleMachine() {
  const samples: Sample[] = [];
  for (let row = 0; row < 100; row++) {
    const y = -.99 + row * .02;
    for (let column = 0; column < 112; column++) {
      const x = (column - 55.5) * .021;
      const surface = machineSurface(x, y);
      if (surface) samples.push({ x, y, ...surface, grain: noise(row * 112 + column) });
    }
  }
  return samples;
}

export function createMachineRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const { width, height } = canvas;
  const cellWidth = 6;
  const cellHeight = 8;
  const columns = width / cellWidth;
  const rows = height / cellHeight;
  const glyphs = " .:;=+*#%@01X";
  const tones = [
    "#252532", "#474957", "#777989", "#b2afb8", "#f0e4dd",
    "#241b26", "#3b2b36", "#5f4451", "#8d6772", "#b49598",
    "#40141c", "#7c252d", "#b33d3c", "#f36853", "#ffc6a4",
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

  const samples = sampleMachine();
  const depthBuffer = new Float32Array(columns * rows);
  const glyphBuffer = new Uint8Array(columns * rows);
  const toneBuffer = new Uint8Array(columns * rows);
  const sparks: { x: number; y: number; hot: boolean }[] = [];
  for (let i = 0; i < 220; i++) {
    sparks.push({ x: Math.floor(noise(i * 3) * columns), y: Math.floor(noise(i * 3 + 1) * rows), hot: noise(i * 3 + 2) > .67 });
  }

  return (yaw: number, pitch: number, surge: number, scan: number) => {
    const sy = Math.sin(yaw);
    const cy = Math.cos(yaw);
    const sp = Math.sin(pitch);
    const cp = Math.cos(pitch);
    depthBuffer.fill(-Infinity);
    glyphBuffer.fill(0);

    for (const point of samples) {
      const x = point.x * cy + point.depth * sy;
      const rotatedDepth = point.depth * cy - point.x * sy;
      const hinge = point.jaw ? surge * .095 : 0;
      const y = (point.y + hinge) * cp + rotatedDepth * sp;
      const z = rotatedDepth * cp - (point.y + hinge) * sp;
      const scale = height * .38 / (1 - z * .17);
      const column = Math.floor((width * .5 + x * scale) / cellWidth);
      const row = Math.floor((height * .5 + y * scale) / cellHeight);
      if (column < 0 || column >= columns || row < 0 || row >= rows) continue;
      const index = row * columns + column;
      if (z <= depthBuffer[index]) continue;
      depthBuffer[index] = z;

      const sweep = Math.max(0, 1 - Math.abs(row / rows - scan) * 30);
      const light = point.light + (point.grain - .5) * .25
        - .09 * point.x + yaw * point.x * .21 + sweep * .23
        + (point.tone === 2 ? surge * .33 : surge * .045);
      const level = Math.round(clamp(light) * 9);
      glyphBuffer[index] = level > 4 && point.grain > .81 ? 10 + Math.floor(point.grain * 31) % 3 : level;
      toneBuffer[index] = point.tone * 5 + Math.floor(level / 2);
    }

    context.clearRect(0, 0, width, height);
    context.globalAlpha = .32 + surge * .24;
    for (const spark of sparks) {
      context.drawImage(atlas, cellWidth, (spark.hot ? 11 : 2) * cellHeight, cellWidth, cellHeight,
        spark.x * cellWidth, spark.y * cellHeight, cellWidth, cellHeight);
    }
    context.globalAlpha = 1;
    for (let index = 0; index < glyphBuffer.length; index++) {
      const glyph = glyphBuffer[index];
      if (!glyph) continue;
      const column = index % columns;
      const row = Math.floor(index / columns);
      context.drawImage(atlas, glyph * cellWidth, toneBuffer[index] * cellHeight, cellWidth, cellHeight,
        column * cellWidth, row * cellHeight, cellWidth, cellHeight);
    }
  };
}
