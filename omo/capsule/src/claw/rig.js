import * as T from "three";
import { box, chrome, disk, group, mesh, pi, plastic, star } from "../studio.js";

const steel = plastic(0xc2d5e7, 0.19, 0.83);
const graphite = plastic(0x282336, 0.32, 0.39);
const rubber = plastic(0x392936, 0.72);
const brass = plastic(0xffbf46, 0.24, 0.52);
const shaft = new T.CylinderGeometry(1, 1, 1, 32);
function rod(parent, mat, x, y, z, r, h) {
  const m = mesh(parent, shaft, mat, x, y, z);
  m.scale.set(r, h, r);
  return m;
}

// A stamped jaw in the radial plane. Its curved end hooks under the
// cheek, while the straight section leaves room around the plush's head.
function jawPlate() {
  const path = new T.Shape();
  path.moveTo(-0.04, 0.042);
  path.quadraticCurveTo(0.52, 0.012, 0.592, -0.42);
  path.bezierCurveTo(0.65, -0.71, 0.513, -0.97, 0.298, -1.05);
  path.lineTo(0.262, -0.976);
  path.bezierCurveTo(0.425, -0.83, 0.486, -0.675, 0.45, -0.456);
  path.quadraticCurveTo(0.41, -0.147, -0.04, -0.083);
  path.closePath();
  const geo = new T.ExtrudeGeometry(path, {
    depth: 0.086,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 12,
  });
  return geo.translate(0, 0, -0.043).rotateY(-pi / 2);
}
function pin(parent, y, z) {
  rod(parent, graphite, 0, y, z, 0.082, 0.162).rotation.z = pi / 2;
  rod(parent, brass, 0, y, z, 0.059, 0.181).rotation.z = pi / 2;
  rod(parent, steel, 0, y, z, 0.03, 0.19).rotation.z = pi / 2;
}

function gripper(wrist, cherry, gold) {
  rod(wrist, graphite, 0, 0.24, 0, 0.114, 0.16);
  rod(wrist, steel, 0, 0.18, 0, 0.23, 0.112);
  rod(wrist, cherry, 0, 0.03, 0, 0.316, 0.276);
  rod(wrist, brass, 0, 0.143, 0, 0.323, 0.032);
  rod(wrist, graphite, 0, -0.118, 0, 0.268, 0.088);
  rod(wrist, chrome, 0, -0.166, 0, 0.293, 0.068);
  star(wrist, gold, 0, 0.024, 0.324, 0.118);
  const plate = jawPlate();
  const collar = group(wrist);
  rod(collar, steel, 0, 0, 0, 0.337, 0.065);
  const jaws = [-1.1, 1.1, pi].map((angle) => {
    const pivot = group(wrist, 0, -0.186, 0);
    pivot.rotation.y = angle;
    const jaw = group(pivot, 0, 0, 0.227);
    mesh(jaw, plate, chrome);
    pin(jaw, 0, 0);
    pin(jaw, -0.18, 0.392);
    const pad = group(jaw, 0, -1.007, 0.284);
    pad.rotation.x = -0.78;
    box(pad, rubber, 0, 0, 0, 0.213, 0.093, 0.216, 0.044, 2);
    box(pad, brass, 0, -0.012, 0.036, 0.222, 0.099, 0.086, 0.023, 2);
    const link = rod(pivot, steel, 0, 0, 0, 0.042, 1);
    return { jaw, link, angle };
  });
  return (grip, x) => {
    collar.position.y = -0.075 + 0.163 * Math.min(1, grip);
    for (const { jaw, link, angle } of jaws) {
      const edge = angle === pi ? 0 : Math.max(0, Math.sign(angle) * x - 1.58);
      const a = (jaw.rotation.x = -0.48 + 0.51 * grip + edge * 1.22 * (1 - grip));
      // The sliding collar drives the outer pin on each jaw.
      const y = 0.186 + collar.position.y;
      const dy = -0.18 * Math.cos(a) - 0.392 * Math.sin(a) - y;
      const dz = 0.392 * Math.cos(a) - 0.18 * Math.sin(a) + 0.227 - 0.32;
      link.position.set(0, y + dy / 2, 0.32 + dz / 2);
      link.rotation.x = Math.atan2(dz, dy);
      link.scale.y = Math.hypot(dy, dz);
    }
  };
}

export function crane(g, cherry, gold) {
  const top = 5.68;
  for (const s of [-1, 1]) {
    box(g, steel, s * 2.32, top + 0.095, -0.22, 0.145, 0.145, 3.72, 0.025, 2);
  }
  const rail = group(g, 0, top, 0);
  for (const s of [-1, 1]) {
    box(rail, steel, 0, 0, s * 0.137, 4.74, 0.108, 0.092, 0.018, 2);
    box(rail, graphite, s * 2.307, 0, 0, 0.222, 0.22, 0.43, 0.044, 2);
    disk(rail, brass, s * 2.307, 0, 0.219, 0.073, 0.031);
  }
  const trolley = group(rail);
  box(trolley, graphite, 0, 0, 0, 0.78, 0.29, 0.57, 0.068, 2);
  box(trolley, gold, 0, 0, 0.203, 0.706, 0.232, 0.226, 0.049, 2);
  for (const s of [-1, 1]) {
    disk(trolley, graphite, 0.246 * s, 0, 0.313, 0.072, 0.031);
    disk(trolley, chrome, 0.246 * s, 0, 0.334, 0.042, 0.018);
  }
  rod(trolley, steel, 0, -0.153, 0, 0.157, 0.08);
  // The steel lifting cable and coiled control lead share end points.
  const line = group(trolley, 0, -0.164, 0);
  rod(line, graphite, 0, -0.5, 0, 0.034, 1);
  const coil = new T.CatmullRomCurve3(
    Array.from({ length: 113 }, (_, i) => {
      const a = (i * pi) / 4;
      return new T.Vector3(0.087 * Math.cos(a), -i / 112, 0.087 * Math.sin(a));
    }),
  );
  mesh(line, new T.TubeGeometry(coil, 168, 0.015, 6), graphite);
  const wrist = group(g);
  const close = gripper(wrist, cherry, gold);
  wrist.traverse((m) => {
    if (m.isMesh) m.castShadow = true;
  });
  const down = new T.Vector3(0, -1, 0),
    delta = new T.Vector3();
  function pose(x, y, z, grip, dx = 0, dz = 0) {
    rail.position.z = z;
    trolley.position.x = x;
    wrist.position.set(x + dx, y, z + dz);
    const lean = 0.6 / (top - y);
    wrist.rotation.set(-dz * lean, dx * 0.52, dx * lean);
    delta.set(dx - 0.27 * wrist.rotation.z, y + 0.27 - top + 0.164, dz + 0.27 * wrist.rotation.x);
    line.scale.y = delta.length();
    line.quaternion.setFromUnitVectors(down, delta.normalize());
    close(grip, x + dx);
  }
  return pose;
}
