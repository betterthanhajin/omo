const test = require("node:test");
const assert = require("node:assert/strict");

test("feedback follows the actual grab, even after a last-second move", async () => {
  const { grabCues } = await import("../src/claw/feedback.js");
  const { release, liftStart, slipTime, prizeAt } = await import("../src/claw/motion.js");
  for (const kind of ["catch", "slip", "miss"]) {
    const events = [];
    const approach = 340;
    const cues = grabCues(kind, 0, slipTime(0.5), approach, (name) =>
      events.push([name, ms - approach]),
    );
    let ms = 0;
    for (; ms < 5000; ms += 17) {
      cues(ms);
      cues(ms);
    }
    assert.deepEqual(
      events.map(([name]) => name),
      {
        catch: ["grip", "open", "land", "door"],
        slip: ["grip", "slip", "open"],
        miss: ["empty", "open"],
      }[kind],
    );
    assert.ok(events[0][1] >= 1000 && events[0][1] < liftStart);
    if (kind === "slip") assert.ok(Math.abs(events[1][1] - liftStart - slipTime(0.5)) < 18);
    if (kind === "catch") {
      assert.ok(Math.abs(events[1][1] - release) < 18);
      assert.ok(prizeAt(events[2][1], 0).y < 1.05);
      assert.ok(prizeAt(events[3][1], 0).door < 0.02);
    }
  }
});

test("skipping frames never plays a backlog of impacts", async () => {
  const { grabCues } = await import("../src/claw/feedback.js");
  const events = [];
  const update = grabCues("catch", 1, 0, 0, (name) => events.push(name));
  update(22);
  update(4470);
  assert.deepEqual(events, []);
});

test("the cabinet samples have headroom, quiet tails and distinct attacks", async () => {
  const { makeSample } = await import("../src/claw/sound.js");
  const attacks = new Set();
  for (const key of ["motor", "press", "grip", "empty", "open", "slip", "land", "door"]) {
    const data = makeSample(key);
    const peak = Math.max(...data.map(Math.abs));
    assert.ok(peak > 0.045 && peak < 0.65, key);
    if (key !== "motor") {
      assert.ok(Math.abs(data.at(-1)) < 0.001);
      attacks.add(data.slice(1, 24).join(","));
    }
  }
  assert.equal(attacks.size, 7);
});
