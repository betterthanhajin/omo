const test = require("node:test");
const assert = require("node:assert/strict");

test("the claw only keeps a centered plush, with no random losses or duplicate wins", async () => {
  const { Round, friends } = await import("../src/claw/round.js");
  const game = new Round();
  for (const [i, toy] of friends.entries()) {
    const { x, z } = toy;
    assert.equal(game.grip(x, z).kind, "catch");
    assert.equal(game.caught.length, i, "a preview or an interrupted lift must not count");
    assert.equal(game.grip(x, z).index, i);
    game.collect(i);
    game.collect(i);
    assert.equal(game.caught.length, i + 1);
    assert.equal(game.grip(x, z).kind, "miss");
  }
  assert.equal(game.complete, true);
  game.reset();
  assert.deepEqual(game.caught, []);
  assert.equal(game.complete, false);
});

test("a near miss slips, empty space misses, and depth matters", async () => {
  const { Round, friends } = await import("../src/claw/round.js");
  const game = new Round();
  const { x, z } = friends[0];
  assert.equal(game.grip(x + 0.49, z).kind, "slip");
  assert.equal(game.grip(x, z - 1.3).kind, "miss");
  assert.equal(game.grip(x + 0.15, z - 0.12).kind, "catch");
  assert.deepEqual(game.caught, []);
});

test("restored plush progress never includes corrupt or duplicate entries", async () => {
  const { Round, friends } = await import("../src/claw/round.js");
  assert.deepEqual(new Round("bad").caught, []);
  const game = new Round([2, 4, 4, -1, 6, "1", 0.5]);
  assert.deepEqual(game.caught, [2, 4]);
  assert.equal(game.grip(friends[4].x, friends[4].z).kind, "miss");
  assert.equal(game.complete, false);
});

test("all five plush models are three-dimensional and fit through the prize hatch", async () => {
  const { prizeAt, release } = await import("../src/claw/motion.js");
  const { plush } = await import("../src/claw/models.js");
  const { Box3, Vector3 } = await import("three");
  const shapes = new Set();
  for (let i = 0; i < 5; i++) {
    const body = plush(i);
    const size = new Box3().setFromObject(body).getSize(new Vector3());
    assert.ok(size.x > 1 && size.z > 0.84 && size.y > 1.16);
    const atDoor = prizeAt(release + 655, i);
    body.rotation.x = atDoor.pitch;
    body.scale.set(1, atDoor.sy, atDoor.sz);
    const inHatch = new Box3().setFromObject(body, true);
    assert.ok(size.x < 1.48);
    assert.ok(atDoor.y + inHatch.max.y < 1.56 && atDoor.y + inHatch.min.y > 0.5);
    shapes.add(size.toArray().join(","));
  }
  assert.equal(shapes.size, 5);
});
