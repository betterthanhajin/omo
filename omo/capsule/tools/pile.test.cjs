const test = require("node:test");
const assert = require("node:assert/strict");
const game = () => import("../src/claw/round.js");
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

test("lifting a support unseats both top toys and moves the other plush", async () => {
  const { Round } = await game();
  const round = new Round();
  const start = round.snapshot();
  assert.ok(start[3].y - start[0].y > 0.8);
  const turn = round.begin(0, 0);
  turn.advance(1080);
  assert.ok(distance(start[3], round.poses[3]) < 0.02);
  turn.advance(1800);
  assert.ok(distance(start[3], round.poses[3]) > 0.25);
  turn.advance(4470);
  for (const i of [3, 4]) assert.ok(round.poses[i].y < start[i].y - 0.36);
  assert.ok(distance(round.poses[1], start[1]) > 0.035);
  assert.deepEqual(round.caught, []);
  round.collect(0);
  const saved = round.snapshot();
  const restored = new Round(round.caught, saved);
  assert.deepEqual(restored.snapshot(), saved);
  for (const i of [1, 2, 3, 4]) {
    const p = restored.poses[i];
    assert.deepEqual(restored.grip(p.x, p.z), { kind: "catch", index: i });
  }
});

test("a glancing grip moves the missed toy toward the grab and leaves it there", async () => {
  const { Round } = await game();
  const round = new Round();
  const start = round.snapshot();
  const turn = round.begin(0.5, 0);
  turn.advance(1390);
  assert.ok(round.poses[0].y > start[0].y + 0.15);
  turn.advance(2800);
  assert.ok(round.poses[0].x > start[0].x + 0.06);
  assert.deepEqual(round.caught, []);
  assert.deepEqual(new Round([], round.snapshot()).snapshot(), round.snapshot());
  round.reset();
  assert.deepEqual(round.snapshot(), start);
});

test("one skipped animation, mobile frames and high refresh rates settle identically", async () => {
  const { Round } = await game();
  const run = (step) => {
    const round = new Round();
    const turn = round.begin(0, 0);
    for (let t = 0; t < 4470; t += step) turn.advance(t);
    turn.advance(4470);
    return round.snapshot();
  };
  assert.deepEqual(run(1000 / 30), run(1000 / 120));
  assert.deepEqual(run(5000), run(1000 / 60));
});

test("legacy scores and malformed layouts cannot strand a prize in the air", async () => {
  const { Round } = await game();
  const poses = new Round().snapshot();
  poses[0] = null;
  poses[3].y = 3.52;
  for (const data of [null, {}, poses, [null]]) {
    const round = new Round([0], data);
    assert.deepEqual(round.caught, [0]);
    assert.ok(round.poses[3].y < 3.1);
  }
});

test("only the stack over the missing support tips over", async () => {
  const { Round } = await game();
  const round = new Round();
  const start = round.snapshot();
  const turn = round.begin(start[1].x, start[1].z);
  turn.advance(1360);
  assert.ok(Math.abs(round.poses[3].tilt - start[3].tilt) > 0.2);
  turn.advance(4470);
  assert.ok(round.poses[3].y < 3.1);
  assert.deepEqual(round.snapshot()[4], start[4]);
});

test("all 120 orders stay playable through reloads, with no overlapping prizes", async () => {
  const { Round } = await game();
  let finished = 0;
  function play(round) {
    if (round.complete) finished++;
    for (const [index, p] of round.poses.entries()) {
      if (!p) continue;
      for (const other of round.poses) {
        if (other && other !== p) assert.ok(distance(p, other) > 1.05);
      }
      const next = new Round(round.caught, round.snapshot());
      assert.deepEqual(next.snapshot(), round.snapshot());
      const x = Math.round(p.x * 4) / 4,
        z = Math.round(p.z * 4) / 4;
      assert.deepEqual(next.grip(x, z), { index, kind: "catch" });
      next.begin(x, z).advance(4470);
      next.collect(index);
      play(next);
    }
  }
  play(new Round());
  assert.equal(finished, 120);
});

test("refill lands the front row first and ends on the exact playable stack", async () => {
  const { Round } = await game();
  const { refillAt } = await import("../src/claw/motion.js");
  const round = new Round();
  const pose = (ms) => round.poses.map((p, i) => refillAt(p, i, ms));
  assert.ok(pose(0).every((p, i) => p.y > round.poses[i].y));
  const halfway = pose(300);
  assert.ok(halfway.slice(0, 3).every((p) => p.y < 2.51));
  assert.ok(halfway.slice(3).every((p) => p.y > round.poses[3].y + 0.1));
  assert.deepEqual(pose(650), round.poses);
});
