const test = require("node:test");
const assert = require("node:assert/strict");

async function launch(id) {
  const { createStage, scenes } = await import("../src/play/stage.js");
  const ui = {
    say(text) {
      ui.note = text;
    },
    buttons(actions) {
      ui.actions = actions;
    },
  };
  const ctx = createStage(ui);
  const game = scenes[id](ctx);
  return { ctx, game, ui };
}
test("Every toy supports gestures and reusable 3D scenes with finite transforms", async () => {
  const { toys } = await import("../src/data.js");
  for (const { id, name } of toys) {
    const { ctx, game, ui } = await launch(Number(id));
    assert.ok(ui.note && ctx.root.children.length, name);
    assert.ok(game.down || game.up || game.move, name);
    let t = 0;
    function frames(n) {
      for (let i = 0; i < n; i++) game.tick?.(1 / 30, (t += 1 / 30));
      ctx.root.updateMatrixWorld(true);
      ctx.root.traverse((mesh) =>
        assert.ok(mesh.matrixWorld.elements.every(Number.isFinite), name),
      );
    }
    const point = (x, y) => ({ x, y, time: t });
    frames(3);
    for (const dir of [-1, 1]) {
      game.down?.(point(-2 * dir, dir));
      for (let i = 0; i < 11; i++) {
        game.move?.(point((i * 0.4 - 2) * dir, (1 - i * 0.3) * dir));
        frames(1);
      }
      game.up?.(point(2 * dir, -2 * dir));
      frames(40);
      for (const [, act] of [...ui.actions]) {
        act();
        frames(38);
      }
    }
    game.dispose?.();
    ctx.release();
    assert.equal(ctx.root.children.length, 0);
  }
});
test("A torn receipt appears as a line on the next receipt", async () => {
  const { game, ui, ctx } = await launch(3);
  const click = (label) => ui.actions.find(([l]) => l === label)[1]();
  game.down({ x: -1.45, y: 1.3, time: 0 });
  click("뽑기");
  assert.match(ui.note, /1회/);
  click("찢기");
  click("뽑기");
  assert.match(ui.note, /찢기 1회/);
  ctx.release();
});

test("The same ingredients separately give rain and popcorn and together start a shower", async () => {
  const { game, ui, ctx } = await launch(1);
  ui.actions[1][1]();
  assert.match(ui.note, /비가/);
  for (let i = 0; i < 75; i++) game.tick(1 / 30, i / 30);
  ui.actions[0][1]();
  assert.match(ui.note, /팝콘이/);
  ui.actions[1][1]();
  assert.match(ui.note, /소나기/);
  ctx.release();
});
test("A slow pull, pause and fast peel reveal three different reactions", async () => {
  for (const [distance, duration, expect] of [
    [1, 0.3, /한쪽 눈/],
    [3, 1.8, /자고/],
    [3, 0.23, /색종이/],
  ]) {
    const { game, ui, ctx } = await launch(28);
    game.down({ x: -1.5, y: 0, time: 0 });
    const p = { x: distance - 1.5, y: 0, time: duration };
    game.move(p);
    game.up(p);
    assert.match(ui.note, expect);
    ctx.release();
  }
});
test("Sharing half the dumpling brings a second plate", async () => {
  const { game, ui, ctx } = await launch(30);
  for (const [x, target] of [
    [-2, -0.5],
    [0, 0.7],
    [0.4, 1.9],
  ]) {
    game.down({ x, y: -0.38, time: 0 });
    const end = { x: target, y: -0.38, time: 0.5 };
    game.move(end);
    game.up(end);
    game.tick(0.05, 0.5);
  }
  assert.match(ui.note, /한 접시/);
  ctx.release();
});
