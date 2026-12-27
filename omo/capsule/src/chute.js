import * as T from "three";
import { mesh } from "./studio.js";

const { lerp, smoothstep } = T.MathUtils;
const axis = new T.Vector3(1, 0, 0);
const radius = 0.315;
export const trayArrival = 0.69;

function outline(path, left, bottom, right, top, radius, notch) {
  path.moveTo(left + radius, bottom);
  path.lineTo(right - radius, bottom);
  path.quadraticCurveTo(right, bottom, right, bottom + radius);
  path.lineTo(right, top - radius);
  path.quadraticCurveTo(right, top, right - radius, top);
  if (notch) {
    path.lineTo(0.72, top);
    path.lineTo(0.72, 0.43);
    path.lineTo(-0.72, 0.43);
    path.lineTo(-0.72, top);
  }
  path.lineTo(left + radius, top);
  path.quadraticCurveTo(left, top, left, top - radius);
  path.lineTo(left, bottom + radius);
  path.quadraticCurveTo(left, bottom, left + radius, bottom);
  path.closePath();
}

// Extrude the opening with the panel, so the rim and the cavity occlude the capsule.
export function cabinetPanel(
  parent,
  material,
  [x, y, z, width, height, depth, radius, bevel],
  hole,
  notch = false,
) {
  const shape = new T.Shape();
  outline(
    shape,
    -width / 2 + bevel,
    y - height / 2 + bevel,
    width / 2 - bevel,
    y + height / 2 - bevel,
    radius - bevel,
    notch,
  );
  if (hole) {
    const [left, bottom, right, top, corner] = hole;
    const path = new T.Path();
    outline(path, left, bottom, right, top, corner);
    shape.holes.push(path);
  }
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelSegments: 5,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 12,
  });
  return mesh(parent, geometry, material, x, 0, z - depth / 2 + bevel);
}

export function dispenseCapsule(cabinet, mount, capsule, flap) {
  const { root } = capsule;
  const parked = root.quaternion.clone();
  const parkedPosition = root.position.clone();
  const parkedScale = root.scale.x;
  const toyScale = capsule.t.scale.x;
  const toyRotation = capsule.t.quaternion.clone();
  cabinet.attach(root);
  const start = root.position.clone();
  const orientation = root.quaternion.clone();
  const turn = new T.Quaternion();

  function step(time) {
    const funnel = smoothstep(time, 0.17, 0.31);
    root.scale.setScalar(lerp(parkedScale, radius, funnel));
    if (time < 0.34) {
      const drop = Math.pow(smoothstep(time, 0.17, 0.34), 1.35);
      root.position.set(
        lerp(start.x, 0, funnel),
        lerp(start.y, 2.73, drop),
        lerp(start.z, 0.52, funnel),
      );
    } else if (time < 0.5) {
      const drop = smoothstep(time, 0.34, 0.5);
      root.position.set(
        0,
        lerp(2.73, 0.802, smoothstep(time, 0.34, 0.476)),
        0.52 + 0.38 * drop + 0.53 * smoothstep(time, 0.46, 0.5),
      );
    } else {
      const roll = smoothstep(time, 0.5, trayArrival);
      const bump = smoothstep(roll, 0.53, 1);
      root.position.set(
        0.08 * roll,
        0.802 + 0.053 * bump + 0.027 * Math.sin(Math.PI * bump),
        lerp(1.43, 2.21, roll),
      );
    }
    const rotation =
      1.6 * smoothstep(time, 0.17, 0.5) +
      ((root.position.z - 1.43) / radius) * smoothstep(time, 0.5, 0.53);
    root.quaternion.copy(turn.setFromAxisAngle(axis, rotation)).multiply(orientation);
    swingFlap(time);
  }

  function swingFlap(time) {
    flap.rotation.x = 1.63 * (smoothstep(time, 0.64, 0.76) - smoothstep(time, 0.51, 0.575));
  }

  function restore() {
    mount.add(root);
    root.position.copy(parkedPosition);
    root.quaternion.copy(parked);
    root.scale.setScalar(parkedScale);
    capsule.top.position.set(0, 0, 0);
    capsule.top.rotation.z = 0;
    capsule.base.position.set(0, 0, 0);
    capsule.base.rotation.z = 0;
    capsule.t.scale.setScalar(toyScale);
    capsule.t.quaternion.copy(toyRotation);
    flap.rotation.x = 0;
  }

  return { capsule, step, swingFlap, restore };
}
