import * as T from "three";
import {
  group,
  box,
  ell,
  mesh,
  star,
  stroke,
  ring,
  glass,
  patch,
  plastic,
  chrome,
  pi,
} from "../studio.js";
import { cabinetPanel } from "../chute.js";
import { logo } from "../machine.js";
import { plush } from "./models.js";
import { friends } from "./round.js";

const cherry = plastic(0xe51c22, 0.19),
  red = plastic(0x951224),
  lightRed = plastic(0xff433a, 0.2),
  cream = plastic(0xffead0),
  gold = plastic(0xffbc05, 0.2),
  ink = plastic(0x311624),
  blue = plastic(0x399ee8),
  sky = plastic(0x7ae1ff),
  white = plastic(0xfff9e8);
const bulb = new T.MeshStandardMaterial({
  color: 0xffee8a,
  emissive: 0xffbb4a,
  emissiveIntensity: 0.64,
});

function cylinder(g, m, x, y, z, r, h) {
  return mesh(g, new T.CylinderGeometry(r, r, h, 24), m, x, y, z);
}
function casing(g) {
  // The gap behind the front panel connects the glass case to the prize door.
  for (const s of [-1, 1]) {
    box(g, red, s * 1.99, 0.16, 0, 0.67, 0.29, 3.28, 0.12);
    box(g, cherry, s * 1.71, 0.97, 0.07, 1.85, 1.54, 3.85, 0.2);
  }
  box(g, ink, 0, 0.96, -0.41, 1.66, 1.48, 2.24, 0.08);
  box(g, red, 0, 0.32, 0.1, 5.29, 0.31, 3.86, 0.141);
  box(g, red, 0, 0.43, 1.37, 1.75, 0.16, 1.87, 0.079);
  cabinetPanel(
    g,
    cherry,
    [0, 1, 1.923, 5.22, 1.48, 0.21, 0.19, 0.055],
    [-0.795, 0.455, 0.795, 1.605, 0.149],
  );
  cabinetPanel(
    g,
    cream,
    [0, 1.04, 2.021, 4.89, 1.34, 0.16, 0.175, 0.047],
    [-0.865, 0.454, 0.865, 1.612, 0.082],
  );
  box(g, lightRed, 0, 0.47, 2.213, 1.8, 0.15, 0.56, 0.069);
  for (const s of [-1, 1]) {
    const x = s * 1.675;
    box(g, cream, x, 1.248, 2.19, 1.33, 0.296, 1.114, 0.132);
    box(g, red, x, 1.137, 2.19, 1.349, 0.29, 1.122, 0.14);
    for (let j = -1; j < 2; j++) box(g, red, x + j * 0.16, 0.739, 2.111, 0.062, 0.27, 0.041, 0.019, 2);
    cylinder(g, ink, x, 1.42, 2.317, 0.39, 0.082);
    cylinder(g, chrome, x, 1.471, 2.317, 0.313, 0.068);
  }
  const stick = group(g, -1.675, 1.48, 2.317);
  cylinder(stick, chrome, 0, 0.27, 0, 0.1, 0.53);
  ell(stick, cherry, 0, 0.61, 0, 0.305);
  const button = group(g, 1.675, 1.5, 2.317);
  cylinder(button, gold, 0, 0.05, 0, 0.332, 0.17);
  ell(button, gold, 0, 0.139, 0, 0.329, 0.111, 0.329);
  return { stick, button };
}

function caseTop(g) {
  box(g, red, 0, 3.82, -1.91, 5.26, 4.48, 0.185, 0.088);
  box(g, blue, 0, 3.82, -1.82, 5.02, 4.42, 0.13, 0.062);
  for (const s of [-1, 1]) {
    for (const z of [-1.8, 1.78]) {
      box(g, cherry, s * 2.505, 3.89, z, 0.237, 4.51, 0.25, 0.113);
    }
    box(g, cream, s * 2.507, 3.85, 1.873, 0.144, 4.36, 0.089, 0.041);
    for (let j = 0; j < 8; j++) ell(g, bulb, s * 2.508, 2.08 + j * 0.5, 1.917, 0.05);
    const cloud = group(g, s * 1.91, 4.18 + 0.39 * s, -1.693);
    for (const [x, y, r] of [
      [0, 0, 0.387],
      [-0.32, -0.12, 0.242],
      [0.343, -0.087, 0.268],
    ])
      ell(cloud, white, x, y, 0, r, r, 0.112);
    box(cloud, white, 0, -0.2, 0, 1.071, 0.307, 0.192, 0.085);
  }
  for (const [x, y, r] of [
    [-1.35, 5.1, 0.143],
    [-0.66, 4.4, 0.082],
    [1.34, 3.87, 0.145],
    [0.83, 4.796, 0.108],
    [-2.08, 4.73, 0.077],
    [2.19, 5.22, 0.1],
  ])
    star(g, bulb, x, y, -1.636, r, 4);
  const pane = box(g, glass(0.77), 0, 3.861, 0, 5.16, 4.4, 3.807, 0.177);
  pane.renderOrder = 5;
  box(g, red, 0, 5.98, 0, 5.37, 0.237, 3.93, 0.109);
  box(g, cherry, 0, 6.457, 0, 5.47, 1.055, 3.968, 0.421, 7);
  box(g, lightRed, 0, 6.026, 0, 5.5, 0.183, 4.036, 0.087);
  logo(group(g, 0, 0.465, 0.529));
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (1.814 + 0.208 * j);
      ring(g, red, x, 6.489, 1.984, 0.084, 0.018);
      ell(g, bulb, x, 6.491, 1.99, 0.079, 0.079, 0.065);
    }
    ell(g, cherry, s * 1.741, 6.899, 0.25, 0.439, 0.44, 0.38);
    ell(g, cream, s * 1.741, 6.905, 0.394, 0.301, 0.299, 0.32);
  }
}

function pit(g) {
  box(g, sky, 0, 1.677, -0.539, 5.1, 0.27, 2.492, 0.12);
  box(g, blue, 0, 2.112, -1.276, 5.046, 0.615, 1.015, 0.14);
  for (const s of [-1, 1]) {
    box(g, sky, s * 1.692, 1.718, 1.318, 1.736, 0.238, 1.221, 0.109);
    box(g, cherry, s * 1.765, 1.732, 1.971, 1.84, 0.201, 0.22, 0.094);
  }
  const colors = [0xffcb21, 0xff6f7a, 0x4de4c9, 0xfff8d9, 0x9378ef].map((c) => plastic(c));
  for (let j = 0; j < 3; j++) {
    for (let n = 0; n < 11; n++) {
      const x = (n - 5) * 0.449 + 0.036 * Math.cos(n * 74 + j);
      if (j === 0 && Math.abs(x) < 1) continue;
      ell(
        g,
        colors[(n * 2 + j * 3) % 5],
        x,
        1.788 + 0.073 * Math.sin(n + j * 6.6) + (j === 2 ? 0.58 : 0),
        [1.422, 0.683, -0.839][j],
        0.243,
      );
    }
  }
  for (const s of [-1, 1]) {
    box(g, cream, s * 0.819, 1.787, 1.338, 0.081, 0.09, 1.173, 0.04);
    box(g, cream, s * 1.734, 1.684, 1.965, 1.781, 0.066, 0.15, 0.033);
  }
}

function crane(g) {
  const rail = group(g, 0, 5.708, 0);
  box(rail, chrome, 0, 0, 0, 4.97, 0.115, 0.16, 0.048);
  const trolley = group(rail);
  box(trolley, ink, 0, -0.037, 0, 0.543, 0.27, 0.505, 0.119);
  box(trolley, gold, 0, -0.022, 0.073, 0.473, 0.192, 0.484, 0.089);
  const cable = cylinder(trolley, ink, 0, 0, 0, 0.038, 1);
  const wrist = group(g);
  cylinder(wrist, chrome, 0, 0.155, 0, 0.131, 0.18);
  box(wrist, cherry, 0, 0, 0, 0.704, 0.423, 0.638, 0.173);
  star(wrist, gold, 0, 0, 0.32, 0.138);
  cylinder(wrist, ink, 0, -0.204, 0, 0.303, 0.081);
  const fingers = [];
  for (const a of [-pi / 2 + 0.29, pi / 2 - 0.29, pi]) {
    const hinge = group(wrist);
    hinge.rotation.y = a;
    const arm = group(hinge, 0, -0.16, 0.171);
    fingers.push(arm);
    stroke(
      arm,
      chrome,
      [
        [0, 0, 0],
        [0, -0.154, 0.301],
        [0, -0.51, 0.501],
        [0, -0.819, 0.347],
      ],
      0.075,
    );
    ell(arm, gold, 0, -0.819, 0.347, 0.091, 0.111, 0.09);
    ell(arm, chrome, 0, -0.154, 0.301, 0.094);
  }
  return { rail, trolley, cable, wrist, fingers };
}

export function buildCabinet(scene) {
  const g = group(scene);
  g.rotation.y = -0.066;
  const controls = casing(g);
  caseTop(g);
  pit(g);
  const parts = crane(g);
  const targets = friends.map((p, i) => {
    const doll = plush(i);
    g.add(doll);
    const shadow = patch(g, p.x, p.y - 0.651, p.z, 1.86, 1.32, 0.52, true);
    return { doll, shadow };
  });
  const marker = group(g);
  const aim = new T.MeshBasicMaterial({ color: 0xffeb36 });
  for (const s of [-1, 1]) {
    const p = group(marker);
    p.rotation.y = s < 0 ? pi : 0;
    stroke(
      p,
      aim,
      [
        [0.57, 0.36, 0],
        [0.749, 0.36, 0],
        [0.749, 0.18, 0],
      ],
      0.025,
    );
    stroke(
      p,
      aim,
      [
        [0.57, -0.36, 0],
        [0.749, -0.36, 0],
        [0.749, -0.18, 0],
      ],
      0.025,
    );
  }
  return { g, targets, marker, ...controls, ...parts };
}
