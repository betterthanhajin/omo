const test = require("node:test");
const assert = require("node:assert/strict");

async function fixture() {
  const { Scene, Raycaster, Vector3 } = await import("three");
  const { machine } = await import("../src/machine.js");
  const scene = new Scene();
  const draw = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
  global.document = { createElement: () => ({ getContext: () => draw }) };
  const cabinet = machine(scene, [1, 7, 0, 27, 16, 2]);
  delete global.document;
  scene.updateMatrixWorld(true);
  function firstSolid(start, direction) {
    return new Raycaster(new Vector3(...start), new Vector3(...direction))
      .intersectObject(scene, true)
      .find(({ object }) => object.isMesh && !object.material.transparent);
  }
  return { cabinet, firstSolid };
}

test("the original selected capsule drops inside before opening the tray flap", async () => {
  const { cabinet } = await fixture();
  const { mount, c } = cabinet.holders[5];
  const toy = c.t;
  const home = c.root.quaternion.clone();
  const motion = cabinet.dispense(5);

  assert.equal(motion.capsule, c);
  assert.equal(c.root.parent, cabinet.g);
  assert.equal(c.t, toy);
  assert(c.root.position.y > 4);
  motion.step(0.42);
  assert(c.root.position.y < 2.9 && c.root.position.z < 1.55);
  assert.equal(cabinet.flap.rotation.x, 0);
  motion.step(0.58);
  assert(c.root.position.z > 1.55 && c.root.position.y < 1.2);
  assert(cabinet.flap.rotation.x < -0.3);
  motion.step(0.69);
  assert(c.root.position.z > 1.9 && c.root.position.y < 1);
  assert(c.root.scale.x < 0.4);
  motion.restore();

  assert.equal(c.root.parent, mount);
  assert(c.root.quaternion.angleTo(home) < 1e-6);
  assert.equal(c.root.scale.x, 0.622);
  assert.equal(cabinet.flap.rotation.x, 0);
});

test("rays enter the dispensing cavity through the front and the hopper floor through the top", async () => {
  const { firstSolid } = await fixture();
  const throughMouth = firstSolid([0, 0.82, 4], [0, 0, -1]);
  const besideMouth = firstSolid([1.05, 0.82, 4], [0, 0, -1]);
  const throughHopper = firstSolid([0, 3.09, 0.52], [0, -1, 0]);
  const besideHopper = firstSolid([1.2, 3.09, 0.52], [0, -1, 0]);
  assert(throughMouth.point.z < 1.45);
  assert(besideMouth.point.z > 1.55);
  assert(throughHopper.point.y < 2.8);
  assert(besideHopper.point.y > 2.88);
});
