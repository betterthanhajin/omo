const test = require("node:test");
const assert = require("node:assert/strict");

async function play(t, id) {
  const { createStage, scenes } = await import("../src/play/stage.js");
  const ui = { note: "", options: [], hints: [] };
  const ctx = createStage({
    say(text) {
      ui.note = text;
    },
    buttons(options) {
      ui.options = options;
    },
    hint(x, y, dx = 0, dy = 0) {
      ui.hints.push([x, y, dx, dy]);
    },
  });
  const game = scenes[id](ctx);
  let time = 0;
  function frames(seconds = 0.4) {
    const frames = Math.ceil(seconds * 60);
    for (let i = 0; i < frames; i++) game.tick(1 / 60, (time += 1 / 60));
    ctx.root.updateMatrixWorld(true);
  }
  function pointer(action, x, y, step = 0.012) {
    time += step;
    game[action]?.({ x, y, time });
  }
  function tap(x, y) {
    pointer("down", x, y);
    pointer("up", x, y);
    frames();
  }
  function drag(from, to, seconds = 0.48) {
    pointer("down", ...from);
    for (let i = 1; i <= 8; i++) {
      const ratio = i / 8;
      pointer(
        "move",
        from[0] + (to[0] - from[0]) * ratio,
        from[1] + (to[1] - from[1]) * ratio,
        seconds / 8,
      );
      frames(0.016);
    }
    pointer("up", ...to);
    frames();
  }
  function button(label) {
    const action = ui.options.find(([name]) => name === label);
    assert.ok(action, `Missing action: ${label}`);
    action[1]();
    frames();
  }
  function note(pattern) {
    assert.match(ui.note, pattern);
  }
  t.after(() => {
    game.dispose?.();
    ctx.release();
  });
  frames();
  return { ui, ctx, pointer, tap, drag, frames, button, note };
}

test("16 gathers the pressed cloud and waters the pot at the drop location", async (t) => {
  const p = await play(t, 16);
  p.drag([-1.77, 0.94], [0.99, 0.94]);
  p.note(/산허리 안개/);
  p.drag([0, 0.21], [-1.22, 0.27]);
  p.note(/비구름/);
  p.frames(1.4);
  p.note(/비구름/);
  p.drag([-1.22, 0.77], [1.67, 0.77]);
  p.frames(1.4);
  p.note(/꽃이 피었/);
});

test("17 cuts each phase when the spoon reaches the moon, then waits for the cup", async (t) => {
  const p = await play(t, 17);
  const phases = p.ctx.root.children.filter(
    (mesh) => mesh.geometry?.type === "ExtrudeGeometry" && mesh.position.y === 1.04,
  );
  assert.equal(phases.length, 3);
  p.tap(-0.62, 1.04);
  assert.equal(phases.filter((mesh) => mesh.visible).length, 1);
  assert.equal(phases[0].visible, true);
  for (let i = 0; i < 3; i++) {
    p.drag([-1.73, -0.51], [-0.64, 0.84]);
    p.note(/한 입을 떴어요/);
    assert.equal(phases[i].visible, false);
    p.drag([-0.64, 0.84], [1.04, -0.99]);
    p.frames(0.45);
  }
  p.note(/가로등/);
});

test("18 separates only the opened teeth and an octopus resists slow closing", async (t) => {
  const p = await play(t, 18);
  const teeth = p.ctx.root.children.filter((mesh) => mesh.position.z === 0.381);
  p.drag([0, 1.74], [0, 0.34]);
  p.note(/조개/);
  assert.ok(teeth.some((mesh) => mesh.position.y > 1 && Math.abs(mesh.position.x) > 0.25));
  assert.ok(
    teeth
      .filter((mesh) => mesh.position.y < -0.3)
      .every((mesh) => Math.abs(mesh.position.x) < 0.12),
  );
  p.drag([0, 0.2], [0, -1.87]);
  p.note(/문어가 나왔/);
  p.drag([0, -1.68], [0, -0.42], 0.9);
  p.note(/손잡이를 잡았/);
});

test("19 leaves dry paper blank and blends two bands where their drops land", async (t) => {
  const p = await play(t, 19);
  p.tap(-2.16, 0.55);
  p.button("셔츠 말리기");
  p.note(/먼저 묻혀/);
  const localX = 0.173;
  const isStain = (mesh) =>
    Math.abs(mesh.position.x - localX) < 0.001 &&
    mesh.position.y === 0.4 &&
    mesh.position.z === 0.136;
  const findStain = () => {
    let result = null;
    p.ctx.root.traverse((mesh) => {
      if (isStain(mesh)) result = mesh;
    });
    return result;
  };
  p.tap(0.29, 1.81);
  p.frames(0.42);
  const stain = findStain();
  assert.ok(stain?.visible);
  const initial = stain.material.color.getHex();
  p.tap(0.29, 1.55);
  p.frames(0.42);
  assert.notEqual(stain.material.color.getHex(), initial);
  p.button("셔츠 말리기");
  p.note(/작은 무지개/);
  p.button("새 셔츠 걸기");
  assert.equal(stain.visible, false);
});

test("20 erasing a placed roof drops snow onto the waiting train", async (t) => {
  const p = await play(t, 20);
  p.drag([-1.43, 0.85], [0, 1.39]);
  p.note(/눈이 쌓여/);
  p.button("지우개 들기");
  p.drag([-0.61, 1.02], [0.11, 1.38]);
  p.note(/기차가 받아/);
  p.frames(1.4);
  assert.ok(p.ctx.root.children.filter((m) => m.position.z === 0.81 && m.visible).length > 0);
});

test("21 stores and releases wind after a fan stroke and bottle tap", async (t) => {
  const p = await play(t, 21);
  p.tap(0.02, -0.62);
  p.note(/부채를 잡고/);
  p.drag([-1.8, -0.66], [-0.41, -0.61]);
  p.note(/바람이 불어요/);
  p.tap(0.03, -0.63);
  p.note(/병에 바람/);
  p.tap(0.62, -0.63);
  p.note(/씨앗이/);
});

test("22 a floor stop and the half-floor post office have separate outcomes", async (t) => {
  const p = await play(t, 22);
  p.drag([1.93, -1.56], [1.93, -0.6]);
  p.note(/2층과 3층/);
  p.drag([1.93, -0.59], [1.93, 0.52]);
  p.note(/반 층 우체국/);
  p.tap(0.03, 0.43);
  p.note(/편지를 든/);
  p.drag([1.93, 0.52], [1.93, -1.56]);
  p.note(/고개를 내밀/);
});

test("23 moves a stripe to the zebra and builds a path in the river", async (t) => {
  const p = await play(t, 23);
  p.drag([-1.44, -1.7], [-1.48, 1.46]);
  p.note(/등에 붙였/);
  for (const [y, target] of [
    [-1.18, 0.76],
    [-0.66, 0.16],
    [-0.14, -0.83],
  ]) {
    p.drag([-1.44, y], [1.33, target]);
  }
  p.note(/폴짝/);
});

test("24 folding and reopening preserves each delivery", async (t) => {
  const p = await play(t, 24);
  p.drag([-2.12, 0.29], [-0.5, 0.28]);
  p.note(/빵을 건넸/);
  p.button("지도 펴기");
  p.note(/창가에 빵/);
  p.drag([-2.12, -0.59], [-0.5, -0.59]);
  p.note(/꽃을 건넸/);
  p.button("지도 펴기");
  p.note(/창가에 선물/);
});

test("25 waiting for the bus to leave changes the bread sign's ending", async (t) => {
  const p = await play(t, 25);
  p.tap(-1.83, 1.08);
  p.note(/막차에 탔/);
  p.tap(0, 1.08);
  p.note(/하수구/);
  p.frames(8);
  p.tap(1.83, 1.08);
  p.note(/막차를 놓쳤/);
});

test("26 the flashlight must go away and return before a real ball throw", async (t) => {
  const p = await play(t, 26);
  p.drag([-1.96, -1.77], [0.02, -1.77]);
  p.note(/동전과 단추/);
  p.drag([0.02, -1.77], [1.96, -1.77]);
  p.drag([1.96, -1.77], [0.02, -1.77]);
  p.note(/동전은 식탁/);
  p.drag([1.98, -1.91], [0.14, -0.81]);
  p.frames(1);
  p.note(/핀을 쓰러뜨렸/);
});

test("27 a house first lifts the next moon, then repeated trees grow a path", async (t) => {
  const p = await play(t, 27);
  p.tap(1.61, -1.81);
  p.tap(0.38, 0.31);
  p.tap(-1.61, -1.81);
  p.tap(-0.66, 0.66);
  p.note(/지붕 위로 달/);
  p.tap(0, -1.81);
  p.tap(-0.81, 1.03);
  p.tap(-0.46, 1.1);
  p.note(/오솔길/);
});

test("28 only the tape opens the parcel, and a pause changes the reveal", async (t) => {
  const p = await play(t, 28);
  p.drag([0.84, -0.04], [2.52, -0.04], 0.14);
  p.note(/테이프 끝/);
  p.pointer("down", -1.49, 0);
  p.pointer("move", -0.31, 0, 0.18);
  p.frames(0.44);
  p.note(/한쪽 눈/);
  p.pointer("move", 1.42, 0, 0.16);
  p.pointer("up", 1.42, 0);
  p.note(/곤히 자고/);
  p.button("다시 하기");
  p.pointer("down", -1.49, 0);
  p.pointer("move", 1.44, 0, 0.18);
  p.pointer("up", 1.44, 0);
  p.note(/색종이/);
});

test("29 the frog re-enters a real print and then travels to the next one", async (t) => {
  const p = await play(t, 29);
  p.tap(0.52, 1.95);
  p.note(/인화지 밖/);
  p.drag([-0.66, -0.37], [0.59, -0.96]);
  p.note(/사진으로 들어갔/);
  p.tap(0.52, 1.95);
  p.note(/나란히/);
  p.frames(0.9);
  p.tap(0.6, -1.08);
  p.note(/다른 사진으로/);
});

test("30 tapping a paused dumpling leaves it intact, then a pull splits it", async (t) => {
  const p = await play(t, 30);
  p.drag([-2.0, -0.55], [-0.52, -0.55]);
  p.note(/반으로 갈라/);
  p.tap(0, -0.38);
  p.note(/반으로 갈라/);
  p.drag([0, -0.38], [0.71, -0.38]);
  p.note(/반쪽을/);
  p.drag([0.64, -0.38], [1.7, -0.38]);
  p.note(/한 접시를 더/);
});
