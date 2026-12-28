const test = require("node:test");
const assert = require("node:assert/strict");
const motion = () => import("../src/claw/motion.js");

test("the suspended head trails a moving trolley, swings past it and comes to rest", async () => {
  const { Drive } = await motion();
  for (const step of [1 / 30, 1 / 120]) {
    const drive = new Drive();
    let lag = 0,
      overshoot = 0;
    for (let t = 0; t < 1.8; t += step) {
      drive.step(1.58, -1.31, step);
      lag = Math.min(lag, drive.dx);
      overshoot = Math.max(overshoot, drive.dx);
      assert.ok(Math.hypot(drive.dx, drive.dz) < 0.28);
    }
    assert.ok(lag < -0.045 && overshoot > 0.02);
    assert.ok(drive.settled(1.58, -1.31));
  }
});

test("a prize keeps its size in free fall, rebounds on the tray and pushes the flap open", async () => {
  const { prizeAt, release, reveal } = await motion();
  const a = prizeAt(release, 0),
    b = prizeAt(release + 120, 0),
    c = prizeAt(release + 240, 0);
  assert.ok(a.y - b.y < b.y - c.y);
  assert.equal(c.sy, 1);
  const tray = Array.from({ length: 100 }, (_, i) => prizeAt(release + 10 * i, 0));
  const contact = tray.findIndex((p) => p.y <= 1.02);
  assert.ok(contact > 30 && tray[contact + 6].y > tray[contact].y);
  assert.ok(tray.every((p) => p.y >= 0.95 && (p.y < 2 || p.sy === 1)));
  assert.ok(tray.some((p) => p.door > 1 && p.z > 2));
  const out = prizeAt(reveal, 0);
  assert.ok(out.z > 2.6 && out.sy === 1);
});

test("a glancing grip lifts less and drops earlier, with a damped landing", async () => {
  const { Round } = await import("../src/claw/round.js");
  const { liftStart } = await motion();
  const sample = (distance) => {
    const round = new Round();
    const turn = round.begin(distance, 0);
    return Array.from({ length: 121 }, (_, i) => {
      turn.advance(liftStart + 10 + i * 10);
      return round.poses[0].y - turn.from.y;
    });
  };
  const near = sample(0.37),
    far = sample(0.65);
  assert.ok(Math.max(...near) > Math.max(...far));
  assert.ok(near.findLastIndex((v) => v > 0) > far.findLastIndex((v) => v > 0));
  assert.ok(near.every((v) => v >= 0));
  assert.equal(near.at(-1), 0);
});

test("a fast reversal keeps the trolley and wrist inside the case", async () => {
  const { Drive } = await motion();
  const d = new Drive(-1.83, -1.48);
  for (const side of [1, -1, 1]) {
    for (let i = 0; i < 36; i++) {
      d.step(side * 1.83, side > 0 ? 0.82 : -1.48, 1 / 60);
      assert.ok(Math.abs(d.x) <= 1.83 && Math.abs(d.x + d.dx) <= 1.9);
      assert.ok(d.z >= -1.48 && d.z <= 0.82);
    }
  }
  d.step(0, 0, 30);
  assert.ok(d.settled(0, 0));
});
