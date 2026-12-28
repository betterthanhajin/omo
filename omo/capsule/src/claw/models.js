import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { fleece, glassEye } from "./fleece.js";

const materials = [fleece, glassEye];
const dark = 0x432233,
  milk = 0xfff2d9,
  rose = 0xfe748b;
const fabric = [0xffab5e, 0xe2d3ff, 0x66d68b, 0xff8da9, 0xffd13e];

// Bake the cloth and glass eyes into two groups of one mesh. The model can be
// moved, rotated or squeezed without changing the alignment of its features.
export function plush(i) {
  const fabricParts = [];
  const eyeParts = [];
  const cushions = [];
  const fur = fabric[i];
  const [cat, bunny, frog, pig, chick] = fabric.map((_, n) => i === n);
  function part(geo, tint, type, shape) {
    const target = type === "eye" ? eyeParts : fabricParts;
    target.push({ geo, tint, type, shape });
  }
  function puff(color, x, y, z, w, h = w, d = w, tilt = 0, type = "cloth") {
    const length = Math.max(w, h, d);
    let n = 14;
    if (length > 0.35) n = 32;
    if (length < 0.065 && type !== "eye") n = 10;
    const geo = new T.SphereGeometry(1, n, Math.ceil(n * 0.68));
    const { position, uv } = geo.attributes;
    const columns = Math.max(1, Math.round(Math.PI * (w + d) * 1.9));
    const rows = Math.max(1, Math.round(Math.PI * h * 1.9));
    for (let j = 0; j < position.count; j++) {
      const px = position.getX(j);
      const py = position.getY(j);
      const pz = position.getZ(j);
      if (type === "seamed") {
        // Slightly uneven stuffing and a folded seam down the back.
        const loft = 1 + 0.009 * Math.sin(12 * py + 7 * px) * Math.sin(9 * pz - 11 * px);
        const tuck = 0.012 * Math.exp(-124 * px * px) * Math.max(0, -pz);
        position.setXYZ(j, px * loft, py * loft, pz * (loft - tuck));
      }
      uv.setXY(j, uv.getX(j) * columns, uv.getY(j) * rows);
    }
    if (type === "seamed") geo.computeVertexNormals();
    geo.scale(w, h, d).rotateZ(tilt).translate(x, y, z);
    // Large pieces gently darken adjacent fabric where the stuffing touches.
    const shape = { x, y, z, cos: Math.cos(tilt), sin: Math.sin(tilt), w, h, d };
    if (type === "seamed" || (type === "cloth" && Math.min(w, h, d) > 0.11))
      cushions.push(shape);
    part(geo, color, type, shape);
  }
  function thread(color, size, ...points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    part(new T.TubeGeometry(path, 12, size, 6), color, "thread");
    for (const p of [points[0], points.at(-1)]) puff(color, ...p, size, size, size, 0, "thread");
  }
  function stitch(color, size, from, to) {
    const path = new T.LineCurve3(new T.Vector3(...from), new T.Vector3(...to));
    part(new T.TubeGeometry(path, 1, size, 5), color, "thread");
  }
  function stitchedEdge(color, x, y, z, w, h, d, tilt = 0) {
    const tx = Math.cos(tilt);
    const ty = Math.sin(tilt);
    const count = Math.ceil((w + h) * 32);
    const at = (angle) => {
      const r = 0.81;
      const px = Math.cos(angle) * w * r;
      const py = Math.sin(angle) * h * r;
      return [x + tx * px - ty * py, y + ty * px + tx * py, z + d * Math.sqrt(1 - r * r)];
    };
    const tint = new T.Color(color).multiplyScalar(0.61);
    for (let j = 0; j < count; j++) {
      const a = j * Math.PI * 2 / count;
      stitch(tint, 0.0032, at(a), at(a + 2.2 / count));
    }
  }
  function backSeam(color, y, h, d) {
    const tint = new T.Color(color).multiplyScalar(0.71);
    for (let j = -7; j <= 7; j++) {
      const py = j * 0.096;
      const z = -Math.sqrt(1 - py * py) * d;
      stitch(tint, 0.0034, [-0.017, y + h * py, z + 0.002], [0.016, y + h * py + 0.008, z + 0.005]);
    }
  }
  // A tucked belly and two turned-out, embroidered feet.
  puff(fur, 0, -0.29, 0, 0.48, 0.42, 0.405, 0, "seamed");
  backSeam(fur, -0.29, 0.42, 0.405);
  puff(milk, 0, -0.33, 0.24, 0.33, 0.31, 0.205, 0, "patch");
  stitchedEdge(milk, 0, -0.33, 0.24, 0.33, 0.31, 0.205);
  for (const s of [-1, 1]) {
    puff(fur, s * 0.44, -0.24, 0.06, 0.165, 0.25, 0.17, s * 0.49);
    puff(chick ? 0xff8728 : fur, s * 0.31, -0.51, 0.27, 0.21, 0.215, 0.2, -s * 0.15);
    if (!chick) {
      puff(milk, s * 0.31, -0.51, 0.439, 0.142, 0.148, 0.04, 0, "patch");
      stitchedEdge(milk, s * 0.31, -0.51, 0.439, 0.142, 0.148, 0.04);
      puff(rose, s * 0.31, -0.55, 0.477, 0.065, 0.046, 0.015);
      for (const k of [-1, 0, 1]) puff(rose, s * 0.31 + k * 0.062, -0.456, 0.475, 0.023, 0.032, 0.014);
    }
    if (bunny) {
      puff(fur, s * 0.306, 0.767, -0.055, 0.168, 0.433, 0.153, -s * 0.22);
      puff(0xff9ebb, s * 0.32, 0.812, 0.033, 0.103, 0.302, 0.09, -s * 0.22, "patch");
      stitchedEdge(0xff9ebb, s * 0.32, 0.812, 0.033, 0.103, 0.302, 0.09, -s * 0.22);
    }
    if (cat || pig) {
      puff(fur, s * 0.411, 0.56, 0.045, 0.183, 0.296, 0.154, -s * 0.46);
      const pink = pig ? 0xec5e88 : rose;
      puff(pink, s * 0.435, 0.594, 0.12, 0.104, 0.198, 0.096, -s * 0.46, "patch");
      stitchedEdge(pink, s * 0.435, 0.594, 0.12, 0.104, 0.198, 0.096, -s * 0.46);
    }
    if (chick) puff(fur, 0.034 + s * 0.068, 0.689, 0, 0.075, 0.15, 0.072, -s * 0.65);
  }
  puff(fur, 0, 0.173, 0, 0.683, 0.55, 0.549, 0, "seamed");
  backSeam(fur, 0.173, 0.55, 0.549);
  if (cat) {
    puff(milk, 0, 0.0, 0.32, 0.515, 0.321, 0.242, 0, "patch");
    for (let k = -1; k < 2; k++) {
      puff(0xc86129, k * 0.155, 0.575, k ? 0.286 : 0.317, 0.048, k ? 0.097 : 0.144, 0.077, -k * 0.15);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (frog ? 0.366 : 0.247);
    const y = frog ? 0.538 : 0.213;
    const z = frog ? 0.381 : 0.511;
    if (frog) {
      puff(fur, x, 0.543, 0.08, 0.22, 0.237, 0.24);
      puff(milk, x, 0.553, 0.244, 0.155, 0.159, 0.138);
    }
    if (cat) {
      thread(
        dark,
        0.023,
        [x - 0.082, y, z + s * 0.038],
        [x, y - 0.046, z + 0.012],
        [x + 0.082, y, z - s * 0.039],
      );
      for (const k of [-1, 1]) {
        thread(dark, 0.012, [s * 0.42, 0.047 + k * 0.038, 0.423], [s * 0.576, 0.047 + k * 0.072, 0.312]);
      }
    } else {
      puff(0x633448, x, y, z - 0.014, 0.073, 0.089, 0.039);
      puff(dark, x, y, z, 0.062, 0.079, 0.036, 0, "eye");
      puff(0xfff8e6, x - 0.02, y + 0.03, z + 0.031, 0.015, 0.019, 0.01, -0.46, "eye");
      puff(0xf0cee1, x + 0.022, y - 0.026, z + 0.032, 0.007, 0.008, 0.005, 0, "eye");
    }
    puff(pig ? 0xf24b71 : rose, s * 0.383, frog ? 0.21 : 0.079, 0.435, 0.099, 0.06, 0.052);
    if (cat || bunny) {
      const z = cat ? 0.561 : 0.546;
      thread(dark, 0.016, [0, 0.087, z], [s * 0.052, 0.032, z - 0.008], [s * 0.104, 0.059, z - 0.015]);
    }
    if (pig) puff(0x982e4e, s * 0.057, 0.087, 0.622, 0.026, 0.042, 0.016);
  }
  if (pig) {
    puff(0xffc6c4, 0, 0.089, 0.531, 0.159, 0.117, 0.099, 0, "patch");
    stitchedEdge(0xffc6c4, 0, 0.089, 0.531, 0.159, 0.117, 0.099);
  }
  if (chick) {
    puff(0xe96e17, 0, 0.014, 0.541, 0.121, 0.059, 0.091);
    puff(0xff8e19, 0, 0.093, 0.537, 0.163, 0.072, 0.118);
  }
  if (bunny || cat) puff(cat ? 0x914739 : rose, 0, 0.115, 0.555, 0.06, 0.041, 0.035);
  if (frog) {
    thread(dark, 0.023, [-0.22, 0.21, 0.527], [0, 0.103, 0.547], [0.22, 0.21, 0.527]);
    puff(0x3fa446, 0.064, 0.776, 0, 0.065, 0.15, 0.089, -0.96);
    puff(0x92d927, -0.074, 0.769, 0.02, 0.072, 0.129, 0.066, 1.01);
  }
  if (bunny || pig) {
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      puff(
        bunny ? 0xff5388 : milk,
        0.39 + 0.102 * Math.cos(a),
        0.563 + 0.102 * Math.sin(a),
        0.272,
        0.085,
      );
    }
    puff(0xffc400, 0.39, 0.563, 0.335, 0.079);
  }
  const groups = [fabricParts, eyeParts].filter((group) => group.length);
  const geometries = groups.map((group) => {
    for (const { geo, tint, type, shape } of group) {
      const { position, normal } = geo.attributes;
      const colors = new Float32Array(position.count * 3);
      const color = new T.Color(tint);
      for (let j = 0; j < position.count; j++) {
        const x = position.getX(j);
        const y = position.getY(j);
        const z = position.getZ(j);
        let shade = 1;
        if (type === "cloth" || type === "seamed" || type === "patch") {
          let occlusion = 0;
          for (const other of cushions) {
            if (shape === other) continue;
            const dx = x - other.x;
            const dy = y - other.y;
            const u = (dx * other.cos + dy * other.sin) / other.w;
            const v = (dy * other.cos - dx * other.sin) / other.h;
            const w = (z - other.z) / other.d;
            const distance = u * u + v * v + w * w;
            occlusion = Math.max(occlusion, 1 - T.MathUtils.smoothstep(distance, 0.8, 1.76));
          }
          shade -= 0.31 * occlusion;
          if (type === "patch") shade -= 0.1 * (1 - Math.max(0, normal.getZ(j)));
          if (type === "seamed") {
            const back = Math.max(0, (shape.z - z) / shape.d);
            shade -= 0.24 * back * Math.exp(-680 * x * x);
          }
        }
        const vertex = j * 3;
        colors[vertex] = color.r * shade;
        colors[vertex + 1] = color.g * shade;
        colors[vertex + 2] = color.b * shade;
      }
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    }
    const pieces = group.map(({ geo }) => geo);
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    return geometry;
  });
  const geometry = mergeGeometries(geometries, true);
  for (const piece of geometries) piece.dispose();
  return new T.Mesh(geometry, materials);
}
