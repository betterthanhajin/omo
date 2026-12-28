import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const fleece = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const dark = 0x432233,
  milk = 0xfff2d9,
  rose = 0xfe748b;
const fabric = [0xffab5e, 0xe2d3ff, 0x66d68b, 0xff8da9, 0xffd13e];

// The seams, face and paws travel together. Bake their colors into one draw per plush.
export function plush(i) {
  const parts = [];
  const fur = fabric[i];
  const [cat, bunny, frog, pig, chick] = fabric.map((_, n) => i === n);
  function part(geo, tint) {
    const c = new T.Color(tint);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let j = 0; j < colors.length; j += 3) c.toArray(colors, j);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geo);
  }
  function puff(color, x, y, z, w, h = w, d = w, tilt = 0) {
    const n = Math.max(w, h) > 0.35 ? 26 : 14;
    const geo = new T.SphereGeometry(1, n, n * 0.7);
    geo.scale(w, h, d).rotateZ(tilt).translate(x, y, z);
    part(geo, color);
  }
  function thread(color, size, ...points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    part(new T.TubeGeometry(path, 12, size, 6), color);
    for (const p of [points[0], points.at(-1)]) puff(color, ...p, size);
  }
  // A tucked belly and two turned-out, embroidered feet.
  puff(fur, 0, -0.29, 0, 0.48, 0.42, 0.405);
  puff(milk, 0, -0.33, 0.24, 0.33, 0.31, 0.205);
  for (const s of [-1, 1]) {
    puff(fur, s * 0.44, -0.24, 0.06, 0.165, 0.25, 0.17, s * 0.49);
    puff(chick ? 0xff8728 : fur, s * 0.31, -0.51, 0.27, 0.21, 0.215, 0.2, -s * 0.15);
    if (!chick) {
      puff(milk, s * 0.31, -0.51, 0.439, 0.142, 0.148, 0.04);
      puff(rose, s * 0.31, -0.55, 0.477, 0.065, 0.046, 0.015);
      for (const k of [-1, 0, 1]) puff(rose, s * 0.31 + k * 0.062, -0.456, 0.475, 0.023, 0.032, 0.014);
    }
    if (bunny) {
      puff(fur, s * 0.306, 0.767, -0.055, 0.168, 0.433, 0.153, -s * 0.22);
      puff(0xff9ebb, s * 0.32, 0.812, 0.033, 0.103, 0.302, 0.09, -s * 0.22);
    }
    if (cat || pig) {
      puff(fur, s * 0.411, 0.56, 0.045, 0.183, 0.296, 0.154, -s * 0.46);
      puff(pig ? 0xec5e88 : rose, s * 0.435, 0.594, 0.12, 0.104, 0.198, 0.096, -s * 0.46);
    }
    if (chick) puff(fur, 0.034 + s * 0.068, 0.689, 0, 0.075, 0.15, 0.072, -s * 0.65);
  }
  puff(fur, 0, 0.173, 0, 0.683, 0.55, 0.549);
  if (cat) {
    puff(milk, 0, 0.0, 0.32, 0.515, 0.321, 0.242);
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
      puff(dark, x, y, z, 0.062, 0.079, 0.036);
      puff(0xffffff, x - 0.015, y + 0.028, z + 0.03, 0.02);
    }
    puff(pig ? 0xf24b71 : rose, s * 0.383, frog ? 0.21 : 0.079, 0.435, 0.099, 0.06, 0.052);
    if (cat || bunny)
      thread(dark, 0.016, [0, 0.087, 0.567], [s * 0.052, 0.032, 0.566], [s * 0.104, 0.059, 0.549]);
    if (pig) puff(0x982e4e, s * 0.057, 0.087, 0.622, 0.026, 0.042, 0.016);
  }
  if (pig) puff(0xffc6c4, 0, 0.089, 0.531, 0.159, 0.117, 0.099);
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
  const geometry = mergeGeometries(parts);
  for (const piece of parts) piece.dispose();
  return new T.Mesh(geometry, fleece);
}
