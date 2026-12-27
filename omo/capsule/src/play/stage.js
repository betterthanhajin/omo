import * as T from "three";
import { group, box, mesh, plastic, star, toy } from "../studio.js";
import { first } from "./first.js";
import { second } from "./second.js";

export const scenes = { ...first, ...second };
const up = new T.Vector3(0, 1, 0);

// Every toy uses the same six-unit square, so gesture distances are device independent.
export function createStage(ui) {
  const root = new T.Group();
  const owned = new Set();
  function own(resource) {
    owned.add(resource);
    return resource;
  }
  const spheres = new Map();
  const pole = own(new T.CylinderGeometry(1, 1, 1, 12));
  function solid(m) {
    own(m.geometry);
    own(m.material);
    return m;
  }
  return {
    hint() {},
    ...ui,
    root,
    group: (x, y, z) => group(root, x, y, z),
    toy(id, x = 0, y = 0, scale = 1, z = 0) {
      const m = toy(id - 1);
      // The geometry stays in the album cache, but games can tint their own copy.
      m.material = own(m.material.clone());
      m.position.set(x, y, z);
      m.scale.setScalar(scale);
      root.add(m);
      return m;
    },
    sphere(x, y, z, rx, ry, rz, c) {
      const key = [rx, ry, rz].join(",");
      if (!spheres.has(key)) spheres.set(key, new T.SphereGeometry(1, 20, 14).scale(rx, ry, rz));
      return solid(mesh(root, spheres.get(key), plastic(c), x, y, z));
    },
    box(x, y, z, w, h, d, c, r = 0.08) {
      return solid(box(root, plastic(c), x, y, z, w, h, d, r, 2));
    },
    star(x, y, z, size, c) {
      const m = solid(star(root, plastic(c), x, y, z, 1));
      m.geometry.scale(size, size, size);
      return m;
    },
    rod(a, b, r, c) {
      const v = new T.Vector3(...b).sub(new T.Vector3(...a));
      const m = solid(mesh(root, pole, plastic(c)));
      m.position.set(...a).addScaledVector(v, 0.5);
      m.scale.set(r, v.length(), r);
      m.quaternion.setFromUnitVectors(up, v.normalize());
      return m;
    },
    own,
    release() {
      root.clear();
      for (const item of owned) item.dispose();
      owned.clear();
    },
  };
}
