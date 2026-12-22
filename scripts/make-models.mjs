// Run with node scripts/make-models.mjs. Each specimen uses one indexed,
// vertex-coloured primitive so detail doesn't require extra draw calls.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";
import { renderPoster } from "./render-model-poster.mjs";

const directory = path.join(process.cwd(), "public", "models");
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const up = V(0, 1);
const tau = 2 * Math.PI;
const { sin, cos, PI } = Math;
let seed = 817;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const tint = (a, b = a, mix = 0, light = 1) =>
  new Color(a).lerp(new Color(b), Math.min(1, Math.max(0, mix))).multiplyScalar(light);
const radial = (angle) => V(cos(angle), 0, sin(angle));
const positions = [],
  colors = [],
  indices = [];

// Surface strips share vertices on both sides of the seam. Give petals and
// leaf blades a folded midrib instead of flattening them onto planes.
function surface(rows, cols, wrap, sample) {
  const stride = wrap ? cols : cols + 1;
  const grid = [];
  for (let i = 0; i <= rows; i++) {
    const row = [];
    for (let j = 0; j < stride; j++) {
      const [p, c] = sample(i / rows, j / cols, i, j);
      row.push([p, c]);
    }
    // Weld the tips of blades and the poles of closed sections. A strip
    // otherwise ends in zero-area triangles with undefined vertex normals.
    const pole = row.every(([p]) => p.distanceToSquared(row[0][0]) < 1e-14);
    const ring = row.map(([p, c], j) => {
      if (j && pole) return positions.length / 3 - 1;
      positions.push(p.x, p.y, p.z);
      colors.push(c.r, c.g, c.b);
      return positions.length / 3 - 1;
    });
    grid.push(ring);
    if (!i) continue;
    const previous = grid[i - 1];
    for (let j = 0; j < cols; j++) {
      const k = (j + 1) % stride;
      if (previous[j] !== previous[k]) indices.push(previous[j], previous[k], ring[j]);
      if (ring[j] !== ring[k]) indices.push(previous[k], ring[k], ring[j]);
    }
  }
}

// Parallel-transport a local frame along the centreline to avoid twists in
// tapering limbs. Each section gives the vertical and lateral radii.
function sweep(rings, color, sides = 10, axis = V(0, 0, 1)) {
  const centers = rings.map(([x, y, z]) => V(x, y, z));
  let lateral = axis.clone();
  const frames = centers.map((p, i) => {
    const d = (centers[i + 1] ?? p)
      .clone()
      .sub(centers[i - 1] ?? p)
      .normalize();
    if (Math.abs(d.dot(lateral)) > 0.98) lateral = V(1, 0);
    const vertical = lateral.clone().cross(d).normalize();
    lateral = d.clone().cross(vertical).normalize();
    return [vertical, lateral];
  });
  surface(rings.length - 1, sides, true, (t, v, i) => {
    const [a, b] = frames[i];
    const [, , , ry, rz = ry] = rings[i];
    const h = cos(tau * v),
      w = sin(tau * v);
    const p = centers[i]
      .clone()
      .addScaledVector(a, h * ry)
      .addScaledVector(b, w * rz);
    return [p, typeof color === "function" ? color(t, h, w, i, p) : tint(color)];
  });
}

function tube(start, end, r, tip, color, sides = 7) {
  sweep(
    [
      [...start, r],
      [...end, tip],
    ],
    color,
    sides,
  );
}

function oval(center, radii, color, sides = 12) {
  const [rx, ry, rz] = radii;
  const n = Math.ceil(sides * 0.65);
  sweep(
    Array.from({ length: n + 1 }, (_, i) => {
      const angle = PI * (i / n - 0.5);
      return [center.x + rx * sin(angle), center.y, center.z, ry * cos(angle), rz * cos(angle)];
    }),
    color,
    sides,
  );
}

function fern() {
  for (let i = 0; i < 9; i++) {
    const dir = radial(i * 2.4);
    const across = radial(i * 2.4 + PI / 2);
    const length = 1 - i * 0.044;
    function stem(t) {
      return dir
        .clone()
        .multiplyScalar((0.15 + 0.95 * length) * t ** 1.42)
        .addScaledVector(up, 1.42 * t - (0.22 + i * 0.012) * t ** 2 - 0.78 * length ** 4 * t ** 3);
    }
    sweep(
      Array.from({ length: 21 }, (_, j) => [...stem(j / 20), 0.013 - j * 0.00057]),
      (t) => tint(0x674623, 0xb3c95a, t ** 0.44),
      6,
    );
    for (let n = 0; n < 14; n++) {
      for (const sign of [-1, 1]) {
        const k = 0.17 + n * 0.058 + 0.012 * sign;
        const base = stem(k);
        const tangent = stem(k + 0.02)
          .sub(base)
          .normalize();
        const span = 0.21 * (1 - k ** 3) * (0.86 + random() * 0.24);
        const wave = random() * 0.045;
        surface(6, 2, false, (t, v) => {
          const edge = v !== 0.5;
          const p = base
            .clone()
            .addScaledVector(across, sign * span * t)
            .addScaledVector(
              tangent,
              span * (0.42 + 0.46 * k) * t + (v - 0.5) * 0.078 * sin(t * PI) ** 0.62,
            )
            .addScaledVector(up, wave * t + 0.032 * sin(PI * t) - (edge ? 0.012 : 0) * sin(PI * t));
          return [
            p,
            tint(0x16472a, 0xb7d959, 0.07 + k * 0.36 + t * 0.25 + i * 0.019, edge ? 0.76 : 1.2),
          ];
        });
      }
    }
  }
  const coil = [];
  for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * 3.4 * PI;
    const r = 0.135 - 0.003 * i;
    coil.push([0.135 - cos(angle) * r, 1.1 + sin(angle) * r, 0, 0.016 - 0.0002 * i]);
  }
  sweep(
    [[0, 0, 0, 0.022], [-0.044, 0.52, 0, 0.02], ...coil],
    (t) => tint(0x508337, 0xdfdc70, t),
    9,
  );
}

function lily() {
  sweep(
    [
      [0, 0, 0, 0.021],
      [0.025, 0.35, 0, 0.019],
      [-0.038, 0.77, 0, 0.015],
      [0, 1.02, 0, 0.014],
      [0, 1.1, 0.075, 0.018],
    ],
    0x527830,
  );
  for (let i = 0; i < 10; i++) {
    const dir = radial(i * 2.4),
      side = radial(i * 2.4 + PI / 2);
    const y = 0.1 + 0.077 * i;
    surface(15, 4, false, (t, v) => {
      const edge = Math.abs(2 * v - 1);
      const p = V(0.027 * sin(5 * y + 0.25) - 0.008, y, 0)
        .addScaledVector(dir, t * (0.47 - i * 0.021))
        .addScaledVector(side, (v - 0.5) * 0.12 * sin(PI * t) ** 0.76)
        .addScaledVector(up, (0.4 + i * 0.025) * t - 0.46 * t ** 2 + 0.019 * edge * sin(t * PI));
      return [p, tint(0x20421f, 0x9bb83e, 0.26 + 0.4 * t + 0.19 * edge, edge === 0 ? 1.28 : 0.88)];
    });
  }
  const base = V(0, 1.09, 0.065);
  const normal = V(0.1, 0.71, 0.7).normalize();
  const x = up.clone().cross(normal).normalize(),
    y = normal.clone().cross(x);
  function direction(a) {
    return x.clone().multiplyScalar(cos(a)).addScaledVector(y, sin(a));
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3 + 0.26;
    const dir = direction(a),
      side = direction(a + PI / 2);
    const outer = i % 2 === 0;
    function petal(t, v) {
      const width = (outer ? 0.155 : 0.19) * sin(t * PI) ** 0.71;
      const r = 0.64 * t - 0.15 * t ** 5;
      const height =
        (0.38 + (outer ? 0 : 0.062)) * sin(t * 2.8) -
        0.2 * t ** 4 +
        width * (0.34 * v ** 2 + 0.058 * sin(21 * t + v) * v ** 4);
      return base
        .clone()
        .addScaledVector(dir, r)
        .addScaledVector(side, width * v)
        .addScaledVector(normal, height);
    }
    surface(26, 14, false, (t, v) => {
      const edge = Math.abs(v * 2 - 1);
      const c = tint(0xce1955, 0xffeade, edge ** 2.1 + 0.2 * t + 0.08 * sin(v * 89)).lerp(
        new Color(0xffcf66),
        Math.max(0, 1 - 4.2 * t),
      );
      return [petal(t, v * 2 - 1), c];
    });
    for (let j = 0; j < 19; j++) {
      const p = petal(0.25 + random() * 0.36, (random() - 0.5) * 1.12);
      const r = 0.003 + 0.006 * random();
      oval(p, [r, r, r], 0x74152c, 5);
    }
    const end = base
      .clone()
      .addScaledVector(normal, 0.44 + 0.03 * sin(i))
      .addScaledVector(dir, 0.135);
    tube(base, end, 0.009, 0.005, 0xf6e09c);
    tube(
      end.clone().addScaledVector(side, -0.031),
      end.clone().addScaledVector(side, 0.031),
      0.012,
      0.015,
      0xb04a0d,
      10,
    );
  }
  const stigma = base.clone().addScaledVector(normal, 0.51);
  tube(base, stigma, 0.013, 0.008, 0xcace63);
  oval(stigma, [0.021, 0.018, 0.021], 0x98a43b);
}

function tree() {
  const bark = (t, h, w) => tint(0x362219, 0x94603a, 0.42 + 0.2 * h + 0.1 * w + random() * 0.25);
  const trunk = [
    [0, 0, 0, 0.17],
    [0.018, 0.035, 0, 0.118],
    [0.05, 0.2, 0.018, 0.082],
    [0.016, 0.38, 0.008, 0.065],
    [-0.045, 0.52, 0, 0.058],
    [-0.038, 0.66, 0.01, 0.044],
    [0.036, 0.84, 0, 0.038],
    [0.024, 0.99, -0.013, 0.03],
    [-0.04, 1.14, 0, 0.023],
    [0, 1.43, 0, 0.004],
  ];
  sweep(trunk, bark, 17);
  for (let i = 0; i < 9; i++) {
    const dir = radial(i * 2.4);
    sweep(
      [
        [0.035, 0.145, 0, 0.048],
        [...dir.clone().multiplyScalar(0.119).add(V(0, 0.038)), 0.038],
        [...dir.multiplyScalar(0.22 + random() * 0.126), 0.002],
      ],
      bark,
      8,
    );
  }
  function branch(origin, dir, length, radius, level) {
    const middle = origin
      .clone()
      .addScaledVector(dir, length * 0.47)
      .addScaledVector(up, -0.06 * length);
    const end = origin
      .clone()
      .addScaledVector(dir, length)
      .addScaledVector(up, 0.16 * length);
    sweep(
      [
        [...origin, radius],
        [...middle, radius * 0.75],
        [...end, radius * 0.42],
      ],
      bark,
      level ? 7 : 5,
    );
    if (level) {
      for (let i = -1; i <= 1; i++) {
        const d = dir.clone().applyAxisAngle(up, i * 0.83 + random() * 0.32);
        d.y = 0.23 + random() * 0.86;
        branch(
          i === -1 ? middle : end,
          d.normalize(),
          length * (0.42 + random() * 0.34),
          radius * 0.53,
          level - 1,
        );
      }
      return;
    }
    const shade = random() * 0.48 + 0.3 * (end.y - 0.8);
    for (let i = 0; i < 12; i++) {
      const dir = radial(i * 2.4);
      const side = radial(i * 2.4 + PI / 2);
      const base = end.clone().lerp(middle, random() * 0.85);
      const c = tint(0x13432b, 0xaacb42, shade + random() * 0.27);
      const dy = random() * 0.19 - 0.085;
      const size = 0.075 + random() * 0.11;
      surface(2, 2, false, (t, v) => {
        const p = base
          .clone()
          .addScaledVector(dir, size * t)
          .addScaledVector(side, (v - 0.5) * 0.095 * sin(t * PI))
          .addScaledVector(up, dy * t + 0.029 * sin(t * PI) * (v === 0.5 ? 1 : 0.4));
        return [p, c.clone().multiplyScalar(0.59 + 0.65 * t + 0.33 * v)];
      });
    }
  }
  for (let i = 0; i < 15; i++) {
    const dir = radial(i * 2.4);
    dir.y = 0.2 + 0.038 * i + random() * 0.34;
    const ring = trunk[3 + Math.floor(i / 2.6)];
    branch(V(...ring), dir.normalize(), 0.48 - i * 0.009, 0.036 - i * 0.0011, 2);
  }
}

// The torso follows the spine from the rump toward the ears. The cross
// section narrows at the flanks and widens again through the shoulders.
function fox() {
  const dark = 0x201d1b,
    cream = 0xfff0d7,
    copper = 0xc2541d;
  const fur = (t, h, w, i) => {
    const light = 0.84 + 0.28 * random();
    const white = Math.max(0, (-h - (t > 0.65 ? 0.38 : 0.67)) * 4);
    return tint(
      0x994222,
      0xed822c,
      0.28 + 0.35 * (1 - Math.abs(h)) + 0.14 * sin(i * 2) + 0.17 * random(),
      light,
    ).lerp(new Color(cream), Math.min(1, white));
  };
  sweep(
    [
      [-0.65, 0.56, 0, 0.055, 0.062],
      [-0.58, 0.58, 0, 0.164, 0.16],
      [-0.44, 0.59, 0, 0.192, 0.172],
      [-0.24, 0.6, 0, 0.156, 0.143],
      [0, 0.58, 0, 0.183, 0.157],
      [0.19, 0.57, 0, 0.213, 0.171],
      [0.34, 0.586, 0, 0.219, 0.163],
      [0.437, 0.645, 0, 0.19, 0.145],
      [0.492, 0.738, 0, 0.154, 0.136],
      [0.54, 0.797, 0, 0.135, 0.122],
      [0.605, 0.833, 0, 0.09, 0.105],
    ],
    fur,
    26,
  );
  sweep(
    [
      [0.381, 0.84, 0, 0.032, 0.04],
      [0.448, 0.85, 0, 0.113, 0.112],
      [0.544, 0.855, 0, 0.158, 0.144],
      [0.612, 0.853, 0, 0.15, 0.16],
      [0.69, 0.839, 0, 0.114, 0.125],
      [0.737, 0.819, 0, 0.075, 0.092],
      [0.812, 0.785, 0, 0.058, 0.069],
      [0.884, 0.778, 0, 0.034, 0.044],
      [0.894, 0.78, 0, 0.017, 0.029],
    ],
    (t, h, w, i) =>
      tint(copper, cream, (-h - 0.19) * 3.8 + (t > 0.58 ? 0.43 : 0), 0.84 + random() * 0.29),
    32,
  );
  oval(V(0.892, 0.793), [0.029, 0.026, 0.043], dark, 16);
  for (const s of [-1, 1]) {
    const z = 0.098 * s;
    const front = s === 1 ? 0.29 : 0.388;
    const rear = s === 1 ? -0.49 : -0.402;
    const leg = (t, h, w) =>
      tint(0xcb6928, dark, (t - 0.435) * 3.8 + random() * 0.13, 0.88 + random() * 0.24);
    sweep(
      [
        [front, 0.68, z * 0.78, 0.035],
        [front - 0.02, 0.58, z * 0.83, 0.093, 0.067],
        [front - 0.03, 0.43, z, 0.067, 0.056],
        [front - 0.009, 0.36, z, 0.048],
        [front, 0.23, z, 0.031],
        [front + 0.002, 0.109, z, 0.028],
        [front + 0.014, 0.047, z, 0.033],
      ],
      leg,
      14,
    );
    sweep(
      [
        [rear, 0.7, z * 0.7, 0.059, 0.049],
        [rear, 0.59, z * 0.91, 0.126, 0.077],
        [rear + 0.046, 0.49, z, 0.129, 0.077],
        [rear + 0.09, 0.386, z, 0.079, 0.056],
        [rear + 0.03, 0.301, z, 0.056, 0.042],
        [rear - 0.065, 0.212, z, 0.039],
        [rear - 0.047, 0.125, z, 0.028],
        [rear - 0.027, 0.05, z, 0.033],
      ],
      leg,
      14,
    );
    for (const x of [front + 0.018, rear - 0.02]) {
      oval(V(x + 0.018, 0.039, z), [0.061, 0.038, 0.042], dark);
      for (let j = -1; j <= 1; j++)
        oval(V(x + 0.061, 0.026, z + j * 0.021), [0.028, 0.023, 0.018], 0x33231d, 8);
    }
    // Black ear backs, a folded rim and recessed inner fur.
    const ear = (t, v) =>
      V(
        0.593 - 0.058 * t - 0.031 * Math.abs(v) * (1 - t),
        0.92 + 0.225 * t,
        s * (0.093 + 0.067 * t + v * 0.09 * (1 - t ** 1.25)),
      );
    surface(10, 10, false, (t, u) => {
      const v = u * 2 - 1;
      const p = ear(t, v);
      p.x -= 0.071 * (1 - v * v) * (1 - t);
      return [p, tint(0x34221f, 0x100f11, t)];
    });
    surface(10, 10, false, (t, u) => {
      const v = u * 2 - 1;
      const p = ear(t, v);
      p.x += (0.017 * Math.abs(v) - 0.013) * (1 - t) * (1 - v * v);
      return [p, tint(0x562c29, 0xf9c995, Math.abs(v) ** 2 + random() * 0.19)];
    });
    for (const v of [-1, 1]) tube(ear(0, v), ear(1, v), 0.013, 0.003, copper);
    // Cheek tufts, brows, amber iris, pupil and corneal highlight.
    for (let j = 0; j < 5; j++) {
      sweep(
        [
          [0.65, 0.819 - j * 0.013, s * 0.082, 0.028],
          [0.57, 0.794 - j * 0.012, s * 0.131, 0.028],
          [0.449 + j * 0.015, 0.8 - j * 0.032, s * (0.166 - j * 0.007), 0.001],
        ],
        j < 2 ? 0xe48636 : cream,
        10,
      );
    }
    const eye = V(0.706, 0.867, s * 0.112);
    oval(eye, [0.036, 0.022, 0.023], dark);
    oval(V(0.721, 0.868, s * 0.124), [0.022, 0.016, 0.013], 0xb76a1b);
    oval(V(0.731, 0.87, s * 0.131), [0.011, 0.014, 0.008], 0x0f0b09);
    oval(V(0.736, 0.878, s * 0.136), [0.004, 0.004, 0.004], 0xfffbea, 8);
    tube(V(0.665, 0.911, s * 0.119), V(0.731, 0.891, s * 0.092), 0.013, 0.006, 0xf3b25f);
    sweep(
      [
        [0.725, 0.773, s * 0.069, 0.004],
        [0.779, 0.761, s * 0.075, 0.005],
        [0.868, 0.762, s * 0.05, 0.002],
      ],
      dark,
      6,
    );
    for (let j = 0; j < 4; j++) {
      tube(
        V(0.793 + j * 0.014, 0.794 - j * 0.005, s * 0.056),
        V(0.666 + j * 0.039, 0.759 + j * 0.019, s * 0.222),
        0.0016,
        0.0003,
        0x956e49,
        4,
      );
    }
  }
  sweep(
    [
      [-0.54, 0.619, 0, 0.06],
      [-0.665, 0.59, 0, 0.083],
      [-0.769, 0.491, 0.01, 0.099],
      [-0.89, 0.369, 0.04, 0.122],
      [-1.04, 0.244, 0.086, 0.14],
      [-1.197, 0.179, 0.154, 0.128],
      [-1.317, 0.155, 0.21, 0.096],
      [-1.448, 0.164, 0.234, 0.055],
      [-1.569, 0.22, 0.24, 0.001],
    ],
    (t, h, w, i) =>
      tint(0x633426, 0xc56c36, 0.38 - h * 0.38 + random() * 0.27).lerp(
        new Color(cream),
        Math.max(0, Math.min(1, (t - 0.71) * 6 + random() * 0.24)),
      ),
    26,
  );
}

function pack(name, geometry) {
  const chunks = [],
    bufferViews = [],
    accessors = [];
  let offset = 0;
  function accessor(array, type, componentType, count, options = {}) {
    const bytes = Buffer.from(array.buffer);
    const pad = (4 - (bytes.length % 4)) % 4;
    chunks.push(bytes, Buffer.alloc(pad));
    const bufferView = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: bytes.length,
      target: type === "SCALAR" ? 34963 : 34962,
    });
    offset += bytes.length + pad;
    return accessors.push({ bufferView, type, componentType, count, ...options }) - 1;
  }
  const { position, normal } = geometry.attributes;
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const count = position.count;
  if (
    count > 65535 ||
    !positions.every(Number.isFinite) ||
    !colors.every(Number.isFinite) ||
    indices.some((index) => index < 0 || index >= count)
  )
    throw Error("Invalid geometry");
  for (let i = 0; i < count; i++) {
    if (Math.abs(V().fromBufferAttribute(normal, i).length() - 1) > 1e-4)
      throw Error(name + " invalid normal at " + i);
  }
  const attributes = {
    POSITION: accessor(position.array, "VEC3", 5126, count, {
      min: min.toArray(),
      max: max.toArray(),
    }),
    NORMAL: accessor(normal.array, "VEC3", 5126, count),
    COLOR_0: accessor(
      Uint8Array.from({ length: count * 4 }, (_, i) =>
        i % 4 === 3
          ? 255
          : Math.round(255 * Math.min(1, Math.max(0, colors[i - Math.floor(i / 4)]))),
      ),
      "VEC4",
      5121,
      count,
      { normalized: true },
    ),
  };
  const index = accessor(Uint16Array.from(indices), "SCALAR", 5123, indices.length);
  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: "2.0", generator: "SpeciVerse" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name, mesh: 0 }],
    meshes: [{ primitives: [{ attributes, indices: index, material: 0 }] }],
    materials: [
      { doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.82 } },
    ],
    accessors,
    bufferViews,
    buffers: [{ byteLength: bin.length }],
  };
  return encode(json, bin);
}

function encode(json, bin) {
  const jsonBuffer = Buffer.from(JSON.stringify(json));
  const jsonPad = (4 - (jsonBuffer.length % 4)) % 4;
  const binPad = (4 - (bin.length % 4)) % 4;
  const jsonLength = jsonBuffer.length + jsonPad;
  const binLength = bin.length + binPad;
  const total = 12 + 8 + jsonLength + 8 + binLength;
  const out = Buffer.alloc(total);
  out.write("glTF", 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(total, 8);
  out.writeUInt32LE(jsonLength, 12);
  out.writeUInt32LE(0x4e4f534a, 16);
  jsonBuffer.copy(out, 20);
  out.fill(0x20, 20 + jsonBuffer.length, 20 + jsonLength);
  const binStart = 20 + jsonLength;
  out.writeUInt32LE(binLength, binStart);
  out.writeUInt32LE(0x004e4942, binStart + 4);
  bin.copy(out, binStart + 8);
  return out;
}

await mkdir(directory, { recursive: true });
for (const [name, build, yaw, pitch] of [
  ["animal", fox, 32, 10],
  ["plant", fern, 12, 19],
  ["flower", lily, 16, 17],
  ["tree", tree, 35, 9],
]) {
  positions.length = colors.length = indices.length = 0;
  build();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const glb = pack(name, geometry);
  await writeFile(path.join(directory, name + ".glb"), glb);
  await renderPoster(geometry, yaw, pitch, path.join(directory, name + ".webp"));
  console.log(
    name,
    positions.length / 3,
    "vertices",
    indices.length / 3,
    "triangles",
    glb.length,
    "bytes",
  );
}
