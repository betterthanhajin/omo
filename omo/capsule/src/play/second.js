import * as T from "three";

const cream = "#fff1d7";
const white = "#fff9f1";
const gold = "#ffc449";
const coral = "#ff7867";
const red = "#e85350";
const rose = "#ff92ae";
const mint = "#74d6ae";
const leaf = "#52aa73";
const blue = "#59b8ef";
const sky = "#b9e8fc";
const ink = "#53658b";
const midnight = "#687cbd";
const lavender = "#c6ace9";
const stone = "#ab8e77";
const navy = "#354a74";

const clamp = (n, min = 0, max = 1) => T.MathUtils.clamp(n, min, max);
const mix = (a, b, p) => a + (b - a) * p;
const damp = (a, b, dt, rate = 12) => mix(a, b, 1 - Math.exp(-dt * rate));
const at = (p, x, y, radius) => Math.hypot(p.x - x, p.y - y) <= radius;
const both = [-1, 1];
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

function controls(ctx, help, actions = []) {
  ctx.say(help);
  ctx.buttons(actions);
}

function background(ctx, color) {
  ctx.box(0, 0, -1.5, 5.64, 5.48, 0.18, color, 0.26);
}

function dots(ctx, origin, pieces, color) {
  return pieces.map(([x, y, rx, ry, rz]) => {
    const mesh = ctx.sphere(x, y, 0, rx, ry, rz, color);
    origin.add(mesh);
    return mesh;
  });
}

function sparkles(ctx, count, color = gold) {
  return many(count, () => {
    const mesh = ctx.star(0, 0, 2, 0.11, color);
    mesh.visible = false;
    return mesh;
  });
}

function sparkling(stars, t, x, y, power = 1) {
  stars.forEach((m, i) => {
    m.visible = power > 0.02;
    const a = (i / stars.length) * 2 * Math.PI + t * 0.7;
    const radius = (0.52 + 0.16 * Math.sin(t * 4 + i)) * (0.5 + 0.5 * power);
    m.position.set(x + Math.cos(a) * radius, y + Math.sin(a) * radius, 2);
    m.rotation.z = t + i;
    m.scale.setScalar(Math.max(0.01, power * (0.7 + 0.3 * Math.cos(t * 5 + i))));
  });
}

function setMaterial(mesh, color) {
  if (mesh.userData.toyColor === color) return;
  if (!mesh.userData.toyColor) mesh.material = mesh.material.clone();
  mesh.userData.toyColor = color;
  mesh.material.color.set(color);
}

function cloud(ctx, x, y, z, scale = 1, color = white) {
  const g = ctx.group(x, y, z);
  dots(
    ctx,
    g,
    [
      [0, 0, 0.51, 0.28, 0.22],
      [-0.41, -0.039, 0.34, 0.219, 0.215],
      [0.37, -0.045, 0.335, 0.199, 0.18],
      [-0.212, 0.176, 0.297, 0.283, 0.23],
      [0.123, 0.198, 0.321, 0.258, 0.24],
    ],
    color,
  );
  g.scale.setScalar(scale);
  return g;
}

function flower(ctx, group, x, y, color, size = 0.22) {
  many(5, (i) => {
    const angle = (i / 5) * Math.PI * 2;
    const p = ctx.sphere(
      x + Math.cos(angle) * size * 0.68,
      y + Math.sin(angle) * size * 0.68,
      0.38,
      size * 0.49,
      size * 0.49,
      0.075,
      color,
    );
    group.add(p);
  });
  group.add(ctx.sphere(x, y, 0.46, size * 0.4, size * 0.4, 0.09, gold));
}

function mountain(ctx, x, y, z, size, color) {
  const m = ctx.box(x, y, z, size, size, 0.16, color, 0.12);
  m.rotation.z = Math.PI / 4;
  return m;
}

function ironing(ctx) {
  background(ctx, "#cfe8ec");
  mountain(ctx, -0.99, -0.38, -0.86, 2.1, "#a8c6c8");
  mountain(ctx, 0.67, -0.29, -0.98, 2.64, "#b7d4d6");
  ctx.box(0, -1.98, -0.76, 5.45, 1.3, 0.17, "#a6d1b4", 0.23);
  const tuft = cloud(ctx, 0, 0.8, 0.16, 1.46);
  const fog = cloud(ctx, 0, 0.13, 0.28, 1.5, sky);
  fog.visible = false;
  const iron = ctx.toy(16, -1.77, 0.94, 0.72, 1.04);
  iron.rotation.z = 0.11;
  const pot = ctx.box(1.67, -1.95, 0.4, 0.95, 0.72, 0.37, coral, 0.14);
  ctx.box(1.67, -1.66, 0.44, 1.04, 0.16, 0.39, rose, 0.07);
  const plant = ctx.group(1.67, -1.59, 0.44);
  plant.add(ctx.rod([0, 0, 0], [0, 0.58, 0], 0.05, leaf));
  for (const sign of both) {
    const a = ctx.sphere(sign * 0.15, 0.23 + sign * 0.06, 0.02, 0.21, 0.092, 0.075, mint);
    a.rotation.z = sign * 0.53;
    plant.add(a);
  }
  const bloom = ctx.group(0, 0, 0.11);
  flower(ctx, bloom, 0, 0.59, rose, 0.22);
  plant.add(bloom);
  const rain = many(17, () => ctx.sphere(0, 0, 0.7, 0.044, 0.115, 0.052, blue));
  const stars = sparkles(ctx, 6);
  let state = 0,
    drag = null,
    passes = 0,
    fogX = 0,
    wet = 0;
  function show() {
    controls(
      ctx,
      [
        "다리미를 구름 위로 쓱 밀어 보세요.",
        "산허리 안개를 잡고 한쪽에 모아 보세요.",
        "비구름을 화분 위로 옮겨 주세요.",
        "화분에 꽃이 피었어요. 구름을 다시 다려 볼까요?",
      ][state],
      [
        [
          ["다리기", "안개 모으기", "화분에 비 내리기", "다시 하기"][state],
          () => {
            if (state === 3) reset();
            else if (state === 2) {
              fogX = 1.67;
              wet = 1.12;
              advance();
            } else advance();
          },
        ],
      ],
    );
  }
  function advance() {
    state = Math.min(state + 1, 3);
    show();
  }
  function reset() {
    state = 0;
    drag = null;
    passes = 0;
    fogX = 0;
    wet = 0;
    iron.position.x = -1.77;
    iron.position.y = 0.94;
    show();
  }
  show();
  return {
    down(p) {
      if (
        state < 3 &&
        (state === 0
          ? at(p, iron.position.x, iron.position.y, 1.08) || at(p, 0, 0.8, 1.15)
          : at(p, fogX, 0.58, 1.23))
      )
        drag = p;
    },
    move(p) {
      if (!drag) return;
      if (state === 0) {
        iron.position.x = clamp(p.x, -2.2, 2.2);
        iron.position.y = clamp(p.y, 0.36, 1.36);
        if (Math.abs(p.x) < 1.05) passes += Math.abs(p.x - drag.x);
        if (passes > 0.96) {
          drag = null;
          advance();
          return;
        }
      } else fogX = clamp(p.x, -1.85, 1.85);
      drag = p;
    },
    up() {
      if (!drag) return;
      if (state === 1 && Math.abs(fogX) > 0.45) advance();
      drag = null;
    },
    tick(dt, t) {
      tuft.visible = state === 0;
      fog.visible = state > 0;
      fog.position.x = damp(fog.position.x, fogX, dt);
      fog.position.y = damp(fog.position.y, state < 2 ? 0.19 : 0.77, dt);
      fog.scale.x = damp(fog.scale.x, state === 1 ? 2.64 : 1.06, dt);
      fog.scale.y = damp(fog.scale.y, state === 1 ? 0.57 : 0.98, dt);
      if (!drag && state > 0) {
        iron.position.x = damp(iron.position.x, -1.91, dt);
        iron.position.y = damp(iron.position.y, 1.77, dt);
      }
      if (state === 2 && Math.abs(fogX - 1.67) < 0.49) {
        wet += dt;
        if (wet > 1.1) advance();
      }
      pot.scale.x = 1 + (state === 3 ? Math.sin(t * 4) * 0.033 : 0);
      bloom.scale.setScalar(state === 3 ? 1 + 0.07 * Math.sin(t * 5) : 0.001);
      rain.forEach((m, i) => {
        m.visible = state === 2;
        m.position.x = fog.position.x + ((i % 7) - 3) * 0.146;
        m.position.y = 0.56 - ((t * 2.36 + i * 0.153) % 1) * 2.18;
      });
      sparkling(stars, t, 1.67, -0.98, state === 3 ? 1 : 0);
    },
  };
}

function spoonMoon(ctx) {
  background(ctx, "#8294c9");
  ctx.box(0, -2.09, -0.91, 5.43, 1.25, 0.18, "#9dace0", 0.19);
  const skyStars = sparkles(ctx, 10, cream);
  skyStars.forEach((m, i) => m.position.set(-2.44 + i * 0.53, 1.42 + (i % 3) * 0.48, -0.61));
  const moon = ctx.sphere(-0.6, 1.02, -0.3, 0.87, 0.87, 0.258, "#ffdb7d");
  const cuts = many(3, (i) =>
    ctx.sphere(
      0.14 - i * 0.31,
      1.09 + 0.05 * i,
      -0.01,
      0.39 + i * 0.122,
      0.51 + i * 0.11,
      0.15,
      "#8294c9",
    ),
  );
  const cup = ctx.toy(17, 1.02, -1.26, 0.95, 0.27);
  const spoon = ctx.group(-1.86, -0.65, 1.13);
  spoon.add(ctx.sphere(0, 0, 0, 0.34, 0.22, 0.105, coral));
  spoon.add(ctx.rod([0, 0, 0], [-0.76, -0.58, 0.02], 0.061, coral));
  spoon.add(ctx.sphere(-0.76, -0.58, 0.02, 0.071, 0.071, 0.071, coral));
  const scoop = ctx.sphere(0, 0.078, 0.12, 0.205, 0.205, 0.11, gold);
  spoon.add(scoop);
  const small = ctx.sphere(1.04, -0.44, 1.29, 0.198, 0.198, 0.125, gold);
  const lamps = both.map((sign) => {
    const g = ctx.group(sign * 2.06, -1.54, -0.18);
    g.add(ctx.rod([0, -0.57, 0], [0, 0.57, 0], 0.043, navy));
    g.add(ctx.rod([0, 0.57, 0], [sign * 0.255, 0.62, 0], 0.041, navy));
    g.add(ctx.sphere(sign * 0.26, 0.568, 0, 0.143, 0.121, 0.106, cream));
    return g;
  });
  const sparks = sparkles(ctx, 6, cream);
  let count = 0,
    loaded = false,
    held = false;
  function show() {
    controls(
      ctx,
      count === 3
        ? "가로등이 찻잔 쪽으로 고개를 돌렸어요."
        : loaded
          ? "숟가락에 달이 담겼어요. 찻잔으로 옮겨 주세요."
          : "숟가락으로 보름달을 떠서 찻잔에 넣어 보세요.",
      [
        [
          count === 3 ? "다시 하기" : loaded ? "찻잔에 넣기" : "달 한 입 뜨기",
          () => {
            if (count === 3) {
              count = 0;
              loaded = false;
            } else if (loaded) {
              count++;
              loaded = false;
            } else loaded = true;
            show();
          },
        ],
      ],
    );
  }
  show();
  return {
    down(p) {
      if (
        count < 3 &&
        (at(p, spoon.position.x, spoon.position.y, 0.85) ||
          at(p, -0.6, 1.02, 0.94) ||
          (loaded && p.y < -0.33))
      )
        held = true;
    },
    move(p) {
      if (!held) return;
      spoon.position.set(clamp(p.x, -1.94, 2.43), clamp(p.y, -1.43, 2.23), 1.13);
      if (!loaded && at(p, -0.6, 1.02, 0.88)) {
        loaded = true;
        show();
      }
    },
    up(p) {
      if (!held) return;
      if (!loaded && at(p, -0.6, 1.02, 0.88)) {
        loaded = true;
        show();
      } else if (loaded && at(p, 1.04, -1.08, 1.03)) {
        count++;
        loaded = false;
        show();
      }
      held = false;
    },
    tick(dt, t) {
      moon.visible = count < 3;
      cuts.forEach((m, i) => {
        m.visible = count < 3 && i === count - 1;
      });
      scoop.visible = loaded;
      small.visible = count > 0;
      small.scale.setScalar(0.72 + count * 0.2);
      small.position.y = -0.43 + 0.11 * Math.sin(t * 2.8);
      cup.rotation.y = Math.sin(t * 1.2) * 0.09;
      skyStars.forEach((m, i) => {
        m.visible = true;
        m.scale.setScalar(0.59 + 0.27 * Math.sin(t * 2 + i));
      });
      lamps.forEach((m, i) => {
        m.rotation.z = damp(m.rotation.z, count === 3 ? (i ? 0.38 : -0.38) : 0, dt);
      });
      if (!held) {
        spoon.position.x = damp(spoon.position.x, loaded ? -0.55 : -1.73, dt, 8);
        spoon.position.y = damp(spoon.position.y, loaded ? 0.44 : -0.51, dt, 8);
      }
      sparkling(sparks, t, 1.05, -0.38, count === 3 ? 0.94 : 0);
    },
  };
}

function shell(ctx, x, y, z) {
  const s = ctx.group(x, y, z);
  for (let i = 0; i < 5; i++) {
    const lobe = ctx.sphere(
      (i - 2) * 0.065,
      0.052 - 0.015 * Math.abs(i - 2),
      0.03,
      0.101,
      0.17,
      0.075,
      i % 2 ? cream : rose,
    );
    lobe.rotation.z = (2 - i) * 0.26;
    s.add(lobe);
  }
  s.add(ctx.sphere(0, -0.067, 0.04, 0.176, 0.071, 0.074, rose));
  return s;
}

function waveZipper(ctx) {
  background(ctx, "#f6d9a5");
  const water = ctx.group(0, 0, -0.47);
  water.add(ctx.box(0, 0.66, 0, 3.8, 2.92, 0.23, blue, 0.22));
  for (let i = 0; i < 7; i++)
    water.add(ctx.sphere((i - 3) * 0.49, 1.97, 0.0, 0.42, 0.286, 0.13, i % 2 ? sky : white));
  const lanes = both.map((sign) => {
    const strip = ctx.group(sign * 0.11, 0.05, 0.12);
    strip.add(ctx.box(0, 0, 0, 0.17, 3.81, 0.13, coral, 0.053));
    for (let i = 0; i < 16; i++) {
      strip.add(ctx.box(-sign * 0.073, 1.72 - i * 0.222, 0.048, 0.17, 0.137, 0.094, cream, 0.032));
    }
    return strip;
  });
  const pull = ctx.group(0, 1.87, 0.86);
  pull.add(ctx.box(0, 0, 0, 0.56, 0.334, 0.196, gold, 0.104));
  pull.add(ctx.box(0, -0.31, 0, 0.361, 0.44, 0.17, gold, 0.09));
  pull.add(ctx.box(0, -0.315, 0.102, 0.155, 0.159, 0.055, "#ae7637", 0.037));
  const shells = [shell(ctx, -0.69, -0.55, 0.24), shell(ctx, 0.72, -1.15, 0.35)];
  const oceanFriend = ctx.toy(18, 0, 0, 1.17, 0.57);
  const sparks = sparkles(ctx, 7, sky);
  let openness = 0,
    held = false,
    opening = 0,
    stage = 0,
    resisted = false,
    octopusOut = false;
  function status() {
    controls(
      ctx,
      [
        "지퍼 손잡이를 아래로 내려 보세요.",
        "조개가 밀려왔어요. 아래로 더 내려 볼까요?",
        "문어가 나왔어요. 지퍼를 위로 밀어 보세요.",
        "문어가 손잡이를 잡았어요. 한 번 더 힘을 모아 보세요.",
      ][stage],
      [
        [
          ["살짝 열기", "활짝 열기", "지퍼 닫기", "다시 하기"][stage],
          () => {
            if (stage === 0) openness = 0.36;
            else if (stage === 1) openness = 1;
            else if (stage === 2) {
              resisted = true;
              openness = 0.67;
            } else {
              resisted = false;
              octopusOut = false;
              openness = 0;
            }
            update();
          },
        ],
      ],
    );
  }
  function update() {
    if (openness > 0.75) octopusOut = true;
    const next = resisted ? 3 : openness > 0.75 ? 2 : openness > 0.22 ? 1 : 0;
    if (next !== stage) {
      stage = next;
      status();
    }
  }
  status();
  return {
    down(p) {
      held = at(p, pull.position.x, pull.position.y - 0.15, 0.9);
    },
    move(p) {
      if (!held) return;
      const next = clamp((1.87 - p.y) / 3.46);
      if (octopusOut && next < 0.73 && !resisted) resisted = true;
      openness = resisted ? Math.max(0.62, next) : next;
      update();
    },
    up(p) {
      if (held && resisted && p.y > 1.3) {
        resisted = false;
        octopusOut = false;
        openness = 0;
        update();
      }
      held = false;
    },
    tick(dt, t) {
      opening = damp(opening, openness, dt, 14);
      lanes.forEach((g, i) => {
        const sign = i ? 1 : -1;
        g.rotation.z = -sign * opening * 0.57;
        g.position.x = sign * (0.105 + opening * 0.93);
        g.position.y = 0.12 - opening * 0.155;
      });
      pull.position.y = 1.87 - opening * 3.46;
      pull.position.x = resisted ? 0.12 * Math.sin(t * 16) : 0;
      water.scale.x = Math.max(0.02, opening);
      water.scale.y = Math.max(0.02, opening * 0.91);
      water.position.y = 0.91 - opening * 0.76;
      shells.forEach((m, i) => {
        m.visible = opening > 0.18 + i * 0.14;
        m.rotation.z = Math.sin(t * 3 + i) * 0.15;
        m.position.y = -0.41 - i * 0.53 + 0.1 * Math.sin(t * 3 + i);
      });
      oceanFriend.visible = opening > 0.57;
      oceanFriend.position.y = 0.69 - (1 - opening) * 2.2 + Math.sin(t * 5) * 0.1;
      oceanFriend.position.x = Math.sin(t * 2.6) * 0.15 + (resisted ? 0.27 : 0);
      oceanFriend.rotation.z = 0.1 * Math.sin(t * 2.6);
      sparkling(sparks, t, 0.13, -0.58, opening > 0.85 ? 0.83 : 0);
    },
  };
}

function coloredLaundry(ctx) {
  background(ctx, "#cce7e8");
  const colors = [coral, gold, blue];
  const arches = colors.map((color, i) => {
    const r = 1.58 - i * 0.25;
    const m = new T.Mesh(
      new T.TorusGeometry(r, 0.132, 9, 40, Math.PI),
      new T.MeshStandardMaterial({ color, roughness: 0.32 }),
    );
    m.position.set(0, 0.67, -0.04);
    ctx.root.add(m);
    return m;
  });
  ctx.rod([-2.69, 0.23, -0.1], [2.69, 0.23, -0.1], 0.038, stone);
  const tee = ctx.group(0, -0.86, 0.31);
  const panel = ctx.box(0, 0, 0, 1.78, 1.64, 0.205, white, 0.19);
  tee.add(panel);
  for (const sign of both) {
    const sleeve = ctx.box(sign * 1.006, 0.382, 0, 0.65, 0.65, 0.206, white, 0.105);
    sleeve.rotation.z = sign * 0.39;
    tee.add(sleeve);
    tee.add(ctx.box(sign * 0.52, 0.838, 0.08, 0.15, 0.34, 0.232, gold, 0.057));
  }
  tee.add(ctx.sphere(0, 0.828, 0.124, 0.38, 0.167, 0.062, "#cce7e8"));
  const stains = many(12, (i) => {
    const m = ctx.sphere(
      ((i % 4) - 1.5) * 0.346,
      0.4 - Math.floor(i / 4) * 0.33,
      0.136,
      0.244,
      0.248,
      0.046,
      colors[i % 3],
    );
    tee.add(m);
    return m;
  });
  const drops = many(12, (i) => ctx.sphere(0, 0, 0.62, 0.063, 0.127, 0.05, colors[i % 3]));
  const mini = arches.map((m, i) => {
    const copy = m.clone();
    ctx.root.add(copy);
    copy.scale.setScalar(0.34);
    copy.position.set(1.46 + i * 0.02, -1.84 + i * 0.018, 0.55);
    return copy;
  });
  const toy = ctx.toy(19, -2.04, -1.74, 0.51, 0.13);
  let held = false,
    stainsCount = 0,
    dried = false,
    last = null,
    frame = 0,
    timer = 0,
    shirt = 0;
  const frames = drops.map(() => ({ t: 0, x: 0, y: 0, c: 0 }));
  function show(text) {
    controls(ctx, text, [
      [
        "새 셔츠 걸기",
        () => {
          stainsCount = 0;
          dried = false;
          shirt = (shirt + 1) % 3;
          show("새 셔츠에 다른 색을 겹쳐 보세요.");
        },
      ],
      [
        dried ? "다시 물들이기" : "셔츠 말리기",
        () => {
          if (dried) {
            dried = false;
            stainsCount = 0;
            show("무지개를 훑어서 셔츠에 색을 묻혀 보세요.");
          } else if (stainsCount) {
            dried = true;
            show("옷자락에서 작은 무지개가 피었어요.");
          } else show("무지개를 훑어 색을 먼저 묻혀 주세요.");
        },
      ],
    ]);
  }
  function drip(p) {
    const r = Math.hypot(p.x, p.y - 0.67);
    if (p.y < 0.42 || r < 0.89 || r > 1.92 || dried || (last && at(p, last.x, last.y, 0.16)))
      return;
    const c = clamp(Math.round((1.58 - r) / 0.25), 0, 2);
    const entry = frames[frame % frames.length];
    Object.assign(entry, { t: 1.01, x: p.x, y: p.y, c });
    setMaterial(drops[frame % frames.length], colors[c]);
    frame++;
    setMaterial(stains[stainsCount % stains.length], colors[c]);
    stainsCount++;
    last = p;
    timer = 0.7;
    if (stainsCount === 1) show("색물이 떨어져요. 다른 색도 겹쳐 보세요.");
  }
  show("무지개를 훑어서 셔츠에 색을 묻혀 보세요.");
  return {
    down(p) {
      held = true;
      last = null;
      drip(p);
    },
    move(p) {
      if (held) drip(p);
    },
    up() {
      held = false;
      last = null;
    },
    tick(dt, t) {
      timer = Math.max(0, timer - dt);
      tee.rotation.z = Math.sin(t * 2) * (0.019 + timer * 0.03);
      tee.rotation.y = Math.sin(t * 1.3) * 0.09;
      panel.scale.x = damp(panel.scale.x, 1 + shirt * 0.08, dt);
      stains.forEach((m, i) => {
        m.visible = i < stainsCount;
        m.scale.z = 0.71 + 0.28 * Math.sin(i + t * 3);
      });
      mini.forEach((m, i) => {
        m.visible = dried;
        m.position.y = -1.82 + Math.sin(t * 2.4) * 0.088 + i * 0.012;
      });
      drops.forEach((m, i) => {
        const f = frames[i];
        f.t = Math.max(0, f.t - dt * 1.47);
        m.visible = f.t > 0;
        m.position.x = mix(f.x, clamp(f.x, -0.74, 0.74), 1 - f.t);
        m.position.y = mix(-0.46, f.y, f.t * f.t);
      });
      toy.rotation.y = Math.sin(t * 1.5) * 0.19;
    },
  };
}

function snowfallDesk(ctx) {
  background(ctx, "#cde4f4");
  ctx.box(0, -1.78, -0.83, 5.46, 1.6, 0.42, "#e3b68e", 0.23);
  const train = ctx.toy(20, 0.01, -1.66, 1.15, 0.47);
  const lead = ctx.rod([0, 0, 0], [0.58, 0.3, 0], 0.076, gold);
  const snow = many(23, (i) =>
    ctx.sphere(0, 0, -0.45, 0.036 + (i % 3) * 0.016, 0.047, 0.024, white),
  );
  const line = many(24, () => ctx.box(0, 0, 0.28, 1, 0.078, 0.079, ink, 0.038));
  const piles = many(24, () => ctx.sphere(0, 0, 0.31, 0.14, 0.104, 0.11, white));
  const fall = many(11, () => ctx.sphere(0, 0, 0.78, 0.15, 0.106, 0.1, white));
  const stars = sparkles(ctx, 7, sky);
  const points = [];
  const falling = fall.map(() => ({ t: 0, x: 0, y: 0 }));
  let drawing = false,
    erasing = false,
    paint = false,
    flakeCount = 0,
    loaded = false,
    last = null;
  let lastSegment = 0;
  function show(
    text = erasing
      ? "지붕 한쪽을 문질러 지우면 눈이 기차에 실려요."
      : "손가락으로 지붕을 그려 보세요.",
  ) {
    controls(ctx, text, [
      [
        erasing ? "연필 들기" : "지우개 들기",
        () => {
          if (!points.length) sample();
          erasing = !erasing;
          show();
        },
      ],
      [
        loaded || points.length ? "새로 그리기" : "지붕 그리기",
        () => {
          if (loaded || points.length) reset();
          else sample();
        },
      ],
    ]);
  }
  function reset() {
    points.length = 0;
    erasing = false;
    loaded = false;
    flakeCount = 0;
    last = null;
    for (const f of falling) f.t = 0;
    show();
  }
  function sample() {
    points.length = 0;
    for (let i = 0; i < 19; i++) {
      const x = (i - 9) * 0.222;
      points.push({ x, y: 1.57 - Math.abs(x) * 0.49, covered: true });
    }
    show("지붕에 눈이 쌓여요. 지우개로 한쪽을 지워 보세요.");
  }
  function point(p) {
    if (p.y < -0.84 || p.y > 2.4 || Math.abs(p.x) > 2.48) return;
    if (last && at(p, last.x, last.y, 0.14)) return;
    if (erasing) {
      let erased = false;
      points.forEach((q, i) => {
        if (!q.covered || !at(p, q.x, q.y, 0.315)) return;
        q.covered = false;
        Object.assign(falling[flakeCount++ % falling.length], { t: 1, x: q.x, y: q.y });
        lastSegment = i;
        erased = true;
      });
      if (erased && !loaded) {
        loaded = true;
        show("눈이 떨어졌어요. 기차가 받아 갈 거예요.");
      }
    } else if (points.length < line.length) {
      points.push({ x: p.x, y: p.y, covered: true });
    }
    lead.position.set(p.x, p.y, 0.8);
    last = p;
  }
  show();
  return {
    down(p) {
      drawing = p.y > -0.86;
      paint = false;
      last = null;
      if (drawing) point(p);
    },
    move(p) {
      if (drawing) {
        paint = true;
        point(p);
      }
    },
    up() {
      if (drawing && paint && !erasing && points.length > 2)
        show("지붕에 눈이 쌓여요. 아래에서 지우개를 들어 보세요.");
      drawing = false;
    },
    tick(dt, t) {
      snow.forEach((m, i) => {
        m.position.set(
          ((i % 8) - 3.5) * 0.65 + 0.117 * Math.sin(t + i),
          2.56 - ((t * 0.31 + i * 0.11) % 1) * 3.72,
          -0.43,
        );
      });
      line.forEach((m, i) => {
        const a = points[i],
          b = points[i + 1];
        m.visible = Boolean(a?.covered && b?.covered);
        if (!m.visible) return;
        m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.27);
        m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
        m.scale.x = Math.hypot(b.x - a.x, b.y - a.y) + 0.04;
      });
      piles.forEach((m, i) => {
        const p = points[i],
          near = points[i + 1] || points[i - 1];
        m.visible = Boolean(p?.covered && near);
        if (!m.visible) return;
        const slope = Math.abs((p.y - near.y) / Math.max(0.1, Math.abs(p.x - near.x)));
        const slide = clamp((slope - 0.8) * 0.13, 0, 0.23) * (0.6 + 0.4 * Math.sin(t * 4 + i));
        m.scale.y = 0.49 + 0.38 * (1 - clamp(slope / 2.1)) + Math.sin(t * 2.3 + i) * 0.08;
        m.position.set(
          p.x + (p.y > near.y ? Math.sign(near.x - p.x) * slide : 0),
          p.y + 0.104 - slide,
          0.32,
        );
      });
      const targetX = points[lastSegment]?.x || 0;
      train.position.x = damp(
        train.position.x,
        loaded ? clamp(targetX, -1.62, 1.62) + Math.sin(t * 2.3) * 0.17 : Math.sin(t * 0.85) * 1.18,
        dt,
        3.3,
      );
      fall.forEach((m, i) => {
        const f = falling[i];
        f.t = Math.max(0, f.t - dt * 0.92);
        m.visible = f.t > 0;
        m.position.x = mix(train.position.x, f.x, f.t);
        m.position.y = mix(-1.21, f.y, 1 - (1 - f.t) ** 2);
      });
      lead.visible = drawing && !erasing;
      sparkling(stars, t, train.position.x, -1.21, loaded ? 0.68 : 0);
    },
  };
}

function windShop(ctx) {
  background(ctx, "#d8eed2");
  ctx.box(0, -1.94, -0.8, 5.43, 1.39, 0.22, "#b7d6a2", 0.18);
  const bottle = ctx.toy(21, 0.04, -0.64, 0.99, 0.46);
  const fan = ctx.group(-1.79, -0.79, 1.04);
  fan.add(ctx.rod([0, -0.5, 0], [0, 0.12, 0], 0.091, stone));
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.215;
    const slat = ctx.sphere(
      Math.sin(a) * 0.63,
      Math.cos(a) * 0.6 - 0.08,
      0.068,
      0.142,
      0.39,
      0.08,
      i % 2 ? cream : coral,
    );
    slat.rotation.z = -a;
    fan.add(slat);
  }
  ctx.rod([1.76, -1.79, -0.1], [1.76, 1.77, -0.11], 0.063, stone);
  const vane = ctx.group(1.76, 1.65, 0.01);
  vane.add(ctx.rod([-0.48, 0, 0], [0.44, 0, 0], 0.052, ink));
  vane.add(ctx.star(0.42, 0, 0, 0.169, gold));
  vane.add(ctx.box(-0.36, 0, 0, 0.32, 0.16, 0.084, coral, 0.04));
  const clothes = many(3, (i) =>
    ctx.box(-1.81 + i * 0.76, 0.84, -0.23, 0.47, 0.47, 0.11, [white, rose, sky][i], 0.073),
  );
  ctx.rod([-2.44, 1.17, -0.36], [0.2, 1.17, -0.36], 0.033, stone);
  const plant = ctx.group(1.72, -1.64, 0.37);
  plant.add(ctx.rod([0, 0, 0], [0.04, 0.98, 0], 0.052, leaf));
  const wind = sparkles(ctx, 13, white);
  const seeds = many(14, (i) => {
    const a = i * 2.39996;
    const radius = 0.09 + 0.035 * (i % 5);
    return {
      m: ctx.sphere(
        1.76 + Math.cos(a) * radius,
        -0.68 + Math.sin(a) * radius,
        0.61,
        0.06,
        0.06,
        0.055,
        white,
      ),
      x: 1.76 + Math.cos(a) * radius,
      y: -0.68 + Math.sin(a) * radius,
    };
  });
  let gust = 0,
    stored = 0,
    released = 0,
    age = 0,
    held = false,
    prevX = 0;
  function show(text) {
    const next = stored > 0 ? "병 열기" : gust > 0.08 ? "바람 담기" : "부채 부치기";
    controls(ctx, text, [
      [
        next,
        () => {
          if (stored) blow();
          else if (gust > 0.08) fill();
          else fanWind(0.75);
        },
      ],
      ["다시 하기", reset],
    ]);
  }
  function reset() {
    gust = 0;
    stored = 0;
    released = 0;
    age = 0;
    held = false;
    show("왼쪽 부채를 잡고 좌우로 부쳐 보세요.");
  }
  function fanWind(delta) {
    const empty = gust < 0.08;
    gust = clamp(gust + delta);
    if (empty) show("바람이 불어요. 병을 눌러 바람을 담아 보세요.");
  }
  function fill() {
    if (gust < 0.08) return;
    stored = gust;
    gust = 0;
    show("병에 바람을 담았어요. 병을 다시 눌러 민들레에 열어 주세요.");
  }
  function blow() {
    released = Math.max(2, Math.round(stored * seeds.length));
    age = 0;
    stored = 0;
    show("병에 담은 만큼 민들레 씨앗이 날아갔어요.");
  }
  reset();
  return {
    down(p) {
      held = at(p, fan.position.x, fan.position.y, 0.94);
      prevX = p.x;
      if (!held && (at(p, 0.04, -0.64, 0.86) || (stored && at(p, 1.76, -0.68, 0.66)))) {
        if (stored) blow();
        else fill();
      }
    },
    move(p) {
      if (!held) return;
      fanWind(Math.abs(p.x - prevX) * 0.62);
      fan.rotation.z = clamp(-p.x - 0.96, -0.69, 0.69);
      prevX = p.x;
    },
    up() {
      held = false;
    },
    tick(dt, t) {
      if (!held) fan.rotation.z = damp(fan.rotation.z, Math.sin(t * 9) * gust * 0.32, dt);
      vane.rotation.y += dt * (0.28 + gust * 8);
      clothes.forEach((m, i) => {
        m.rotation.z = Math.sin(t * (2 + gust * 9) + i * 0.56) * (0.1 + 0.42 * gust);
      });
      bottle.rotation.z = Math.sin(t * 4) * stored * 0.13;
      wind.forEach((m, i) => {
        m.visible = (gust > 0.08 || stored > 0.03) && i < Math.ceil((gust || stored) * wind.length);
        m.position.set(
          stored
            ? 0.04 + Math.sin(t * 7 + i) * 0.31
            : -2.05 + ((t * (1.7 + gust) + i * 0.092) % 1) * 4.35,
          stored ? -0.62 + Math.cos(t * 7 + i) * 0.45 : Math.sin(t * 3 + i) * 0.42,
          0.92,
        );
        m.scale.setScalar(stored ? 0.34 : 0.74);
      });
      if (released) age += dt;
      seeds.forEach(({ m, x, y }, i) => {
        const d = i < released ? age : 0;
        m.visible = d < 2.1;
        m.position.set(
          x + d * (0.37 + i * 0.061),
          y + d * (0.46 + i * 0.052) + Math.sin(d * 4 + i) * d * 0.12,
          0.61,
        );
      });
    },
  };
}

function envelope(ctx, x, y, z) {
  const g = ctx.group(x, y, z);
  g.add(ctx.box(0, 0, 0, 0.59, 0.416, 0.109, cream, 0.051));
  for (const sign of both) {
    g.add(ctx.rod([sign * 0.256, 0.156, 0.061], [0, -0.028, 0.061], 0.023, stone));
  }
  g.add(ctx.sphere(0, -0.037, 0.08, 0.068, 0.065, 0.026, red));
  return g;
}

function mailLift(ctx) {
  background(ctx, "#e1d8ec");
  ctx.box(-0.39, 0, -0.66, 3.55, 4.75, 0.25, "#a79abd", 0.21);
  ctx.box(-0.39, 0, -0.43, 2.8, 4.55, 0.15, navy, 0.13);
  const ledges = [-1.42, -0.65, 1.62].map((y) =>
    ctx.box(-0.38, y, -0.31, 2.65, 0.094, 0.12, lavender, 0.03),
  );
  const dotsLight = [-1.63, -0.59, 0.51, 1.62].map((y) =>
    ctx.sphere(1.93, y, -0.03, 0.082, 0.082, 0.061, cream),
  );
  ctx.box(1.93, 0, -0.14, 0.25, 4.27, 0.22, ink, 0.1);
  const grip = ctx.box(1.93, -1.56, 0.34, 0.55, 0.3, 0.21, gold, 0.09);
  const car = ctx.toy(22, -0.41, -1.57, 1.02, 0.21);
  const letter = envelope(ctx, -0.38, 0.52, 1.32);
  const head = ctx.group(0, 0, 0.075);
  head.add(ctx.sphere(0, 0.203, 0, 0.144, 0.151, 0.09, "#b7c2d0"));
  head.add(ctx.sphere(0, 0.178, 0.09, 0.078, 0.041, 0.034, gold));
  for (const x of both) head.add(ctx.sphere(x * 0.059, 0.237, 0.079, 0.02, 0.024, 0.016, ink));
  head.add(ctx.sphere(-0.016, 0.314, 0.013, 0.155, 0.055, 0.094, blue));
  letter.add(head);
  const stars = sparkles(ctx, 5);
  let level = -1.56,
    held = false,
    mail = 0;
  function show() {
    controls(
      ctx,
      [
        "손잡이를 2층과 3층 사이에 세워 보세요.",
        "반 층 우체국이에요. 봉투를 눌러 받아 보세요.",
        "편지를 든 채 다른 층으로 내려가 보세요.",
        "집배원이 봉투에서 고개를 내밀었어요.",
      ][mail],
      [
        [
          ["반 층에 세우기", "편지 받기", "아래층에 가기", "다시 하기"][mail],
          () => {
            if (mail === 0) {
              level = 0.52;
              mail = 1;
            } else if (mail === 1) mail = 2;
            else if (mail === 2) {
              level = -1.56;
              mail = 3;
            } else {
              level = -1.56;
              mail = 0;
            }
            show();
          },
        ],
      ],
    );
  }
  show();
  return {
    down(p) {
      held = at(p, grip.position.x, grip.position.y, 0.78) || Math.abs(p.x - 1.93) < 0.64;
      if (mail === 1 && at(p, letter.position.x, letter.position.y, 0.66)) {
        mail = 2;
        show();
      }
    },
    move(p) {
      if (held) level = clamp(p.y, -1.63, 1.67);
    },
    up() {
      if (held && mail === 0 && Math.abs(level - 0.52) < 0.43) {
        level = 0.52;
        mail = 1;
        show();
      }
      if (held && mail === 2 && Math.abs(level - 0.52) > 0.68) {
        mail = 3;
        show();
      }
      held = false;
    },
    tick(dt, t) {
      grip.position.y = damp(grip.position.y, level, dt);
      car.position.y = damp(car.position.y, level, dt);
      for (let i = 0; i < dotsLight.length; i++) {
        dotsLight[i].scale.setScalar(
          Math.abs(grip.position.y - dotsLight[i].position.y) < 0.36 ? 1.45 : 0.8,
        );
      }
      ledges[1].position.x = -0.39 + 0.05 * Math.sin(t * 2);
      letter.position.set(
        -0.36 + (mail === 1 ? 0.38 : 0.24),
        mail === 1 ? 0.43 + 0.15 * Math.sin(t * 3.5) : car.position.y - 0.33,
        1.44,
      );
      letter.visible = mail !== 0;
      head.scale.setScalar(mail === 3 ? 0.89 + 0.11 * Math.sin(t * 3) : 0.001);
      sparkling(stars, t, letter.position.x, letter.position.y, mail === 3 ? 0.88 : 0);
    },
  };
}

function zebraCrossing(ctx) {
  background(ctx, "#dfe5c5");
  ctx.box(-1.42, -0.17, -0.53, 2.61, 4.89, 0.19, "#9c9ac3", 0.16);
  ctx.box(1.34, -0.17, -0.54, 2.59, 4.84, 0.18, blue, 0.16);
  ctx.box(1.32, -1.91, -0.27, 2.55, 0.96, 0.14, "#addaac", 0.16);
  ctx.box(1.32, 1.77, -0.27, 2.55, 1.13, 0.14, "#addaac", 0.16);
  const ripples = many(12, (i) =>
    ctx.box(
      0.4 + (i % 3) * 0.79,
      -1.52 + Math.floor(i / 3) * 0.94,
      -0.33,
      0.42,
      0.047,
      0.04,
      sky,
      0.02,
    ),
  );
  const phase = many(5, () => 0);
  const stripes = many(5, (i) =>
    ctx.box(-1.44, -1.7 + i * 0.52, 0.08, 1.97, 0.266, 0.073, white, 0.046),
  );
  const herd = both.map((k, i) => ctx.toy(23, -1.45 + i * 2.78, 1.5, 0.68, 0.65));
  const stars = sparkles(ctx, 5);
  let held = -1,
    patched = -1,
    jumped = false,
    journey = 0,
    input = { x: 0, y: 0 };
  function show(text) {
    const across = phase.filter((p) => p === 2).length;
    controls(ctx, text, [
      [
        across >= 3 ? "징검다리 건너기" : patched < 0 ? "얼룩말에 붙이기" : "징검다리 놓기",
        () => {
          if (across >= 3) {
            jumped = true;
            journey = 0;
            show("얼룩말들이 흰 줄을 밟고 폴짝 건너요.");
          } else if (patched < 0) {
            put(0, 1);
          } else {
            const i = phase.findIndex((p) => p === 0);
            if (i >= 0) put(i, 2);
          }
        },
      ],
      ["다시 하기", reset],
    ]);
  }
  function reset() {
    held = -1;
    patched = -1;
    jumped = false;
    journey = 0;
    phase.fill(0);
    show("흰 줄을 뽑아 얼룩말 등에 붙이거나 강 위에 놓아 보세요.");
  }
  function put(i, state) {
    if (state === 1 && patched >= 0) phase[patched] = 0;
    phase[i] = state;
    if (state === 1) patched = i;
    const across = phase.filter((p) => p === 2).length;
    if (across === 3 && !jumped) {
      jumped = true;
      journey = 0;
    }
    show(
      state === 1
        ? "얼룩말이 흰 줄을 등에 붙였어요."
        : across >= 3
          ? "얼룩말들이 흰 줄을 밟고 폴짝 건너요."
          : "강에 흰 줄을 더 놓아 징검다리를 만들어 주세요.",
    );
  }
  reset();
  return {
    down(p) {
      held = stripes.findIndex(
        (m, i) =>
          phase[i] === 0 &&
          Math.abs(m.position.y - p.y) < 0.25 &&
          Math.abs(m.position.x - p.x) < 1.08,
      );
      input = p;
    },
    move(p) {
      if (held >= 0) input = p;
    },
    up(p) {
      if (held < 0) return;
      if (p.x > 0.09 && p.y < 1.42 && p.y > -1.64) put(held, 2);
      else if (p.y > 0.69 && p.x < 0.2) put(held, 1);
      held = -1;
    },
    tick(dt, t) {
      if (jumped) journey = Math.min(journey + dt * 0.38, 1);
      ripples.forEach((m, i) => {
        m.scale.x = 0.99 + 0.22 * Math.sin(t * 3 + i);
      });
      const steps = phase.reduce((all, v, i) => {
        if (v === 2) all.push(i);
        return all;
      }, []);
      stripes.forEach((m, i) => {
        const parked = phase[i] === 2,
          patch = phase[i] === 1;
        m.position.set(
          i === held ? input.x : parked ? 1.33 : patch ? herd[0].position.x - 0.02 : -1.44,
          i === held
            ? input.y
            : parked
              ? 0.82 - steps.indexOf(i) * 0.56
              : patch
                ? herd[0].position.y - 0.088
                : -1.7 + i * 0.52,
          i === held ? 1.58 : patch ? 1.35 : 0.14,
        );
        m.scale.x = parked ? 0.6 : patch ? 0.43 : 1;
        m.rotation.z = patch ? 0.32 : parked ? 0.11 * Math.sin(i) : 0;
      });
      herd.forEach((m, i) => {
        const p = clamp(journey - i * 0.14);
        m.position.x = jumped
          ? mix(1.34, 1.35 + 0.23 * i, p)
          : -1.48 + i * 2.79 + Math.sin(t * 1.4 + i) * 0.16;
        m.position.y = jumped
          ? mix(1.46, -1.73, p) + Math.abs(Math.sin(p * Math.PI * 5)) * 0.25
          : 1.42 + 0.12 * Math.abs(Math.sin(t * 3 + i));
        m.rotation.y = Math.sin(t * 3) * 0.15;
      });
      sparkling(stars, t, herd[0].position.x, herd[0].position.y, jumped ? 0.7 : 0);
    },
  };
}

function foldingTown(ctx) {
  background(ctx, "#f0e2c7");
  const atlas = ctx.toy(24, 0, 1.68, 0.56, 0.41);
  const panels = both.map((sign) => {
    const p = ctx.group(sign * 0.69, -0.18, 0.15);
    p.add(ctx.box(sign * 0.953, 0, 0, 1.97, 2.54, 0.15, sign < 0 ? "#a6d7a4" : "#b8dd9f", 0.087));
    for (const y of both)
      p.add(ctx.box(sign * 0.96, y * 0.48, 0.093, 1.86, 0.183, 0.055, cream, 0.035));
    return p;
  });
  ctx.box(0, -0.18, 0.11, 1.44, 2.56, 0.15, "#c0e2a1", 0.047);
  for (const y of both) ctx.box(0, -0.18 + y * 0.48, 0.22, 1.42, 0.183, 0.052, cream, 0.034);
  ctx.box(0.14, -0.13, 0.218, 0.18, 2.46, 0.044, cream, 0.035);
  function shop(panel, x, y, color) {
    const g = ctx.group(x, y, 0.14);
    panel.add(g);
    g.add(ctx.box(0, 0, 0, 0.91, 0.85, 0.34, white, 0.083));
    g.add(ctx.box(0, 0.367, 0.026, 1.01, 0.23, 0.44, color, 0.064));
    g.add(ctx.box(-0.208, -0.16, 0.197, 0.209, 0.459, 0.054, ink, 0.04));
    g.add(ctx.box(0.219, 0.016, 0.193, 0.329, 0.293, 0.057, sky, 0.047));
    return g;
  }
  const bakery = shop(panels[0], -0.94, 0.43, coral);
  const florist = shop(panels[0], -0.99, -0.62, rose);
  const home = shop(panels[1], 0.91, 0.43, blue);
  const other = shop(panels[1], 0.94, -0.62, lavender);
  for (let i = 0; i < 7; i++)
    bakery.add(
      ctx.box(-0.405 + i * 0.134, 0.248, 0.249, 0.142, 0.097, 0.18, i % 2 ? cream : coral, 0.039),
    );
  flower(ctx, florist, 0.24, 0.06, rose, 0.122);
  const bread = ctx.sphere(0, 0.12, 0.38, 0.238, 0.098, 0.116, gold);
  const bunch = ctx.group(0, 0.087, 0.32);
  flower(ctx, bunch, 0, 0, rose, 0.142);
  home.add(bread);
  other.add(bunch);
  const sparks = sparkles(ctx, 7);
  let folded = 0,
    progress = 0,
    held = null,
    transfer = 0,
    tab = 0;
  function show() {
    controls(
      ctx,
      folded > 0.5
        ? tab === 0
          ? "빵집에서 빵을 건넸어요. 지도를 다시 펴 보세요."
          : "꽃집이 꽃을 건넸어요. 지도를 다시 펴 보세요."
        : transfer >= 2
          ? "지도를 펴도 창가에 선물이 남아요."
          : transfer === 1
            ? "창가에 빵이 남았어요. 이번에는 꽃집을 접어 보세요."
            : "지도 바깥쪽을 가운데로 끌어 창문을 맞대세요.",
      [
        [folded > 0.5 ? "지도 펴기" : "지도 접기", () => change(folded > 0.5 ? 0 : 1)],
        [
          "다시 하기",
          () => {
            folded = 0;
            progress = 0;
            transfer = 0;
            tab = 0;
            show();
          },
        ],
      ],
    );
  }
  function change(value) {
    if (value === 1 && folded < 0.5) {
      tab = transfer === 0 ? 0 : 1;
      transfer = Math.min(2, transfer + 1);
    }
    folded = value;
    show();
  }
  show();
  return {
    down(p) {
      if (Math.abs(p.y) < 1.62 && (folded > 0.5 || Math.abs(p.x) > 0.61)) held = p;
    },
    move(p) {
      if (!held) return;
      const shift = Math.abs(p.x) - Math.abs(held.x);
      progress = folded > 0.5 ? 1 - clamp(shift / 0.93) : clamp(-shift / 0.93);
      if (folded > 0.5 && held.x * p.x < 0) progress = 0.56;
    },
    up(p) {
      if (!held) return;
      const far = Math.abs(p.x - held.x) > 0.49;
      if (far && progress < 0.59 && folded > 0.5) change(0);
      else if (far && progress > 0.44 && folded < 0.5) change(1);
      held = null;
    },
    tick(dt, t) {
      if (!held) progress = damp(progress, folded, dt);
      panels.forEach((p, i) => {
        p.rotation.y = (i === 0 ? 1 : -1) * progress * 1.8;
      });
      bread.visible = transfer >= 1;
      bunch.visible = transfer >= 2;
      bakery.rotation.z = Math.sin(t * 4) * (folded > 0.5 ? 0.04 : 0);
      florist.rotation.z = Math.sin(t * 4 + 1) * (folded > 0.5 ? 0.04 : 0);
      atlas.rotation.y = Math.sin(t * 1.7) * 0.15;
      sparkling(
        sparks,
        t,
        progress > 0.55 ? 0.35 : 1.75,
        tab === 0 ? 0.37 : -0.73,
        transfer > 0 ? 0.78 : 0,
      );
    },
  };
}

function closingTime(ctx) {
  background(ctx, "#aebbe1");
  ctx.box(0, -1.92, -0.7, 5.45, 1.35, 0.2, "#929abc", 0.22);
  const names = ["세탁소", "횟집", "빵집"];
  const signs = [lavender, blue, coral];
  const lit = many(3, (i) => {
    const x = (i - 1) * 1.83;
    ctx.box(x, 0.43, -0.4, 1.52, 2.94, 0.44, signs[i], 0.17);
    ctx.box(x, 0.32, -0.126, 1.08, 1.53, 0.17, "#dfe7f4", 0.12);
    ctx.box(x, -0.36, -0.016, 0.5, 0.82, 0.15, navy, 0.08);
    const plate = ctx.box(x, 1.08, 0.071, 1.39, 0.66, 0.24, gold, 0.1);
    return {
      plate,
      window: ctx.box(x, 0.43, 0.056, 0.84, 0.5, 0.14, cream, 0.072),
      off: false,
      departure: 0,
    };
  });
  const hanger = ctx.group(-1.83, 1.09, 0.4);
  hanger.add(ctx.rod([-0.34, -0.15, 0], [0.33, -0.15, 0], 0.042, white));
  for (const sign of both) hanger.add(ctx.rod([sign * 0.34, -0.15, 0], [0, 0.11, 0], 0.042, white));
  hanger.add(ctx.rod([0, 0.11, 0], [0.12, 0.27, 0], 0.042, white));
  const fish = ctx.toy(12, 0, 1.09, 0.36, 0.42);
  const toast = ctx.toy(25, 1.83, 1.08, 0.39, 0.4);
  const travelers = [hanger, fish, toast];
  const manhole = ctx.sphere(0.12, -1.46, 0.11, 0.38, 0.163, 0.07, navy);
  const bus = ctx.group(-1.52, -1.62, 0.53);
  bus.add(ctx.box(0, 0, 0, 1.44, 0.73, 0.4, "#ffa65c", 0.143));
  for (let i = 0; i < 3; i++)
    bus.add(ctx.box((i - 1) * 0.37, 0.077, 0.225, 0.28, 0.245, 0.074, sky, 0.04));
  for (const sign of both) bus.add(ctx.sphere(sign * 0.46, -0.28, 0.18, 0.132, 0.132, 0.078, ink));
  const stars = sparkles(ctx, 5, cream);
  let exited = false,
    departing = 0,
    late = false,
    busCountdown = 0;
  function show(text) {
    const available = lit
      .map((s, i) => (s.off ? null : [names[i] + " 불 끄기", () => close(i)]))
      .filter(Boolean);
    controls(ctx, text, available.length ? available : [["다시 하기", reset]]);
  }
  function close(i) {
    const item = lit[i];
    if (item.off) return;
    item.off = true;
    if (i === 0 && !departing && !exited) busCountdown = 5.5;
    if (i === 2 && (departing > 0 || exited)) late = true;
    const message = [
      "옷걸이가 막차에 탔어요.",
      "물고기가 하수구에 쏙 들어갔어요.",
      late ? "식빵이 막차를 놓쳤어요. 다음엔 먼저 불을 꺼 보세요." : "식빵이 버스를 향해 뛰어가요.",
    ];
    show(message[i]);
  }
  function reset() {
    lit.forEach((s) => {
      s.off = false;
      s.departure = 0;
    });
    exited = false;
    departing = 0;
    late = false;
    busCountdown = 0;
    show("가게 간판을 눌러 불을 꺼 보세요.");
  }
  reset();
  return {
    down(p) {
      const index = Math.round(p.x / 1.83) + 1;
      if (index >= 0 && index < 3 && p.y > 0.06 && p.y < 1.94) close(index);
    },
    move() {},
    up() {},
    tick(dt, t) {
      if (
        !exited &&
        (departing > 0 || busCountdown > 0 || (lit[0].off && lit[2].off && lit[2].departure > 1.42))
      ) {
        busCountdown = Math.max(0, busCountdown - dt);
        if (!busCountdown || (lit[2].off && lit[2].departure > 1.42)) departing += dt * 0.65;
        if (departing >= 1) exited = true;
      }
      bus.position.x = -1.52 - 2.28 * departing;
      bus.position.y = -1.61 + Math.abs(Math.sin(t * 10 * departing)) * 0.07;
      lit.forEach((s, i) => {
        if (s.off) s.departure += dt;
        setMaterial(s.plate, s.off ? navy : gold);
        setMaterial(s.window, s.off ? ink : cream);
        const p = clamp(s.departure * 1.16);
        const m = travelers[i];
        const end = i === 1 ? 0.12 : late && i === 2 ? 0.36 : -1.52;
        m.position.set(
          mix((i - 1) * 1.83, end, p),
          mix(1.09, i === 1 ? -1.43 : -1.34, p) + Math.abs(Math.sin(p * 29)) * 0.25,
          0.43 + p * 0.67,
        );
        m.visible = !s.off || p < 1 || (late && i === 2);
        m.rotation.z = s.off && p < 1 ? Math.sin(t * 17) * 0.21 : 0;
      });
      manhole.scale.y = 1 + Math.sin(t * 5) * clamp(lit[1].departure) * 0.16;
      sparkling(stars, t, bus.position.x, -1.39, departing > 0 && !exited ? 0.68 : 0);
    },
  };
}

function lostAndFound(ctx) {
  background(ctx, "#e4d6e7");
  ctx.box(0, -1.12, -0.89, 5.43, 2.52, 0.23, "#c0aec4", 0.19);
  ctx.box(0, -0.99, -0.67, 4.8, 1.67, 0.19, "#776985", 0.2);
  const sofa = ctx.toy(26, 0, 1.17, 1.96, 0.38);
  const lamp = ctx.group(-1.96, -1.77, 1.08);
  lamp.add(ctx.box(0, -0.255, 0, 0.3, 0.48, 0.25, ink, 0.093));
  lamp.add(ctx.box(0, 0.06, 0, 0.455, 0.25, 0.29, gold, 0.072));
  const beamMesh = new T.Mesh(
    new T.ConeGeometry(0.67, 1.52, 26, 1, true),
    new T.MeshBasicMaterial({
      color: "#ffeac0",
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  beamMesh.position.set(0, 0.925, -0.024);
  beamMesh.rotation.z = Math.PI;
  lamp.add(beamMesh);
  const spots = [
    [-0.83, -0.83],
    [0.0, -1.03],
    [0.89, -0.71],
  ];
  const valuables = spots.map(([x, y], i) =>
    ctx.sphere(x, y, 0.53, 0.157, 0.096, 0.07, i === 0 ? gold : lavender),
  );
  const furniture = spots.map(([x, y], i) => {
    const g = ctx.group(x, y, 0.6);
    g.add(
      ctx.box(0, 0.025, 0, i === 0 ? 0.68 : 0.36, 0.113, 0.23, i === 0 ? gold : lavender, 0.046),
    );
    if (i) g.add(ctx.box(0.09, 0.197, 0, 0.32, 0.37, 0.16, lavender, 0.057));
    for (const s of both)
      g.add(ctx.box(s * (i === 0 ? 0.24 : 0.112), -0.091, 0, 0.075, 0.22, 0.085, stone, 0.029));
    return g;
  });
  const ball = ctx.sphere(1.98, -1.91, 1.03, 0.205, 0.205, 0.18, blue);
  const pins = many(6, (i) =>
    ctx.sphere(
      -0.34 + (i % 3) * 0.34,
      -0.69 - Math.floor(i / 3) * 0.21,
      0.76,
      0.075,
      0.225,
      0.074,
      i % 2 ? cream : rose,
    ),
  );
  const stars = sparkles(ctx, 6, cream);
  let light = true,
    held = null,
    first = false,
    away = false,
    furnished = false,
    launched = false,
    pinsAge = 0;
  function investigate() {
    if (!light) return;
    if (Math.abs(lamp.position.x) < 1.24) {
      if (!first) {
        first = true;
        show("동전과 단추가 보여요. 빛을 한 번 치웠다가 다시 비춰 보세요.");
      } else if (away && !furnished) {
        furnished = true;
        show("동전은 식탁, 단추는 의자가 됐어요. 구슬을 소파 안으로 굴려 보세요.");
      }
    } else if (first) away = true;
  }
  function show(text) {
    controls(ctx, text, [
      [
        light ? "손전등 끄기" : "손전등 켜기",
        () => {
          light = !light;
          if (!light && first) away = true;
          else if (light) {
            lamp.position.x = 0;
            show(furnished ? "소파 밑 작은 가구를 비춰 보세요." : "소파 밑을 비춰 보세요.");
            investigate();
          }
          if (!light) show("소파 밑에서 작은 소리가 나요. 다시 불을 켜 보세요.");
        },
      ],
      [
        launched ? "다시 하기" : "구슬 굴리기",
        () => {
          if (launched) reset();
          else {
            if (!furnished) {
              first = true;
              away = true;
              light = true;
              lamp.position.x = 0;
              investigate();
            }
            launch();
          }
        },
      ],
    ]);
  }
  function launch() {
    launched = true;
    pinsAge = 0;
    show("구슬이 핀을 쓰러뜨렸어요. 소파 밑에 볼링장이 있었네요.");
  }
  function reset() {
    light = true;
    first = false;
    away = false;
    furnished = false;
    launched = false;
    pinsAge = 0;
    ball.position.set(1.98, -1.91, 1.03);
    lamp.position.set(-1.96, -1.77, 1.08);
    show("손전등을 소파 아래로 옮겨 보세요.");
  }
  reset();
  return {
    down(p) {
      if (furnished && !launched && at(p, ball.position.x, ball.position.y, 0.55)) held = "ball";
      else if (p.y < 0.05 && (at(p, lamp.position.x, lamp.position.y, 1.0) || p.y < -1.15))
        held = "flashlight";
    },
    move(p) {
      if (held === "ball") {
        ball.position.x = clamp(p.x, -2.43, 2.43);
        ball.position.y = clamp(p.y, -2.21, -0.43);
      }
      if (held === "flashlight") {
        lamp.position.x = clamp(p.x, -2.25, 2.25);
        investigate();
      }
    },
    up(p) {
      if (held === "ball" && p.y > -1.65 && Math.abs(p.x) < 1.4) launch();
      else if (held === "ball") ball.position.set(1.98, -1.91, 1.03);
      held = null;
    },
    tick(dt, t) {
      beamMesh.visible = light;
      sofa.rotation.y = 0.034 * Math.sin(t * 1.7);
      if (launched) {
        pinsAge = Math.min(1.4, pinsAge + dt);
        ball.position.x = damp(ball.position.x, 0.03, dt, 4);
        ball.position.y = damp(ball.position.y, -1.08, dt, 4.5);
      }
      pins.forEach((m, i) => {
        m.visible = launched;
        m.rotation.z = clamp(pinsAge - i * 0.055) * (-1) ** i * 1.32;
        m.position.y =
          -0.69 - Math.floor(i / 3) * 0.21 + clamp(pinsAge) * 0.18 * Math.sin(pinsAge * 3 + i);
      });
      spots.forEach(([x], i) => {
        const visible = light && Math.abs(lamp.position.x - x) < 1.22;
        valuables[i].visible = visible && !furnished && !launched;
        furniture[i].visible = visible && furnished && !launched;
      });
      sparkling(stars, t, 0.02, -1.04, launched ? 0.61 : 0);
    },
  };
}

function stampShop(ctx) {
  background(ctx, "#c5cae6");
  ctx.box(0, 0.38, -0.74, 4.97, 3.58, 0.27, "#fff0d8", 0.2);
  const marks = many(9, (i) => {
    const g = ctx.group(0, 0, 0.47);
    const moon = ctx.sphere(0, 0, 0.04, 0.21, 0.21, 0.079, gold);
    const shadow = ctx.sphere(0.103, 0.088, 0.096, 0.178, 0.173, 0.051, "#fff0d8");
    const tree = ctx.group(0, 0, 0.06);
    tree.add(ctx.rod([0, -0.18, 0], [0, 0.16, 0], 0.043, stone));
    tree.add(ctx.sphere(0, 0.16, 0, 0.18, 0.267, 0.079, leaf));
    tree.add(ctx.sphere(0.079, 0.049, 0.015, 0.11, 0.162, 0.091, mint));
    const house = ctx.group(0, 0, 0.047);
    house.add(ctx.box(0, -0.048, 0, 0.363, 0.374, 0.129, coral, 0.044));
    const roof = ctx.box(0, 0.116, 0.009, 0.26, 0.26, 0.121, red, 0.041);
    roof.rotation.z = Math.PI / 4;
    house.add(roof);
    const window = ctx.box(0.059, -0.033, 0.085, 0.106, 0.109, 0.041, ink, 0.025);
    house.add(window);
    for (const m of [moon, shadow, tree, house]) g.add(m);
    return { g, moon, shadow, tree, house, window, k: -1, animate: 0, i };
  });
  const stamps = [gold, mint, coral].map((color, i) => {
    const x = (i - 1) * 1.61;
    const fancy = ctx.toy(27, x, -1.87, 0.56, 0.57);
    fancy.rotation.z = (i - 1) * -0.1;
    const badge = ctx.sphere(x, -2.1, 0.81, 0.168, 0.093, 0.06, color);
    return { fancy, badge };
  });
  const stars = sparkles(ctx, 6);
  const trail = many(8, () => ctx.box(0, 0, 0.37, 0.168, 0.097, 0.036, "#d9b587", 0.025));
  const labels = ["달", "나무", "집"];
  let choice = 0,
    sequence = 0,
    lastAt = null,
    path = null,
    above = null;
  let active = marks[0];
  function show(message) {
    controls(ctx, message ?? labels[choice] + " 도장을 골랐어요. 종이에 꾹 찍어 보세요.", [
      [
        "도장 바꾸기",
        () => {
          choice = (choice + 1) % 3;
          show();
        },
      ],
      ["종이 비우기", reset],
    ]);
  }
  function reset() {
    marks.forEach((m) => {
      m.k = -1;
      m.animate = 0;
    });
    sequence = 0;
    choice = 0;
    path = null;
    above = null;
    lastAt = null;
    show();
  }
  function stamp(x, y) {
    const neighbor = marks.find(
      (m) => m.k === choice && m.k === 1 && at({ x, y }, m.g.position.x, m.g.position.y, 0.65),
    );
    if (neighbor) path = { x: neighbor.g.position.x, y: neighbor.g.position.y, toX: x, toY: y };
    const moonFirst = marks.some((m) => m.k === 0);
    const houseFirst = marks.find((m) => m.k === 2);
    active = marks[sequence++ % marks.length];
    active.g.position.set(clamp(x, -2.2, 2.2), clamp(y, -1.12, 1.87), 0.53);
    active.k = choice;
    active.animate = 1;
    if (choice === 0 && houseFirst) {
      above = houseFirst;
      active.g.position.x = clamp(above.g.position.x + 0.16, -2.17, 2.17);
      active.g.position.y = clamp(above.g.position.y + 0.63, -0.9, 1.92);
      show("집 지붕 위로 달이 떠올랐어요.");
    } else if (choice === 2 && moonFirst) {
      setMaterial(active.window, gold);
      show("달빛이 드니 집 창문에 불이 켜졌어요.");
    } else {
      if (choice === 2) setMaterial(active.window, ink);
      show(path && choice === 1 ? "나무 사이에 작은 오솔길이 생겼어요." : null);
    }
  }
  reset();
  return {
    down(p) {
      if (p.y < -1.29) {
        choice = clamp(Math.round(p.x / 1.61) + 1, 0, 2);
        show();
      } else {
        stamp(p.x, p.y);
        lastAt = p;
      }
    },
    move(p) {
      if (lastAt && p.y > -1.19 && !at(p, lastAt.x, lastAt.y, 0.55)) {
        stamp(p.x, p.y);
        lastAt = p;
      }
    },
    up() {
      lastAt = null;
    },
    tick(dt, t) {
      marks.forEach((m) => {
        m.animate = Math.max(0, m.animate - dt * 1.65);
        m.g.visible = m.k >= 0;
        m.moon.visible = m.shadow.visible = m.k === 0;
        m.tree.visible = m.k === 1;
        m.house.visible = m.k === 2;
        m.g.rotation.z = Math.sin(t * 4 + m.i) * m.animate * 0.19;
        m.g.scale.setScalar(1 + m.animate * 0.31);
      });
      stamps.forEach(({ fancy, badge }, i) => {
        fancy.position.y = damp(fancy.position.y, i === choice ? -1.72 : -1.91, dt);
        badge.scale.setScalar(i === choice ? 1.4 : 0.78);
      });
      trail.forEach((m, i) => {
        m.visible = Boolean(path);
        if (!path) return;
        m.position.x = mix(path.x, path.toX, (i + 1) / trail.length) + 0.049 * Math.sin(i);
        m.position.y = mix(path.y, path.toY, (i + 1) / trail.length) - 0.11;
        m.rotation.z = 0.21 * Math.sin(i);
      });
      sparkling(stars, t, active.g.position.x, active.g.position.y, active.animate * 0.91);
    },
  };
}

function hamsterParcel(ctx) {
  background(ctx, "#f4ded2");
  ctx.box(0, -1.33, -0.69, 5.42, 2.44, 0.19, "#e9bb9c", 0.2);
  const parcel = ctx.box(0, -1.04, 0.27, 3.27, 1.83, 1.11, "#dba46e", 0.167);
  const seam = ctx.box(0, -0.21, 0.85, 3.22, 0.085, 0.101, "#af7756", 0.037);
  const flaps = both.map((sign) => {
    const g = ctx.group(sign * 1.38, -0.225, 0.41);
    g.add(ctx.box(-sign * 0.7, 0, 0, 1.47, 1.02, 0.16, "#e9bc91", 0.097));
    g.rotation.x = 0.29;
    return g;
  });
  const strips = many(17, (i) =>
    ctx.box(-1.43 + i * 0.167, -0.17, 0.98, 0.192, 0.197, 0.061, cream, 0.026),
  );
  const pull = ctx.box(-1.47, -0.058, 1.06, 0.39, 0.25, 0.105, gold, 0.059);
  pull.rotation.z = -0.28;
  ctx.box(0.65, -1.15, 0.89, 1.05, 0.56, 0.091, cream, 0.071);
  for (let i = 0; i < 5; i++)
    ctx.box(0.39 + i * 0.124, -1.16, 0.949, 0.06, 0.17 + (i % 2) * 0.095, 0.035, stone, 0.013);
  const buddy = ctx.toy(28, 0, 0.53, 1.17, 0.56);
  const sleeper = ctx.group(0, 0.31, 0.69);
  sleeper.add(ctx.sphere(0, 0, 0, 0.68, 0.48, 0.28, "#eeb66e"));
  for (const sign of both) {
    sleeper.add(ctx.sphere(sign * 0.46, 0.325, 0, 0.174, 0.178, 0.15, "#eeb66e"));
    sleeper.add(ctx.sphere(sign * 0.46, 0.355, 0.102, 0.11, 0.115, 0.08, rose));
  }
  sleeper.add(ctx.sphere(0, -0.115, 0.23, 0.44, 0.276, 0.14, cream));
  const eyes = both.map((sign) => ctx.sphere(sign * 0.212, 0.061, 0.38, 0.063, 0.02, 0.034, navy));
  eyes.forEach((m) => sleeper.add(m));
  sleeper.add(ctx.sphere(0, 0.009, 0.386, 0.056, 0.039, 0.03, stone));
  const confetti = many(23, (i) =>
    ctx.box(0, 0, 1.27, 0.126, 0.067, 0.04, [blue, rose, gold, mint][i % 4], 0.02),
  );
  const zzz = sparkles(ctx, 4, cream);
  let peel = 0,
    touched = null,
    mode = 0,
    passed = 0,
    t0 = 0,
    dragOrigin = 0,
    elapsed = 0;
  function show() {
    controls(
      ctx,
      [
        "테이프 끝을 잡고 오른쪽으로 당겨 보세요.",
        "한쪽 눈을 떴어요. 조금 더 뜯어 볼까요?",
        "살살 뜯었더니 햄스터가 아직 곤히 자고 있어요.",
        "빠르게 뜯었더니 색종이를 터뜨렸어요.",
      ][mode],
      mode >= 2
        ? [["다시 하기", reset]]
        : [
            ["살살 뜯기", () => finish(false)],
            ["한 번에 뜯기", () => finish(true)],
          ],
    );
  }
  function finish(fast) {
    peel = 1;
    touched = null;
    mode = fast ? 3 : 2;
    passed = 0;
    show();
  }
  function reset() {
    peel = 0;
    touched = null;
    mode = 0;
    passed = 0;
    show();
  }
  reset();
  return {
    down(p) {
      if (peel < 1 && p.y > -0.87 && p.y < 0.64) {
        touched = p;
        t0 = p.time ?? elapsed;
        dragOrigin = peel;
      }
    },
    move(p) {
      if (!touched) return;
      peel = clamp(dragOrigin + (p.x - touched.x) / 2.6);
      if (peel >= 1) finish((p.time ?? elapsed) - t0 < 0.53);
    },
    up(p) {
      if (!touched) return;
      const speed = (p.x - touched.x) / Math.max(0.015, (p.time ?? elapsed) - t0);
      if (peel > 0.84) finish(speed > 4.8);
      else if (peel > 0.14) {
        mode = 1;
        show();
      }
      touched = null;
    },
    tick(dt, t) {
      elapsed = t;
      if (mode >= 2) passed += dt;
      flaps.forEach((g, i) => {
        g.rotation.z = damp(g.rotation.z, (i ? 1 : -1) * peel * 1.04, dt);
      });
      seam.scale.x = 1 - 0.63 * peel;
      parcel.rotation.z = mode === 3 ? Math.sin(passed * 23) * Math.max(0, 1 - passed) * 0.045 : 0;
      pull.position.x = -1.47 + peel * 2.96;
      pull.visible = peel < 1;
      strips.forEach((m, i) => {
        m.visible = i >= peel * strips.length;
      });
      buddy.visible = mode === 3;
      buddy.position.y =
        0.51 + Math.abs(Math.sin(passed * 11)) * 0.35 * Math.max(0, 1 - passed * 0.51);
      sleeper.visible = mode === 1 || mode === 2;
      sleeper.position.y = damp(
        sleeper.position.y,
        mode === 1 ? 0.118 : 0.38 + 0.025 * Math.sin(t * 3),
        dt,
      );
      eyes[1].scale.y = mode === 1 ? 3.4 : 1;
      confetti.forEach((m, i) => {
        const a = i * 2.39996,
          age = passed * 0.89;
        m.visible = mode === 3 && age < 1.67;
        m.position.set(
          Math.cos(a) * (0.12 + age) * (1.45 + (i % 5) * 0.15),
          0.55 + age * (2.55 + 0.52 * Math.sin(a)) - age * age * 1.52,
          1.29,
        );
        m.rotation.z = t * 3 + i;
      });
      sparkling(zzz, t, 0.75, 0.86, mode === 2 ? 0.58 : 0);
    },
  };
}

function instantFrog(ctx) {
  background(ctx, "#d9e6dd");
  ctx.box(0, -1.54, -0.68, 5.39, 1.89, 0.18, "#b7d6aa", 0.29);
  const pond = ctx.sphere(-0.51, -0.91, -0.16, 1.91, 0.637, 0.132, blue);
  for (let i = 0; i < 6; i++) {
    const x = -1.72 + (i % 3) * 1.06,
      y = -1.07 + Math.floor(i / 3) * 0.37;
    ctx.sphere(x, y, 0.046, 0.21, 0.085, 0.067, mint);
  }
  const camera = ctx.group(0, 1.47, 0.41);
  camera.add(ctx.box(0, 0, 0, 1.74, 0.96, 0.47, ink, 0.14));
  camera.add(ctx.box(0, -0.028, 0.268, 1.66, 0.547, 0.083, rose, 0.078));
  camera.add(ctx.sphere(0, -0.052, 0.345, 0.335, 0.335, 0.114, navy));
  camera.add(ctx.sphere(0, -0.052, 0.445, 0.247, 0.244, 0.071, sky));
  camera.add(ctx.sphere(-0.058, 0.023, 0.497, 0.092, 0.088, 0.038, white));
  camera.add(ctx.box(0.515, 0.492, 0.023, 0.26, 0.116, 0.24, gold, 0.048));
  const photo = [-1.29, 1.29].map((x, i) => {
    const g = ctx.group(x, -0.55, 0.66);
    g.add(ctx.box(0, 0, 0, 1.42, 1.65, 0.166, white, 0.089));
    const image = ctx.box(0, 0.11, 0.094, 1.2, 1.17, 0.101, i ? sky : blue, 0.057);
    g.add(image);
    g.add(ctx.sphere(-0.28, -0.208, 0.155, 0.264, 0.125, 0.035, mint));
    return { g, image, x, i };
  });
  const hero = ctx.toy(29, -0.85, -0.62, 0.62, 0.82);
  const frog = ctx.group(-0.9, -0.6, 1.33);
  frog.add(ctx.sphere(0, -0.12, 0, 0.399, 0.264, 0.239, leaf));
  frog.add(ctx.sphere(0, 0.031, 0.071, 0.447, 0.297, 0.279, mint));
  for (const sign of both) {
    frog.add(ctx.sphere(sign * 0.297, 0.24, 0.082, 0.168, 0.162, 0.139, mint));
    frog.add(ctx.sphere(sign * 0.296, 0.268, 0.191, 0.086, 0.09, 0.072, white));
    frog.add(ctx.sphere(sign * 0.281, 0.272, 0.249, 0.048, 0.053, 0.029, navy));
    frog.add(ctx.sphere(sign * 0.262, -0.023, 0.277, 0.073, 0.046, 0.035, rose));
    frog.add(ctx.sphere(sign * 0.32, -0.251, 0.099, 0.137, 0.083, 0.139, mint));
  }
  frog.add(ctx.sphere(0, -0.01, 0.344, 0.113, 0.063, 0.049, navy));
  frog.add(ctx.sphere(0, -0.031, 0.382, 0.083, 0.025, 0.031, rose));
  const stars = sparkles(ctx, 7, white);
  let shots = 0,
    current = -1,
    landing = -1,
    jump = 0,
    fromX = -0.6,
    fromY = -0.61,
    selected = -1,
    offset = { x: 0, y: 0 };
  function show(message) {
    controls(ctx, message, [
      ["찰칵", take],
      [
        shots === 2 ? "다시 하기" : "빈 인화지 대기",
        () => {
          if (shots === 2) reset();
          else take();
        },
      ],
    ]);
  }
  function leap(where) {
    landing = where;
    fromX = frog.position.x;
    fromY = frog.position.y;
    jump = 1;
  }
  function take() {
    if (shots === 0) {
      shots = 1;
      leap(-1);
      show("개구리가 인화지 밖으로 나왔어요. 빈 사진을 가까이 대 보세요.");
    } else if (shots === 1) {
      shots = 2;
      leap(1);
      show("사진을 나란히 놓거나 눌러 보면 개구리가 건너가요.");
    } else leap(current === 0 ? 1 : 0);
  }
  function reset() {
    shots = 0;
    current = -1;
    landing = -1;
    jump = 0;
    selected = -1;
    photo.forEach((card) => card.g.position.set(card.x, -0.55, 0.66));
    show("카메라 셔터를 눌러 연못을 찍어 보세요.");
  }
  reset();
  return {
    down(p) {
      if (at(p, 0, 1.47, 1.04)) {
        take();
        return;
      }
      selected = photo.findIndex(
        (card, i) => i < shots && at(p, card.g.position.x, card.g.position.y, 0.87),
      );
      if (selected >= 0) {
        const q = photo[selected].g.position;
        offset = { x: p.x - q.x, y: p.y - q.y };
      }
    },
    move(p) {
      if (selected < 0) return;
      photo[selected].g.position.x = clamp(p.x - offset.x, -2.06, 2.06);
      photo[selected].g.position.y = clamp(p.y - offset.y, -1.84, 0.42);
    },
    up() {
      if (selected >= 0) {
        const g = photo[selected].g;
        if (shots === 1) {
          if (at({ x: g.position.x, y: g.position.y }, frog.position.x, frog.position.y, 1.48)) {
            leap(0);
            show("개구리가 사진으로 들어갔어요. 한 장 더 찍어 보세요.");
          }
        } else if (selected !== current) leap(selected);
        else if (Math.abs(photo[0].g.position.x - photo[1].g.position.x) < 1.84) leap(1 - selected);
      }
      selected = -1;
    },
    tick(dt, t) {
      photo.forEach((p, i) => {
        p.g.visible = i < shots;
        p.g.rotation.z = selected === i ? 0.09 * Math.sin(t * 6) : i ? 0.12 : -0.11;
        setMaterial(p.image, current === i ? blue : sky);
      });
      hero.visible = shots === 0;
      hero.rotation.z = Math.sin(t * 3) * 0.1;
      pond.scale.y = 1 + 0.04 * Math.sin(t * 2);
      frog.visible = shots > 0;
      if (jump > 0) {
        jump = Math.max(0, jump - dt * 1.82);
        const dest = landing >= 0 ? photo[landing].g.position : { x: 0.59, y: -1.14 };
        frog.position.x = mix(dest.x, fromX, jump);
        frog.position.y = mix(dest.y, fromY, jump) + Math.sin(Math.PI * jump) * 1.17;
        if (!jump) current = landing;
      } else if (current >= 0) {
        frog.position.x = photo[current].g.position.x;
        frog.position.y = photo[current].g.position.y + 0.1 * Math.sin(t * 3);
      }
      frog.scale.setScalar(current >= 0 && jump === 0 ? 0.73 : 0.97);
      sparkling(stars, t, 0, 1.52, jump > 0.58 ? jump * 0.9 : 0);
    },
  };
}

function finalBite(ctx) {
  background(ctx, "#f2d7cb");
  const plate = ctx.sphere(0, -0.48, -0.18, 2.13, 1.36, 0.27, rose);
  ctx.sphere(0, -0.47, 0.023, 1.97, 1.21, 0.19, white);
  const full = ctx.toy(30, 0, -0.37, 1.19, 0.62);
  const halves = both.map((sign) => {
    const g = ctx.group(sign * 0.25, -0.38, 0.82);
    g.add(ctx.sphere(0, 0, 0, 0.57, 0.284, 0.288, cream));
    g.add(ctx.sphere(sign * 0.22, -0.039, 0.11, 0.28, 0.196, 0.248, gold));
    for (let i = 0; i < 3; i++) {
      g.add(
        ctx.sphere(
          sign * 0.21 + (i - 1) * 0.13,
          -0.052 + (i % 2) * 0.06,
          0.281,
          0.06,
          0.045,
          0.041,
          i === 1 ? leaf : rose,
        ),
      );
    }
    return g;
  });
  const sticks = both.map((sign) => {
    const g = ctx.group(sign * 2.01, -0.58, 1.1);
    for (const i of both)
      g.add(
        ctx.rod(
          [sign * 1.17, i * 0.153, 0],
          [-sign * 0.54, i * 0.061, 0],
          0.059,
          sign === 1 ? blue : coral,
        ),
      );
    return g;
  });
  const secondPlate = ctx.group(0, 1.33, 0.43);
  secondPlate.add(ctx.sphere(0, 0, 0, 1.25, 0.65, 0.172, sky));
  secondPlate.add(ctx.sphere(0, 0.026, 0.125, 1.13, 0.53, 0.115, white));
  for (let i = 0; i < 4; i++) {
    const x = ((i % 2) - 0.5) * 0.83,
      y = i < 2 ? 0.216 : -0.183;
    secondPlate.add(ctx.sphere(x, y, 0.271, 0.365, 0.178, 0.127, cream));
    for (const offset of [-0.147, -0.049, 0.049, 0.147])
      secondPlate.add(ctx.sphere(x + offset, y + 0.09, 0.343, 0.071, 0.064, 0.085, "#ffe3bd"));
  }
  const stars = sparkles(ctx, 7);
  let phase = 0,
    held = false,
    pressure = 0,
    gesture = null,
    shared = 0;
  function show() {
    controls(
      ctx,
      [
        "왼쪽 젓가락을 만두 쪽으로 밀어 보세요.",
        "맞은편도 한 입을 노리고 있어요. 손을 떼면 상대도 멈춰요.",
        "만두를 반으로 갈라 한 조각을 건네 보세요.",
        "오른쪽 반쪽을 맞은편으로 밀어 주세요.",
        "맞은편에서 만두 한 접시를 더 내줬어요.",
      ][phase],
      [
        [
          ["젓가락 내밀기", "잠깐 멈추기", "반으로 가르기", "한 조각 건네기", "다시 하기"][phase],
          advance,
        ],
      ],
    );
  }
  function advance() {
    if (phase === 4) {
      phase = 0;
      pressure = 0;
      held = false;
      shared = 0;
    } else {
      phase++;
      if (phase === 1) pressure = 1;
      if (phase === 4) shared = 1;
    }
    show();
  }
  show();
  return {
    down(p) {
      if (phase > 3) return;
      if (phase === 0 && (p.x < -0.75 || at(p, 0, -0.37, 0.74))) {
        held = true;
        gesture = p;
      } else if (phase > 0 && p.y < 0.35 && p.y > -1.43) {
        held = true;
        gesture = p;
      }
    },
    move(p) {
      if (!held) return;
      if (phase === 0) {
        pressure = clamp((p.x - gesture.x) * 0.91);
        if (pressure > 0.55) advance();
      } else if (
        phase === 2 &&
        (Math.abs(p.x - gesture.x) > 0.55 || Math.abs(p.y - gesture.y) > 0.53)
      )
        advance();
      else if (phase === 3) shared = clamp(Math.max(shared, (p.x - 0.22) * 0.61));
    },
    up(p) {
      if (!held) return;
      if (phase === 1) advance();
      else if (phase === 2 && at(p, 0, -0.37, 0.79)) advance();
      else if (phase === 3 && (shared > 0.57 || p.x > 1.08)) advance();
      held = false;
    },
    tick(dt, t) {
      full.visible = phase < 3;
      full.rotation.z = phase === 1 ? Math.sin(t * 9) * 0.034 : 0;
      halves.forEach((m, i) => {
        m.visible = phase >= 3;
        m.position.x = damp(m.position.x, i ? 0.59 + shared * 1.02 : -0.6, dt);
        m.position.y = damp(m.position.y, i ? -0.36 + shared * 0.34 : -0.35, dt);
        m.rotation.z = i ? -0.15 : 0.15;
      });
      sticks.forEach((m, i) => {
        const sign = i ? 1 : -1;
        const a =
          phase === 0
            ? pressure * 0.8 * (i ? 0.59 : 1)
            : phase === 1
              ? 1.11
              : phase === 2
                ? 0.59
                : phase === 3
                  ? 0.31
                  : 0.03;
        m.position.x = damp(m.position.x, sign * (2.22 - a), dt);
        m.rotation.z =
          sign * 0.14 + Math.sin(t * (phase === 1 ? 7 : 2.5) + i) * (phase === 1 ? 0.09 : 0.028);
      });
      plate.scale.y = 1 + 0.015 * Math.sin(t * 2);
      secondPlate.visible = phase === 4;
      secondPlate.position.y = damp(secondPlate.position.y, phase === 4 ? 1.05 : 2.65, dt, 5.5);
      sparkling(stars, t, 0, 1.22, phase === 4 ? 0.92 : 0);
    },
  };
}

export const second = {
  16: ironing,
  17: spoonMoon,
  18: waveZipper,
  19: coloredLaundry,
  20: snowfallDesk,
  21: windShop,
  22: mailLift,
  23: zebraCrossing,
  24: foldingTown,
  25: closingTime,
  26: lostAndFound,
  27: stampShop,
  28: hamsterParcel,
  29: instantFrog,
  30: finalBite,
};
