const test = require("node:test"),
  assert = require("node:assert/strict");
test("A round contains 30 distinct toys even with reloads and a double spin", async () => {
  const { Dispenser } = await import("../src/logic.js");
  let d = new Dispenser();
  for (let round = 0; round < 2; round++) {
    const seen = new Set();
    for (let n = 0; n < 30; n++) {
      const i = d.start();
      assert(i >= 0 && i < 30 && !seen.has(i));
      assert.equal(d.start(), null);
      assert.equal(d.finish(), i);
      assert.equal(d.finish(), null);
      seen.add(i);
      assert.equal(d.count, n + 1);
      if (n === 15) d = new Dispenser(JSON.parse(JSON.stringify(d.state)));
    }
    assert.equal(seen.size, 30);
  }
});
test("the current display is preserved after reload and a damaged save is ignored", async () => {
  const { Dispenser } = await import("../src/logic.js");
  for (const state of [null, {}, { queue: [3, 3, -1], won: [-5] }, true]) {
    const d = new Dispenser(state);
    const before = d.display.slice();
    assert.equal(before.length, 6);
    const i = d.start();
    assert(before.includes(i));
    d.finish();
    assert.equal(d.display.filter((x) => before.includes(x)).length, 5);
    assert.deepEqual(new Dispenser(d.state).display, d.display);
  }
});
test("twelve moving capsules settle in their cabinet without interpenetration", async () => {
  const { Rack } = await import("../src/logic.js");
  const rack = new Rack();
  rack.mix();
  for (let i = 0; i < 180; i++) rack.step(1 / 90);
  assert.equal(rack.balls.length, 12);
  for (const b of rack.balls) {
    assert(Math.abs(b.x) < 1.53 && b.y >= 3.44 && b.y <= 4.94 && Math.abs(b.z) < 0.92);
    for (const c of rack.balls) if (b !== c) assert(Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) > 1.18);
  }
});
test("Every collectible is a unique volumetric mesh sized for its capsule", async () => {
  const { toy } = await import("../src/studio.js");
  const { toys } = await import("../src/data.js");
  const sig = new Set();
  assert.equal(toys.length, 30);
  for (let i = 0; i < 30; i++) {
    const geo = toy(i).geometry;
    const { min, max } = geo.boundingBox;
    const span = ["x", "y", "z"].map((k) => max[k] - min[k]);
    assert(Math.min(...span) > 0.01);
    assert(Math.abs(Math.max(...span) - 2) < 0.01);
    assert.equal(geo.attributes.color.count, geo.attributes.position.count);
    sig.add([geo.attributes.position.count, ...span].join(","));
  }
  assert.equal(sig.size, 30);
});
