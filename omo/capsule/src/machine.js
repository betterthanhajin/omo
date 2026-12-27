import * as T from "three";
import {
  plastic,
  chrome,
  group,
  box,
  ell,
  ring,
  disk,
  stroke,
  star,
  glass,
  capsule,
  patch,
  pi,
} from "./studio.js";
import { Rack } from "./logic.js";
import { cabinetPanel, dispenseCapsule } from "./chute.js";
const cherry = plastic(0xe51c22, 0.19),
  melon = plastic(0xff3027, 0.21),
  red = plastic(0x991019, 0.23),
  red2 = plastic(0x800f17, 0.32),
  cream = plastic(0xffead0, 0.26),
  gold = plastic(0xffbc05, 0.2),
  ink = plastic(0x1f0713, 0.56),
  chuteShade = new T.MeshStandardMaterial({ color: 0x26141a, roughness: 0.82, envMapIntensity: 0.21 }),
  butter = plastic(0xffd236, 0.22);
export function logo(machine) {
  const g = group(machine, 0, 6.03, 1.526);
  for (const x of [-0.718, 0.718]) {
    const o = ring(g, cream, x, 0, 0, 0.234, 0.115);
    o.scale.set(1, 1.09, 1.08);
    o.rotation.z = -x * 0.14;
  }
  const p = [
    [-0.33, -0.215, 0],
    [-0.249, 0.218, 0],
    [0, -0.045, 0],
    [0.241, 0.218, 0],
    [0.33, -0.215, 0],
  ];
  for (let j = 0; j < 4; j++) stroke(g, cream, [p[j], p[j + 1]], 0.112);
  for (const x of [-1, 1]) {
    star(g, gold, x * 1.36, 0.002, -0.012, 0.197).rotation.z = x * 0.23;
    patch(g, x * 1.36, -0.044, -0.026, 0.6, 0.5);
  }
  patch(g, 0, -0.04, -0.025, 2.8, 1.1, 0.5);
}
function bolt(g, x, y, z) {
  disk(g, chrome, x, y, z, 0.066, 0.042);
  ring(g, chrome, x, y, z + 0.02, 0.055, 0.012);
  box(g, ink, x, y, z + 0.022, 0.076, 0.012, 0.004, 0.002, 1).rotation.z = -0.8;
}
export function machine(scene, display) {
  const g = group(scene);
  for (const x of [-1.52, 1.52])
    for (const z of [-1.03, 1.03]) {
      box(g, red, x, 0.18, z, 0.56, 0.285, 0.59, 0.095);
      box(g, cherry, x, 0.22, z, 0.61, 0.25, 0.66, 0.076);
    }
  box(g, red, 0, 0.39, 0, 3.97, 0.32, 2.98, 0.15);
  const mouth = [-0.68, 0.416, 0.68, 1.202, 0.12];
  const hopperHole = [-0.69, -1.22, 0.69, 0.18, 0.43];
  // The middle body section is open at the top and connects to the recess in its front.
  cabinetPanel(g, cherry, [0, 1.53, -0.78, 4.19, 2.62, 1.54, 0.4, 0.13]);
  cabinetPanel(g, cherry, [0, 1.53, 0.55, 4.19, 2.62, 1.38, 0.4, 0], null, true);
  cabinetPanel(g, cherry, [0, 1.53, 1.395, 4.19, 2.62, 0.31, 0.4, 0.14], mouth);
  function hopperFloor(material, width, height, depth, y, z, rounding) {
    const floor = cabinetPanel(
      g,
      material,
      [0, 0, y, width, depth, height, rounding, 0.018],
      hopperHole,
    );
    floor.rotation.x = -pi / 2;
    floor.position.set(0, y - height / 2 + 0.018, z);
  }
  hopperFloor(red, 4.08, 0.15, 3.08, 2.795, 0, 0.07);
  hopperFloor(melon, 4.21, 0.13, 3.18, 2.87, 0, 0.062);
  cabinetPanel(g, red2, [0, 1.51, 1.43, 3.36, 2.39, 0.39, 0.19, 0.042], mouth);
  cabinetPanel(g, cream, [0, 1.534, 1.474, 3.3, 2.35, 0.38, 0.182, 0.04], mouth);
  for (const x of [-1.39, 1.39]) for (const y of [0.63, 2.42]) bolt(g, x, y, 1.676);
  // Coin slot with a recessed face, ridged chrome lip and two lock screws.
  patch(g, 1.061, 1.87, 1.67, 0.73, 0.75);
  disk(g, ink, 1.068, 1.932, 1.674, 0.276, 0.041);
  disk(g, chrome, 1.068, 1.932, 1.713, 0.267, 0.08);
  ring(g, chrome, 1.068, 1.932, 1.764, 0.235, 0.038);
  box(g, ink, 1.068, 1.932, 1.765, 0.065, 0.36, 0.02, 0.01);
  const knob = group(g, 0, 1.856, 1.772);
  patch(g, 0, 1.78, 1.674, 1.87, 1.81, 0.58);
  disk(g, red2, 0, 1.856, 1.695, 0.64, 0.06);
  ring(g, cream, 0, 1.856, 1.729, 0.645, 0.03);
  disk(knob, gold, 0, 0, 0, 0.577, 0.16);
  ring(knob, gold, 0, 0, 0.069, 0.525, 0.072);
  ell(knob, gold, 0, 0, 0.104, 0.556, 0.556, 0.103);
  box(knob, butter, 0, 0, 0.24, 1.071, 0.305, 0.29, 0.135, 6);
  patch(knob, 0, -0.08, 0.21, 1.08, 0.45, 0.28);
  const arrow = Array.from({ length: 26 }, (_, i) => [
    0.724 * Math.cos(2.77 - i * 0.084),
    1.85 + 0.724 * Math.sin(2.77 - i * 0.084),
    1.682,
  ]);
  stroke(g, cherry, arrow, 0.027);
  const [ex, ey, ez] = arrow.at(-1);
  stroke(
    g,
    cherry,
    [
      [ex - 0.127, ey + 0.034, ez],
      [ex, ey, ez],
      [ex - 0.005, ey + 0.138, ez],
    ],
    0.025,
  );
  // A hinged transparent dispensing door and return tray.
  const trim = [-0.65, 0.46, 0.65, 1.126, 0.08];
  cabinetPanel(g, red2, [0, 0.78, 1.679, 1.52, 0.77, 0.069, 0.067, 0.01], trim);
  cabinetPanel(g, cherry, [0, 0.78, 1.727, 1.48, 0.745, 0.065, 0.057, 0.009], trim);
  box(g, chuteShade, 0, 1.67, 0.115, 1.45, 2.47, 0.1, 0.045);
  for (const x of [-0.7, 0.7]) {
    box(g, chuteShade, x, 1.55, 0.66, 0.08, 2.54, 1.14, 0.032);
    box(g, chuteShade, x, 0.81, 1.39, 0.08, 0.72, 0.58, 0.032);
  }
  box(g, chuteShade, 0, 2.042, 1.237, 1.42, 1.685, 0.073, 0.031);
  box(g, chuteShade, 0, 0.521, 0.93, 1.42, 0.087, 1.76, 0.037).rotation.x = 0.105;
  box(g, red2, 0, 0.465, 1.85, 1.355, 0.115, 0.229, 0.055);
  box(g, melon, 0, 0.477, 1.931, 1.56, 0.127, 0.69, 0.062);
  const flap = group(g, 0, 1.104, 1.833);
  const pane = box(flap, glass(1.5), 0, -0.315, 0, 1.3, 0.626, 0.072, 0.034);
  pane.renderOrder = 6;
  const rail = plastic(0xdbc0aa, 0.23, 0.32);
  for (const x of [-0.638, 0.638]) box(flap, rail, x, -0.302, 0, 0.025, 0.593, 0.037, 0.012);
  box(flap, rail, 0, -0.624, 0, 1.25, 0.029, 0.04, 0.01);
  for (const x of [-0.469, 0.469]) box(flap, chrome, x, 0, 0, 0.27, 0.083, 0.119, 0.04);
  // Clear wraparound hopper with a warm backing.
  box(g, red, 0, 4.195, -1.396, 3.94, 2.6, 0.25, 0.12);
  box(g, plastic(0xe59092), 0, 4.195, -1.285, 3.8, 2.515, 0.121, 0.059);
  const hood = box(g, glass(1.05), 0, 4.225, 0, 4.29, 2.94, 3.22, 0.47, 7);
  hood.renderOrder = 6;
  for (const s of [-1, 1]) {
    const line = box(g, glass(1.5), s * 2.102, 4.165, 0.96, 0.092, 2.48, 0.127, 0.045);
    line.renderOrder = 7;
  }
  // Majorette cap, collar and bell.
  box(g, red2, 0, 5.566, 0, 4.12, 0.19, 3.17, 0.094);
  box(g, cherry, 0, 6.005, 0, 4.16, 1.024, 3.02, 0.47, 8);
  box(g, melon, 0, 5.55, 0, 4.28, 0.162, 3.19, 0.08, 5);
  ell(g, cherry, 0, 6.432, 0, 1.82, 0.209, 1.3);
  ell(g, red, 0, 6.61, 0, 0.533, 0.109, 0.505);
  ell(g, melon, 0, 6.628, 0, 0.434, 0.213, 0.42);
  logo(g);
  const rack = new Rack();
  hopperFloor(red, 4.08, 0.067, 3.04, 2.904, 0.05, 0.03);
  for (const x of [-1.3, 0, 1.3]) patch(g, x, 2.941, 0.74, 1.4, 1.49, 0.62, true);
  const holders = rack.balls.map((b, i) => {
    const mount = group(g, b.x, b.y, b.z);
    const c = capsule(display[i % 6], i, i < 6);
    c.root.scale.setScalar(0.622);
    mount.add(c.root);
    if (i < 6) {
      const tilt = [-0.12, 0.17, -0.18, 0.22, -0.085, 0.19][i];
      c.root.rotation.set(0.145, [-0.17, 0.075, 0.21, 0.3, -0.12, -0.28][i], tilt);
    } else {
      c.root.rotation.set(1.8, 0.18, i * 1.37);
      c.root.position.x = 0;
      c.root.position.y = 0;
      c.root.scale.setScalar(0.622);
    }
    return { mount, c };
  });
  function refill(newDisplay) {
    for (let i = 0; i < 6; i++) {
      const { c } = holders[i];
      if (c.t.name === "toy-" + newDisplay[i]) continue;
      const tmp = capsule(newDisplay[i], i);
      c.root.remove(c.t);
      c.root.add(tmp.t);
      c.t = tmp.t;
    }
  }
  function step(dt, tilt = 0) {
    rack.step(dt);
    for (const [i, b] of rack.balls.entries()) {
      const mount = holders[i].mount;
      mount.position.set(b.x, b.y, b.z);
      mount.rotation.z = (b.px - b.x) * 0.81 + b.vx * 0.05 + tilt * (i % 2 ? 1 : -1);
      mount.rotation.x = (b.pz - b.z) * 0.8;
    }
  }
  function dispense(slot) {
    const { mount, c } = holders[slot];
    return dispenseCapsule(g, mount, c, flap);
  }
  return { g, knob, flap, rack, step, refill, holders, dispense };
}
