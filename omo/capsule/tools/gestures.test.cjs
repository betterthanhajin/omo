const test = require("node:test");
const assert = require("node:assert/strict");

async function play(id) {
  const { createStage, scenes } = await import("../src/play/stage.js");
  const ui = {};
  const ctx = createStage({
    say: (text) => (ui.text = text),
    buttons: (options) => (ui.options = options),
    hint: (...coords) => (ui.hint = coords),
  });
  const game = scenes[id](ctx);
  let t = 0;
  const step = (n = 1) => {
    for (let j = 0; j < n; j++) game.tick?.(1 / 30, (t += 1 / 30));
  };
  function drag(x, y, u = x, v = y) {
    game.down?.({ x, y, time: t });
    for (let i = 1; i <= 8; i++) {
      game.move?.({ x: x + ((u - x) * i) / 8, y: y + ((v - y) * i) / 8, time: t });
      step();
    }
    game.up?.({ x: u, y: v, time: t });
    step(2);
  }
  step(16);
  return { ui, ctx, game, drag, step };
}
test("All toys mark an on-stage first gesture", async () => {
  for (let id = 1; id <= 30; id++) {
    const { ui, ctx, drag, step } = await play(id);
    assert.ok(ui.hint, "missing gesture for " + id);
    const [x, y, dx = 0, dy = 0] = ui.hint;
    assert.ok(
      [x, y, x + dx, y + dy].every((n) => Math.abs(n) <= 3),
      "gesture outside " + id,
    );
    const initial = ui.text;
    drag(x, y, x + dx, y + dy);
    step(22);
    assert.notEqual(ui.text, initial, "first gesture should explain what changed on " + id);
    ctx.release();
  }
});
test("Taps on empty scenery do not reveal secrets or spend an action", async () => {
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 15]) {
    const { ui, ctx, drag } = await play(id);
    const initial = ui.text;
    drag(2.75, 2.71);
    assert.equal(ui.text, initial, "miss on " + id);
    ctx.release();
  }
});
test("The left O accepts a real drop. The floor does not", async () => {
  const { ui, drag, ctx } = await play(1);
  drag(-1.38, -1.58, 0.1, -1.32);
  assert.doesNotMatch(ui.text, /팝콘/);
  drag(1.32, -1.58, -1.65, 0.35);
  assert.match(ui.text, /비가/);
  drag(-1.38, -1.58, -1.65, 0.35);
  assert.match(ui.text, /소나기/);
  ctx.release();
});
test("Only a tear starting on the paper appears on the next print", async () => {
  const { ui, drag, step, ctx } = await play(3);
  drag(0.9, 1.4);
  step(16);
  drag(2.61, -0.6, 2.61, -2.1);
  assert.match(ui.text, /찢기 0회/);
  drag(0.1, -0.7, 1.42, -1.2);
  drag(0.9, 1.4);
  assert.match(ui.text, /찢기 1회/);
  ctx.release();
});
test("Fishing needs a real cast. Reeling back up keeps the deepest point", async () => {
  const { ui, game, ctx } = await play(5);
  game.down({ x: 2.14, y: 2 });
  game.move({ x: 2.14, y: -1.87 });
  game.move({ x: 2.14, y: 1.6 });
  game.up({ x: 2.14, y: 1.6 });
  assert.match(ui.text, /모래시계/);
  ctx.release();
});
test("The seed for the market must hit the bin, and the lid opens the stand", async () => {
  const { ui, drag, ctx, step } = await play(7);
  drag(-1.74, 1.83, 1, 1.56);
  assert.doesNotMatch(ui.text, /열렸/);
  step(16);
  drag(-1.74, 1.83, 0, -1.32);
  assert.match(ui.text, /뚜껑/);
  drag(0, -0.73);
  assert.match(ui.text, /잼/);
  ctx.release();
});
test("The three pocket stages need different gestures", async () => {
  const { ui, drag, step, ctx } = await play(15);
  drag(0, 0, 0, -1.4);
  assert.match(ui.text, /옆/);
  drag(0, 0, 1.32, 0);
  assert.match(ui.text, /문질/);
  step(20);
  drag(0, -0.46, 0.8, -0.46);
  assert.match(ui.text, /귀/);
  drag(0, 0.64, 1, 0.64);
  assert.match(ui.text, /귀/);
  drag(0, 0.6, 0, -1.1);
  assert.match(ui.text, /달팽이/);
  ctx.release();
});

test("Rolling kimbap needs a real upward gesture and three ingredients", async () => {
  const { drag, ui, ctx, step } = await play(13);
  drag(0, 2.12, 0.15, 1.43);
  drag(0, 1.7, 0, -0.47);
  drag(0, 1.28, 0, -1);
  assert.doesNotMatch(ui.text, /말아/);
  drag(0, 2.12, 0.8, 0.1);
  assert.match(ui.text, /말아/);
  drag(0, -0.84, 0, -1.78);
  assert.doesNotMatch(ui.text, /웃고/);
  drag(0, -1.74, 0, 1.17);
  step(28);
  assert.match(ui.text, /웃고/);
  drag(0.25, 0.32);
  assert.match(ui.text, /표정/);
  ctx.release();
});
test("The dog stays on the bench until the light moves and reaches the tree", async () => {
  const { ctx, drag, step } = await play(14);
  const dog = ctx.root.getObjectByName("toy-13");
  step(45);
  assert.ok(dog.position.y > -0.75);
  drag(-0.15, 1.81, -2.12, 1.81);
  step(62);
  assert.ok(dog.position.y > 1.2);
  step(40);
  assert.ok(dog.position.y > 1.2);
  ctx.release();
});
test("The frog takes a towel then tapes the paper closed", async () => {
  const { ui, drag, step, ctx } = await play(8);
  for (const ending of [/목욕/, /수건/, /테이프/]) {
    drag(2, -2, -0.9, 1.2);
    step(18);
    assert.match(ui.text, ending);
    drag(0, 0);
    step(16);
  }
  ctx.release();
});
test("A long continuous line can still close after the first 60 samples", async () => {
  const { game, ctx, ui } = await play(11);
  game.down({ x: 1.92, y: 0 });
  for (let k = 1; k <= 100; k++)
    game.move({ x: 1.92 * Math.cos(k * 0.02 * Math.PI), y: 1.8 * Math.sin(k * 0.02 * Math.PI) });
  game.up({ x: 1.92, y: 0 });
  assert.match(ui.text, /데굴/);
  ctx.release();
});
