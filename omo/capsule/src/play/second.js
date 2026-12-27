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
  ctx.hint?.(-1.77, 0.94, 2.3, 0);
  background(ctx, "#cfe8ec");
  mountain(ctx, -0.99, -0.38, -0.86, 2.1, "#a8c6c8");
  mountain(ctx, 0.67, -0.29, -0.98, 2.64, "#b7d4d6");
  ctx.box(0, -1.98, -0.76, 5.45, 1.3, 0.17, "#a6d1b4", 0.23);
  const tuft = cloud(ctx, 0, 0.8, 0.16, 1.46);
  const fog = cloud(ctx, 0, 0.13, 0.28, 1.5, sky);
  fog.visible = false;
  const iron = ctx.group(-1.77, 0.94, 1.04);
  iron.add(ctx.sphere(0, -0.11, 0, 0.64, 0.108, 0.28, cream));
  iron.add(ctx.sphere(0.06, 0.02, 0.02, 0.54, 0.175, 0.245, coral));
  const handle = ctx.box(0.11, 0.22, 0.018, 0.57, 0.13, 0.15, coral, 0.057);
  iron.add(handle);
  for (const x of both)
    iron.add(ctx.box(0.14 + x * 0.235, 0.147, 0.021, 0.096, 0.2, 0.15, coral, 0.047));
  iron.add(ctx.sphere(0.32, 0.005, 0.244, 0.05, 0.039, 0.027, gold));
  const steam = many(6, (i) =>
    ctx.sphere(0, 0, 0.79, 0.068 + i * 0.01, 0.07 + i * 0.01, 0.046, cream),
  );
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
    wet = 0,
    pressure = 0,
    motion = 0,
    bloomAge = 0;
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
            } else {
              if (state === 1) fogX = -0.89;
              advance();
            }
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
    pressure = 0;
    motion = 0;
    bloomAge = 0;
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
          : at(p, fog.position.x, fog.position.y, state === 1 ? 1.67 : 0.91))
      )
        drag = p;
    },
    move(p) {
      if (!drag) return;
      if (state === 0) {
        iron.position.x = clamp(p.x, -2.2, 2.2);
        iron.position.y = clamp(p.y, 0.36, 1.36);
        const contact = Math.abs(p.x) < 1.09 && Math.abs(p.y - 0.8) < 0.59;
        const duration = Math.max(0.016, (p.time ?? 0) - (drag.time ?? 0));
        motion = clamp((p.x - drag.x) / duration, -4, 4);
        pressure = contact ? clamp(0.24 + Math.abs(motion) * 0.18) : 0;
        if (contact) passes += Math.abs(p.x - drag.x);
        if (passes > 0.96) {
          drag = null;
          advance();
          return;
        }
      } else {
        motion = clamp((p.x - drag.x) * 3.1, -0.9, 0.9);
        fogX = clamp(p.x, -1.85, 1.85);
      }
      drag = p;
    },
    up() {
      if (!drag) return;
      if (state === 1 && Math.abs(fogX) > 0.45) advance();
      drag = null;
    },
    tick(dt, t) {
      pressure = damp(pressure, 0, dt, 3.2);
      iron.rotation.z = damp(iron.rotation.z, -motion * 0.055, dt, 11);
      motion = damp(motion, 0, dt, 3.1);
      tuft.visible = state === 0;
      tuft.scale.set(1.46 + pressure * 0.57, 1.46 - pressure * 0.64, 1.46);
      steam.forEach((m, i) => {
        const rise = (t * 1.77 + i * 0.14) % 1;
        m.visible = state === 0 && pressure > 0.08;
        m.position.set(
          iron.position.x + 0.37 + i * 0.018 + rise * 0.34,
          iron.position.y + 0.12 + rise * 0.42,
          0.79,
        );
        m.scale.setScalar(pressure * (1 - rise) * 1.21);
      });
      fog.visible = state > 0;
      fog.position.x = damp(fog.position.x, fogX, dt);
      fog.position.y = damp(fog.position.y, state < 2 ? 0.19 : 0.77, dt);
      fog.scale.x = damp(fog.scale.x, state === 1 ? 2.64 : 1.06, dt);
      fog.scale.y = damp(fog.scale.y, state === 1 ? 0.57 : 0.98, dt);
      fog.rotation.z = damp(fog.rotation.z, -motion * 0.12, dt);
      if (!drag && state > 0) {
        iron.position.x = damp(iron.position.x, -1.91, dt);
        iron.position.y = damp(iron.position.y, 1.77, dt);
      }
      if (state === 2 && Math.abs(fogX - 1.67) < 0.49) {
        wet += dt;
        if (wet > 1.1) advance();
      }
      pot.scale.x = 1 + (state === 3 ? Math.sin(t * 4) * 0.033 : 0);
      if (state === 3) bloomAge = Math.min(1, bloomAge + dt * 2);
      plant.scale.y = 0.84 + Math.min(wet, 1.1) * 0.19;
      bloom.scale.setScalar(Math.max(0.001, bloomAge * (1 + 0.07 * Math.sin(t * 5))));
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
  ctx.hint?.(-2.09, -0.74, 1.31, 1.68);
  background(ctx, "#8294c9");
  ctx.box(0, -2.09, -0.91, 5.43, 1.25, 0.18, "#9dace0", 0.19);
  const moonX = -0.6,
    moonY = 1.04,
    cupX = 1.02,
    cupY = -1.06;
  const skyStars = sparkles(ctx, 10, cream);
  skyStars.forEach((m, i) => m.position.set(-2.44 + i * 0.53, 1.5 + (i % 3) * 0.42, -0.61));

  const radius = 0.87;
  const lunarMaterial = ctx.own(new T.MeshStandardMaterial({ color: "#ffdb7d", roughness: 0.34 }));
  const phases = [null, [0.94, 0.62], [0.49, 0.97]].map((bite) => {
    const silhouette = new T.Shape();
    if (bite) {
      const [distance, biteRadius] = bite;
      const x = (radius * radius - biteRadius * biteRadius + distance * distance) / (2 * distance);
      const y = Math.sqrt(radius * radius - x * x);
      const cusp = Math.atan2(y, x);
      const eaten = Math.atan2(y, x - distance);
      silhouette.absarc(0, 0, radius, cusp, Math.PI * 2 - cusp, false);
      silhouette.absarc(distance, 0, biteRadius, -eaten, eaten, true);
    } else silhouette.absarc(0, 0, radius, 0, Math.PI * 2, false);
    const geometry = ctx.own(
      new T.ExtrudeGeometry(silhouette, {
        depth: 0.17,
        bevelEnabled: true,
        bevelSize: 0.046,
        bevelThickness: 0.05,
        bevelSegments: 3,
        curveSegments: 32,
      }),
    );
    const shape = new T.Mesh(geometry, lunarMaterial);
    shape.position.set(moonX, moonY, -0.16);
    ctx.root.add(shape);
    return shape;
  });
  const craters = [
    [-0.46, 0.32, 0.13],
    [-0.25, -0.31, 0.15],
    [0.28, 0.18, 0.095],
  ].map(([x, y, r]) => ctx.sphere(moonX + x, moonY + y, 0.056, r, r * 0.81, 0.017, "#e4b66d"));
  const spoon = ctx.group(-1.74, -0.51, 1.03);
  spoon.add(ctx.sphere(0, 0, 0, 0.36, 0.207, 0.099, coral));
  spoon.add(ctx.sphere(0, 0.034, 0.084, 0.275, 0.132, 0.03, rose));
  spoon.add(ctx.rod([-0.2, -0.044, 0], [-0.84, -0.235, -0.01], 0.056, coral));
  spoon.add(ctx.sphere(-0.84, -0.235, -0.01, 0.064, 0.061, 0.063, coral));
  spoon.rotation.z = 0.24;
  spoon.position.z = 1.13;
  const scoop = ctx.sphere(0, 0.116, 0.124, 0.193, 0.18, 0.125, gold);
  spoon.add(scoop);
  const cupProfile = [
    [0, -0.48],
    [0.43, -0.48],
    [0.53, -0.37],
    [0.67, -0.08],
    [0.72, 0.12],
    [0.69, 0.16],
    [0.62, 0.15],
    [0.56, -0.06],
    [0.43, -0.34],
    [0, -0.39],
  ];
  const cup = new T.Mesh(
    ctx.own(
      new T.LatheGeometry(
        cupProfile.map(([r, y]) => new T.Vector2(r, y)),
        32,
      ),
    ),
    ctx.own(new T.MeshStandardMaterial({ color: blue, roughness: 0.3 })),
  );
  cup.position.set(cupX, cupY - 0.33, 0.23);
  cup.scale.z = 0.7;
  ctx.root.add(cup);
  const handle = new T.Mesh(ctx.own(new T.TorusGeometry(0.26, 0.057, 10, 24)), cup.material);
  handle.position.set(cupX + 0.69, cupY - 0.36, 0.24);
  ctx.root.add(handle);
  ctx.sphere(cupX, cupY - 0.31, 0.22, 0.61, 0.042, 0.407, "#a86d51");
  for (const x of [-0.37, -0.13, 0.13, 0.37])
    ctx.sphere(
      cupX + x,
      cupY - 0.46,
      0.24 + Math.sqrt(0.195 - x * x) * 0.83,
      0.044,
      0.05,
      0.024,
      cream,
    );
  const small = ctx.sphere(cupX, cupY + 0.11, 0.72, 0.195, 0.195, 0.126, gold);
  const ripples = many(3, () => ctx.sphere(cupX, cupY - 0.28, 0.64, 0.36, 0.026, 0.048, "#dbab70"));
  const lamps = both.map((sign) => {
    const x = sign < 0 ? -1.59 : 2.09;
    const y = sign < 0 ? -1.29 : -0.97;
    ctx.rod([x, -2.13, -0.18], [x, y, -0.18], 0.042, navy);
    const head = ctx.group(x, y, -0.18);
    head.add(ctx.rod([0, 0, 0], [sign * 0.25, 0.06, 0], 0.039, navy));
    head.add(ctx.sphere(sign * 0.25, 0.015, 0, 0.147, 0.118, 0.106, cream));
    return head;
  });
  const sparks = sparkles(ctx, 6, cream);
  let count = 0,
    loaded = false,
    drag = null,
    splash = 0,
    tilt = 0;
  function show() {
    const label = count === 3 ? "다시 하기" : loaded ? "찻잔에 넣기" : "달 한 입 뜨기";
    const note =
      count === 3
        ? "가로등이 찻잔 쪽으로 고개를 돌렸어요."
        : loaded
          ? "달 한 입을 떴어요. 숟가락을 찻잔으로 옮겨 주세요."
          : "숟가락을 잡고 보름달을 떠 보세요.";
    controls(ctx, note, [
      [
        label,
        () => {
          if (count === 3) {
            count = 0;
            splash = 0;
            show();
          } else if (loaded) drop();
          else {
            spoon.position.set(moonX, moonY - 0.3, 1.13);
            load();
          }
        },
      ],
    ]);
  }
  function load() {
    loaded = true;
    show();
  }
  function drop() {
    loaded = false;
    count++;
    splash = 1;
    show();
  }
  show();
  return {
    down(p) {
      if (count === 3) return;
      const { x, y } = spoon.position;
      if (at(p, x, y, 0.49) || at(p, x - 0.5, y - 0.22, 0.54))
        drag = { x: x - p.x, y: y - p.y, last: p };
    },
    move(p) {
      if (!drag) return;
      const x = clamp(p.x + drag.x, -1.92, 2.34);
      const y = clamp(p.y + drag.y, -1.49, 2.19);
      spoon.position.set(x, y, 1.13);
      tilt = clamp((p.x - drag.last.x) * 1.1, -0.52, 0.52);
      drag.last = p;
      if (!loaded && at({ x, y }, moonX - 0.1, moonY - 0.18, 0.77)) load();
    },
    up() {
      if (!drag) return;
      const { x, y } = spoon.position;
      if (loaded && at({ x, y }, cupX, cupY + 0.1, 0.72)) drop();
      drag = null;
    },
    tick(dt, t) {
      const phase = count + Number(loaded);
      phases.forEach((m, i) => {
        m.visible = phase === i;
      });
      craters.forEach((m, i) => {
        m.visible = phase === 0 || (phase === 1 && i < 2) || (phase === 2 && i === 0);
      });
      scoop.visible = loaded;
      small.visible = count > 0;
      small.scale.setScalar(0.72 + count * 0.19);
      small.position.y = cupY + 0.17 + 0.09 * Math.sin(t * 2.8) + splash * 0.3;
      skyStars.forEach((m, i) => {
        m.visible = true;
        m.scale.setScalar(0.53 + 0.24 * Math.sin(t * 2 + i));
      });
      lamps.forEach((m, i) => {
        m.rotation.y = damp(m.rotation.y, count === 3 ? (i ? -2.72 : 2.72) : 0, dt, 4);
      });
      tilt = damp(tilt, 0, dt, 4.5);
      spoon.rotation.z = damp(spoon.rotation.z, 0.24 + tilt + (splash > 0.65 ? -0.46 : 0), dt, 14);
      if (!drag && !loaded && splash < 0.45) {
        spoon.position.x = damp(spoon.position.x, -1.74, dt, 7);
        spoon.position.y = damp(spoon.position.y, -0.51, dt, 7);
      }
      splash = Math.max(0, splash - dt * 1.65);
      ripples.forEach((m, i) => {
        m.visible = splash > i * 0.15;
        m.scale.x = 0.36 + 0.77 * (1 - splash) + i * 0.12;
        m.position.y = cupY - 0.25 - i * 0.028;
      });
      sparkling(sparks, t, cupX, -0.42, count === 3 ? 0.85 : splash * 0.62);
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
  ctx.hint?.(0, 1.53, 0, -2.12);
  background(ctx, "#f6d9a5");
  const dunes = [
    ctx.sphere(0, -1.89, -0.76, 2.67, 0.33, 0.08, "#e7bc8a"),
    ctx.sphere(-1.59, 0.93, -0.82, 1.04, 0.21, 0.065, "#f9e3bb"),
    ctx.sphere(1.72, 0.66, -0.82, 0.98, 0.17, 0.065, "#f9e3bb"),
  ];
  dunes.forEach((dune) => {
    dune.material.roughness = 0.91;
  });
  for (const [x, y] of [
    [-1.97, -0.74],
    [-1.5, 0.51],
    [1.56, -0.57],
    [1.89, 0.79],
    [-0.69, -1.95],
    [1.69, -1.76],
  ]) {
    ctx.sphere(x, y, -0.47, 0.094, 0.059, 0.043, cream);
    ctx.sphere(x + 0.14, y + 0.087, -0.48, 0.038, 0.025, 0.03, "#d6ae81");
  }
  shell(ctx, -1.73, -1.58, -0.33).rotation.z = -0.31;
  shell(ctx, 1.73, 1.27, -0.34).rotation.z = 0.31;
  const top = 1.87,
    track = 3.46;
  const water = many(15, (i) =>
    ctx.sphere(0, top - i * 0.232, -0.11, 1.19, 0.215, 0.17, i % 3 ? blue : sky),
  );
  const foam = many(8, (i) => ctx.sphere(0, 0, 0.07, 0.24, 0.1, 0.064, i % 2 ? sky : white));
  const tape = both.map((sign) => {
    const lane = ctx.group(0, 0, 0.22);
    lane.add(ctx.box(0, 0.15, 0, 0.177, 3.47, 0.11, coral, 0.05));
    return {
      lane,
      sign,
      teeth: many(17, (i) =>
        ctx.box(sign * 0.082, top - i * 0.214, 0.381, 0.18, 0.142, 0.1, cream, 0.033),
      ),
    };
  });
  const pull = ctx.group(0, 1.87, 0.86);
  pull.add(ctx.box(0, 0, 0, 0.56, 0.334, 0.196, gold, 0.104));
  pull.add(ctx.box(0, -0.31, 0, 0.361, 0.44, 0.17, gold, 0.09));
  pull.add(ctx.box(0, -0.315, 0.102, 0.155, 0.159, 0.055, "#ae7637", 0.037));
  const shells = [shell(ctx, -0.69, -0.55, 0.24), shell(ctx, 0.72, -1.15, 0.35)];
  const oceanFriend = ctx.group(0, 0, 0.55);
  oceanFriend.add(ctx.sphere(0, 0.12, 0, 0.47, 0.41, 0.2, rose));
  const legs = many(5, (i) => {
    const x = (i - 2) * 0.145;
    const leg = ctx.sphere(x, -0.13, 0.02, 0.096, 0.3, 0.103, rose);
    oceanFriend.add(leg);
    return leg;
  });
  for (const sign of both) {
    oceanFriend.add(ctx.sphere(sign * 0.16, 0.21, 0.183, 0.084, 0.084, 0.043, white));
    oceanFriend.add(ctx.sphere(sign * 0.16, 0.21, 0.219, 0.043, 0.052, 0.024, navy));
    oceanFriend.add(ctx.sphere(sign * 0.28, 0.04, 0.184, 0.066, 0.034, 0.031, coral));
  }
  oceanFriend.add(ctx.sphere(0, 0.034, 0.202, 0.107, 0.062, 0.024, navy));
  const gripTentacle = ctx.sphere(0, 0, 0.8, 0.11, 0.5, 0.11, rose);
  const sparks = sparkles(ctx, 7, sky);
  let openness = 0,
    held = false,
    opening = 0,
    stage = 0,
    resisted = false,
    octopusOut = false,
    grabOffset = 0,
    strain = 0,
    released = false;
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
              released = true;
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
      held = at(p, pull.position.x, pull.position.y - 0.15, 0.68);
      if (held) grabOffset = pull.position.y - p.y;
    },
    move(p) {
      if (!held) return;
      const next = clamp((top - p.y - grabOffset) / track);
      strain = resisted ? clamp((0.62 - next) * 2) : 0;
      if (octopusOut && next < 0.73 && !resisted) resisted = true;
      openness = resisted ? Math.max(0.62, next) : next;
      update();
    },
    up(p) {
      if (held && resisted && p.y > 1.3) {
        resisted = false;
        octopusOut = false;
        openness = 0;
        released = true;
        update();
      }
      held = false;
    },
    tick(dt, t) {
      opening = damp(opening, openness, dt, 14);
      pull.position.y = top - opening * track;
      pull.position.x = resisted ? (0.044 + strain * 0.12) * Math.sin(t * 16) : 0;
      const separation = (y) => clamp(y - pull.position.y, 0, 3.4) * 0.34;
      tape.forEach(({ lane, sign, teeth }) => {
        lane.position.x = sign * 0.142;
        lane.visible = opening < 0.1;
        teeth.forEach((tooth, i) => {
          const y = top - i * 0.214;
          tooth.position.x = sign * (0.082 + separation(y));
          tooth.rotation.z = y > pull.position.y ? -sign * opening * 0.4 : 0;
        });
      });
      water.forEach((m, i) => {
        const width = separation(top - i * 0.232);
        m.visible = width > 0.067;
        m.scale.x = Math.max(0.01, width * (1 + 0.08 * Math.sin(t * 5 + i)));
      });
      foam.forEach((m, i) => {
        const y = 1.71 - ((t * 0.79 + i * 0.38) % 3.15);
        m.visible = y > pull.position.y + 0.16;
        m.position.set(Math.sin(i * 3.7 + t * 2) * separation(y) * 0.72, y, 0.17);
        m.scale.setScalar(0.49 + 0.29 * Math.sin(i + t * 3));
      });
      shells.forEach((m, i) => {
        m.visible = opening > 0.18 + i * 0.14;
        m.rotation.z = Math.sin(t * 3 + i) * 0.15;
        m.position.y = -0.41 - i * 0.53 + 0.1 * Math.sin(t * 3 + i);
      });
      oceanFriend.visible = opening > 0.57;
      oceanFriend.position.y = 0.69 - (1 - opening) * 2.2 + Math.sin(t * 5) * 0.1;
      oceanFriend.position.x = Math.sin(t * 2.6) * 0.15 + (resisted ? 0.27 : 0);
      oceanFriend.rotation.z = (resisted ? 0.28 : 0.11) * Math.sin(t * 3.8);
      legs.forEach((m, i) => {
        m.rotation.z = (i - 2) * 0.19 + Math.sin(t * 7 + i) * 0.28;
      });
      gripTentacle.visible = resisted;
      const dx = pull.position.x - oceanFriend.position.x;
      const dy = pull.position.y - oceanFriend.position.y;
      gripTentacle.position.set(
        oceanFriend.position.x + dx * 0.5,
        oceanFriend.position.y + dy * 0.5,
        0.84,
      );
      gripTentacle.scale.y = Math.max(0.25, Math.hypot(dx, dy) + 0.16);
      gripTentacle.rotation.z = -Math.atan2(dx, dy);
      sparkling(
        sparks,
        t,
        0.13,
        -0.58,
        resisted ? 0.48 : opening > 0.85 ? 0.83 : released ? opening * 0.7 : 0,
      );
    },
  };
}

function coloredLaundry(ctx) {
  ctx.hint?.(-1.51, 0.62, 1.64, 1.67);
  background(ctx, "#cce7e8");
  const colors = [coral, gold, blue];
  const arches = colors.map((color, i) => {
    const r = 1.58 - i * 0.25;
    const m = new T.Mesh(
      new T.TorusGeometry(r, 0.132, 9, 40, Math.PI),
      new T.MeshStandardMaterial({ color, roughness: 0.32 }),
    );
    ctx.own(m.geometry);
    ctx.own(m.material);
    m.position.set(0, 0.28, -0.04);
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
  const dye = stains.map(() => ({
    ink: new T.Color(white),
    layers: 0,
    wet: 0,
  }));
  let dryAge = 0,
    aim = 0;
  let held = false,
    stainsCount = 0,
    dried = false,
    last = null,
    frame = 0,
    timer = 0,
    shirt = 0;
  const frames = drops.map(() => ({ t: 0, x: 0, y: 0, c: 0, target: 0 }));
  function clear() {
    stainsCount = 0;
    frame = 0;
    dried = false;
    dryAge = 0;
    for (const f of frames) f.t = 0;
    for (const f of dye) {
      f.layers = 0;
      f.wet = 0;
      f.ink.set(white);
    }
  }
  function show(text) {
    controls(ctx, text, [
      [
        "새 셔츠 걸기",
        () => {
          clear();
          shirt = (shirt + 1) % 3;
          show("새 셔츠에 다른 색을 겹쳐 보세요.");
        },
      ],
      [
        dried ? "다시 물들이기" : "셔츠 말리기",
        () => {
          if (dried) {
            clear();
            show("무지개를 훑어서 셔츠에 색을 묻혀 보세요.");
          } else if (stainsCount || frames.some((f) => f.t > 0)) {
            dried = true;
            dryAge = 0;
            show("옷자락에서 작은 무지개가 피었어요.");
          } else show("무지개를 훑어 색을 먼저 묻혀 주세요.");
        },
      ],
    ]);
  }
  function drip(p) {
    const r = Math.hypot(p.x, p.y - 0.28);
    if (p.y < 0.22 || r < 0.92 || r > 1.73 || dried || (last && at(p, last.x, last.y, 0.135)))
      return;
    const c = clamp(Math.round((1.58 - r) / 0.25), 0, 2);
    const col = clamp(Math.floor((p.x + 0.9) * 2.22), 0, 3);
    const previous = last ?? p;
    const pace =
      Math.hypot(p.x - previous.x, p.y - previous.y) /
      Math.max(0.016, (p.time ?? 0) - (previous.time ?? 0));
    const row = pace > 3.7 ? 2 : pace > 1.5 ? 1 : 0;
    const entry = frames[frame % frames.length];
    Object.assign(entry, { t: 1, x: p.x, y: p.y, c, target: row * 4 + col });
    setMaterial(drops[frame % frames.length], colors[c]);
    frame++;
    last = p;
    timer = 0.7;
    aim = col;
    if (frame === 1) show("색물이 떨어져요. 같은 자리에 다른 색도 겹쳐 보세요.");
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
      if (dried) dryAge = Math.min(1, dryAge + dt * 1.8);
      stains.forEach((m, i) => {
        const d = dye[i];
        d.wet = Math.max(0, d.wet - dt * 1.1);
        m.visible = d.layers > 0;
        m.scale.set(0.64 + Math.min(d.layers, 4) * 0.087 + d.wet * 0.22, 0.61 + d.wet * 0.39, 0.9);
      });
      mini.forEach((m, i) => {
        m.visible = dried && dryAge > 0.22;
        m.position.set((aim - 1.5) * 0.35, -1.59 + Math.sin(t * 2.4) * 0.06 + i * 0.012, 0.55);
        m.scale.setScalar(0.35 * dryAge);
      });
      drops.forEach((m, i) => {
        const f = frames[i];
        const wasFalling = f.t > 0;
        f.t = Math.max(0, f.t - dt * 1.8);
        const stain = stains[f.target];
        m.visible = f.t > 0;
        m.position.x = mix(f.x, stain.position.x, 1 - f.t);
        m.position.y = mix(f.y, tee.position.y + stain.position.y, (1 - f.t) ** 2);
        if (wasFalling && !m.visible) {
          const d = dye[f.target];
          if (!d.layers) stainsCount++;
          d.ink.lerp(new T.Color(colors[f.c]), d.layers ? 0.43 : 0.76);
          d.layers++;
          d.wet = 1;
          stain.material.color.copy(d.ink);
        }
      });
      tee.position.x = damp(tee.position.x, (aim - 1.5) * timer * 0.041, dt);
    },
  };
}

function snowfallDesk(ctx) {
  ctx.hint?.(-1.71, 0.45, 1.71, 1.07);
  background(ctx, "#cde4f4");
  ctx.box(0, -1.78, -0.83, 5.46, 1.6, 0.42, "#e3b68e", 0.23);
  const train = ctx.toy(20, 0.01, -1.66, 1.15, 0.47);
  const lead = ctx.rod([0, 0, 0], [0.58, 0.3, 0], 0.076, gold);
  const eraser = ctx.box(0, 0, 0.8, 0.37, 0.18, 0.145, rose, 0.066);
  const cargo = many(7, (i) => ctx.sphere(0, 0, 0.81, 0.11 + (i % 3) * 0.018, 0.071, 0.093, white));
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
  let lastSegment = 0,
    stroke = 0,
    caught = 0,
    cursoryX = 0;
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
    caught = 0;
    lastSegment = 0;
    last = null;
    for (const f of falling) f.t = 0;
    show();
  }
  function sample() {
    points.length = 0;
    for (let i = 0; i < 19; i++) {
      const x = (i - 9) * 0.222;
      points.push({
        x,
        y: 1.57 - Math.abs(x) * 0.49,
        covered: true,
        stroke,
        age: 0,
      });
    }
    show("지붕에 눈이 쌓여요. 지우개로 한쪽을 지워 보세요.");
  }
  function point(p) {
    if (p.y < -0.84 || p.y > 2.4 || Math.abs(p.x) > 2.48) return;
    if (last && at(p, last.x, last.y, 0.14)) return;
    if (erasing) {
      let erased = false;
      points.forEach((q, i) => {
        const radius = last
          ? clamp(0.22 + Math.hypot(p.x - last.x, p.y - last.y) * 0.32, 0.22, 0.42)
          : 0.24;
        if (!q.covered || !at(p, q.x, q.y, radius)) return;
        q.covered = false;
        Object.assign(falling[flakeCount++ % falling.length], {
          t: 1,
          x: q.x,
          y: q.y,
        });
        lastSegment = i;
        erased = true;
      });
      if (erased && !loaded) {
        loaded = true;
        show("눈이 떨어졌어요. 기차가 받아 갈 거예요.");
      }
    } else if (points.length < line.length) {
      if (last && points.length < line.length - 1 && !at(p, last.x, last.y, 0.39))
        points.push({
          x: mix(last.x, p.x, 0.5),
          y: mix(last.y, p.y, 0.5),
          covered: true,
          stroke,
          age: 0,
        });
      points.push({ x: p.x, y: p.y, covered: true, stroke, age: 0 });
    }
    lead.position.set(p.x, p.y, 0.8);
    eraser.position.set(p.x, p.y, 0.85);
    cursoryX = last ? clamp((p.x - last.x) * 2, -0.72, 0.72) : 0;
    last = p;
  }
  show();
  return {
    down(p) {
      drawing = p.y > -0.86;
      paint = false;
      last = null;
      if (drawing && !erasing) stroke++;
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
        m.visible = Boolean(a?.covered && b?.covered && a.stroke === b.stroke);
        if (!m.visible) return;
        m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0.27);
        m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
        m.scale.x = Math.hypot(b.x - a.x, b.y - a.y) + 0.04;
      });
      piles.forEach((m, i) => {
        const p = points[i];
        const near = [points[i + 1], points[i - 1]].find(
          (q) => q?.covered && q.stroke === p?.stroke,
        );
        m.visible = Boolean(p?.covered && near);
        if (!m.visible) return;
        p.age = Math.min(2, p.age + dt);
        const slope = Math.abs((p.y - near.y) / Math.max(0.1, Math.abs(p.x - near.x)));
        const slide = clamp((slope - 0.8) * 0.13, 0, 0.23) * (0.6 + 0.4 * Math.sin(t * 4 + i));
        const bank = points[i - 1]?.y > p.y && points[i + 1]?.y > p.y ? 0.39 : 0;
        m.scale.y = (0.39 + bank + 0.57 * (1 - clamp(slope / 2.1))) * clamp(p.age * 0.92, 0.12, 1);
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
        const fallingNow = f.t > 0;
        f.t = Math.max(0, f.t - dt * 0.92);
        if (fallingNow && f.t === 0) caught++;
        m.visible = f.t > 0;
        m.position.x = mix(train.position.x, f.x, f.t);
        m.position.y = mix(-1.21, f.y, 1 - (1 - f.t) ** 2);
      });
      cargo.forEach((m, i) => {
        m.visible = i < caught;
        m.position.set(
          train.position.x + 0.34 + ((i % 3) - 1) * 0.13,
          -1.3 + Math.floor(i / 3) * 0.085,
          0.81,
        );
      });
      lead.visible = drawing && !erasing;
      eraser.visible = drawing && erasing;
      eraser.rotation.z = damp(eraser.rotation.z, cursoryX, dt, 10);
      sparkling(stars, t, train.position.x, -1.21, loaded ? 0.68 : 0);
    },
  };
}

function windShop(ctx) {
  ctx.hint?.(-1.79, -0.53, 1.05, 0.05);
  background(ctx, "#d8eed2");
  ctx.box(0, -1.94, -0.8, 5.43, 1.39, 0.22, "#b7d6a2", 0.18);
  const bottle = ctx.toy(21, 0.04, -0.64, 0.99, 0.46);
  const cork = ctx.box(0.055, 0.085, 0.77, 0.43, 0.15, 0.13, gold, 0.059);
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
    prevX = 0,
    travelDir = 1,
    spin = 0,
    capAge = 0;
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
    capAge = 0;
    spin = 0;
    travelDir = 1;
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
    capAge = 1;
    show("병에 바람을 담았어요. 병을 다시 눌러 민들레에 열어 주세요.");
  }
  function blow() {
    released = Math.max(2, Math.round(stored * seeds.length));
    age = 0;
    stored = 0;
    capAge = 0;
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
      const delta = p.x - prevX;
      if (Math.abs(delta) > 0.016) travelDir = Math.sign(delta);
      fanWind(Math.abs(delta) * 0.62);
      spin = clamp(spin + delta * 7, -7, 7);
      fan.rotation.z = clamp(-p.x - 0.96, -0.69, 0.69);
      prevX = p.x;
    },
    up() {
      held = false;
    },
    tick(dt, t) {
      if (!held) fan.rotation.z = damp(fan.rotation.z, Math.sin(t * 9) * gust * 0.32, dt);
      spin = damp(spin, 0, dt, 3.15);
      vane.rotation.y += dt * (travelDir * (0.2 + gust * 4.2) + spin);
      cork.scale.setScalar(damp(cork.scale.x, stored ? 1 : 0.001, dt, 13));
      cork.position.y = 0.23 + (stored ? Math.sin(t * 5) * 0.031 : capAge * 0.1);
      clothes.forEach((m, i) => {
        m.rotation.z =
          Math.sin(t * (2 + gust * 9) + i * 0.56) * (0.1 + 0.42 * gust) + travelDir * gust * 0.31;
      });
      bottle.rotation.z = Math.sin(t * 4) * stored * 0.13;
      bottle.position.x = damp(bottle.position.x, stored ? 0.65 : 0.04, dt, 6);
      cork.position.x = bottle.position.x + 0.037;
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
  ctx.hint?.(1.93, -1.56, 0, 2.08);
  background(ctx, "#e1d8ec");
  ctx.box(-0.39, 0, -0.66, 3.55, 4.75, 0.25, "#a79abd", 0.21);
  ctx.box(-0.39, 0, -0.43, 2.8, 4.55, 0.15, navy, 0.13);
  const floors = [-1.56, -0.59, 1.62];
  floors.forEach((y, i) => {
    ctx.box(-0.4, y, -0.31, 2.65, 0.79, 0.13, ["#766f9a", "#7d76a7", "#8c86b4"][i], 0.084);
    ctx.box(-0.4, y - 0.36, -0.2, 2.66, 0.105, 0.14, lavender, 0.034);
    const badge = ctx.group(-1.45, y + 0.26, -0.16);
    badge.add(ctx.box(0, 0, 0, 0.36, 0.201, 0.095, cream, 0.035));
    for (let dot = 0; dot <= i; dot++)
      badge.add(ctx.sphere((dot - i / 2) * 0.084, 0, 0.062, 0.028, 0.028, 0.018, ink));
  });
  const postal = ctx.group(-0.39, 0.51, -0.18);
  postal.add(ctx.box(0, 0, 0, 2.51, 1.04, 0.098, cream, 0.101));
  postal.add(ctx.box(0, 0.26, 0.067, 2.28, 0.35, 0.085, blue, 0.042));
  for (let i = 0; i < 9; i++)
    postal.add(
      ctx.box((i - 4) * 0.245, 0.22, 0.118, 0.195, 0.27, 0.053, i % 2 ? cream : blue, 0.025),
    );
  const doors = both.map((sign) =>
    ctx.box(-0.39 + sign * 0.68, 0.51, -0.016, 1.31, 1.03, 0.14, ink, 0.054),
  );
  const detent = ctx.box(1.93, 0.51, 0.071, 0.36, 0.122, 0.109, blue, 0.046);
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
    mail = 0,
    grabOffset = 0,
    direction = 0;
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
      held = at(p, grip.position.x, grip.position.y, 0.66);
      if (held) grabOffset = grip.position.y - p.y;
      if (mail === 1 && at(p, letter.position.x, letter.position.y, 0.66)) {
        mail = 2;
        show();
      }
    },
    move(p) {
      if (held) {
        const next = clamp(p.y + grabOffset, -1.63, 1.67);
        direction = clamp((next - level) * 3, -0.86, 0.86);
        level = next;
      }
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
      if (held && mail !== 1) {
        const stops = mail === 2 ? [...floors, 0.52] : floors;
        const stop = stops.reduce((best, y) =>
          Math.abs(y - level) < Math.abs(best - level) ? y : best,
        );
        if (Math.abs(level - stop) < 0.4) level = stop;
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
      const open = mail === 1 || (mail === 2 && Math.abs(car.position.y - 0.52) < 0.46);
      postal.visible = open;
      doors.forEach((m, i) => {
        const sign = i ? 1 : -1;
        m.position.x = damp(m.position.x, -0.39 + sign * (open ? 1.24 : 0.68), dt, 8);
        m.scale.x = damp(m.scale.x, open ? 0.35 : 1, dt, 8);
      });
      detent.scale.x = 1 + 0.2 * Math.sin(t * 3) * (mail === 0);
      car.rotation.z = damp(car.rotation.z, direction * 0.07, dt, 8);
      direction = damp(direction, 0, dt, 5);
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
  ctx.hint?.(-1.44, -0.66, 0.06, 1.63);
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
  const targets = many(5, () => ({ x: 1.32, y: 0 }));
  const landing = ctx.sphere(1.32, 0, 0.04, 0.55, 0.154, 0.054, sky);
  const herd = both.map((_, i) => ctx.toy(23, -1.45 + i * 2.78, 1.5, 0.68, 0.65));
  const stars = sparkles(ctx, 5);
  let held = -1,
    patched = -1,
    jumped = false,
    journey = 0,
    input = { x: 0, y: 0 },
    offset = { x: 0, y: 0 };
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
  function put(i, state, p) {
    if (state === 2) {
      const spots = many(3, (j) => 0.79 - j * 0.62);
      const free = spots.filter(
        (y) => !targets.some((t, index) => phase[index] === 2 && index !== i && t.y === y),
      );
      const closest = free.reduce(
        (best, y) => (Math.abs(y - (p?.y ?? 0)) < Math.abs(best - (p?.y ?? 0)) ? y : best),
        free[0] ?? 0,
      );
      targets[i] = { x: clamp(p?.x ?? 1.33, 0.77, 1.95), y: closest };
    }
    if (state === 1 && patched >= 0) phase[patched] = 0;
    if (patched === i && state !== 1) patched = -1;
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
          !jumped &&
          Math.abs(m.position.y - p.y) < (phase[i] === 0 ? 0.21 : 0.19) &&
          Math.abs(m.position.x - p.x) < (phase[i] === 0 ? 1.07 : 0.55),
      );
      input = p;
      if (held >= 0)
        offset = {
          x: stripes[held].position.x - p.x,
          y: stripes[held].position.y - p.y,
        };
    },
    move(p) {
      if (held >= 0) input = { x: p.x + offset.x, y: p.y + offset.y };
    },
    up(p) {
      if (held < 0) return;
      if (p.x > 0.32 && p.y < 1.42 && p.y > -1.64) put(held, 2, p);
      else if (at(p, herd[0].position.x, herd[0].position.y, 0.9)) put(held, 1, p);
      held = -1;
    },
    tick(dt, t) {
      if (jumped) journey = Math.min(journey + dt * 0.38, 1);
      ripples.forEach((m, i) => {
        m.scale.x = 0.99 + 0.22 * Math.sin(t * 3 + i);
      });
      const steps = targets.filter((_, i) => phase[i] === 2).sort((a, b) => b.y - a.y);
      landing.visible = held >= 0 && input.x > 0.32 && input.y < 1.42 && input.y > -1.64;
      if (landing.visible) {
        landing.position.x = clamp(input.x, 0.77, 1.95);
        landing.position.y = input.y;
      }
      stripes.forEach((m, i) => {
        const parked = phase[i] === 2,
          patch = phase[i] === 1;
        m.position.set(
          i === held ? input.x : parked ? targets[i].x : patch ? herd[0].position.x - 0.02 : -1.44,
          i === held
            ? input.y
            : parked
              ? targets[i].y
              : patch
                ? herd[0].position.y - 0.088
                : -1.7 + i * 0.52,
          i === held ? 1.58 : patch ? 1.35 : 0.14,
        );
        m.scale.x = parked ? 0.6 : patch ? 0.43 : 1;
        m.rotation.z = patch ? 0.32 : parked ? 0.11 * Math.sin(i) : 0;
      });
      herd.forEach((m, i) => {
        const route = [
          { x: i ? 1.31 : -1.48, y: 1.44 },
          ...steps,
          { x: 1.33 + i * 0.24, y: -1.73 },
        ];
        const p = clamp(journey * (i ? 1.08 : 1.22) - (i ? 0.08 : 0)) * (route.length - 1);
        const step = Math.min(route.length - 2, Math.floor(p));
        const f = p - step;
        m.position.x = jumped
          ? mix(route[step].x, route[step + 1].x, f)
          : -1.48 + i * 2.79 + Math.sin(t * 1.4 + i) * 0.16;
        m.position.y = jumped
          ? mix(route[step].y, route[step + 1].y, f) + 0.34 * Math.sin(Math.PI * f)
          : 1.42 + 0.12 * Math.abs(Math.sin(t * 3 + i));
        m.rotation.y = Math.sin(t * 3) * 0.15;
      });
      sparkling(stars, t, herd[0].position.x, herd[0].position.y, jumped ? 0.7 : 0);
    },
  };
}

function foldingTown(ctx) {
  ctx.hint?.(-2.12, 0.29, 1.55, 0);
  background(ctx, "#f0e2c7");
  for (const [x, y] of [
    [-2.02, 1.59],
    [1.83, 1.56],
    [-2.15, -1.73],
    [1.9, -1.79],
  ]) {
    ctx.sphere(x, y, -0.37, 0.31, 0.168, 0.079, mint);
    ctx.sphere(x + 0.13, y + 0.12, -0.33, 0.17, 0.15, 0.077, leaf);
  }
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
  const handoff = ctx.group(0, 0, 0.63);
  handoff.add(bread, bunch);
  const source = new T.Vector3(),
    target = new T.Vector3();
  const sparks = sparkles(ctx, 7);
  let folded = 0,
    progress = 0,
    held = null,
    transfer = 0,
    tab = 0,
    delivery = 0,
    side = 1;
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
            delivery = 0;
            held = null;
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
      delivery = 0;
    }
    folded = value;
    show();
  }
  show();
  return {
    down(p) {
      if (Math.abs(p.y) < 1.62 && (folded > 0.5 || Math.abs(p.x) > 0.61)) {
        held = p;
        side = Math.sign(p.x) || 1;
      }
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
        const sign = i ? 1 : -1;
        const weight = held && sign !== side ? 0.58 : 1;
        p.rotation.y = damp(p.rotation.y, -sign * progress * 1.87 * weight, dt, 20);
      });
      delivery = clamp(delivery + dt * (progress > 0.55 ? 2.4 : 1.5));
      const gifts = [
        [bakery, home, bread],
        [florist, other, bunch],
      ];
      gifts.forEach(([from, to, gift], i) => {
        const phase = tab === i ? delivery : 1;
        from.localToWorld(source.set(0.23, 0.12, 0.25));
        to.localToWorld(target.set(0.24, 0.12, 0.28));
        gift.position.copy(source.lerp(target, phase));
        gift.position.y += Math.sin(phase * Math.PI) * 0.31;
        gift.visible = transfer > i;
      });
      bakery.rotation.z = Math.sin(t * 4) * (folded > 0.5 ? 0.04 : 0);
      florist.rotation.z = Math.sin(t * 4 + 1) * (folded > 0.5 ? 0.04 : 0);
      bread.rotation.z = (1 - delivery) * 0.43 * Math.sin(t * 8);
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
  ctx.hint?.(-1.83, 1.08);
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
  const grate = ctx.sphere(0.12, -1.455, 0.22, 0.375, 0.13, 0.067, ink);
  for (const x of [-0.14, 0, 0.14])
    ctx.box(0.12 + x, -1.455, 0.287, 0.023, 0.117, 0.041, navy, 0.01);
  const bus = ctx.group(-1.52, -1.62, 0.53);
  bus.add(ctx.box(0, 0, 0, 1.44, 0.73, 0.4, "#ffa65c", 0.143));
  for (let i = 0; i < 3; i++)
    bus.add(ctx.box((i - 1) * 0.37, 0.077, 0.225, 0.28, 0.245, 0.074, sky, 0.04));
  for (const sign of both) bus.add(ctx.sphere(sign * 0.46, -0.28, 0.18, 0.132, 0.132, 0.078, ink));
  const wheels = bus.children.slice(-2);
  const headlights = both.map((sign) => {
    const m = ctx.sphere(sign * 0.6, -0.108, 0.245, 0.076, 0.062, 0.054, cream);
    bus.add(m);
    return m;
  });
  const stars = sparkles(ctx, 5, cream);
  let exited = false,
    departing = 0,
    late = false,
    busCountdown = 0;
  function show(text) {
    const available = lit
      .map((s, i) => (s.off ? null : [names[i], () => close(i)]))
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
      if (index >= 0 && index < 3 && at(p, (index - 1) * 1.83, 1.08, 0.78)) close(index);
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
      wheels.forEach((m) => {
        m.rotation.z = departing * 22;
      });
      headlights.forEach((m, i) => {
        m.scale.setScalar(0.9 + (departing > 0 ? 0.3 : 0.12) * Math.sin(t * 7 + i));
      });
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
        if (i === 1) m.scale.z = 0.36 * (1 + Math.sin(p * Math.PI) * 0.2);
        if (i === 1 && p > 0.69) m.position.z = mix(1.1, 0.07, clamp((p - 0.69) * 3.24));
        m.rotation.z = s.off && p < 1 ? Math.sin(t * 17) * 0.21 : 0;
      });
      const diving = lit[1].departure > 0.35 && lit[1].departure < 1.04;
      grate.position.y = damp(grate.position.y, diving ? -1.14 : -1.455, dt, 14);
      grate.rotation.x = damp(grate.rotation.x, diving ? 0.78 : 0, dt, 16);
      manhole.scale.y = 1 + (diving ? 0.12 : 0) * Math.sin(t * 8);
      sparkling(stars, t, bus.position.x, -1.39, departing > 0 && !exited ? 0.68 : 0);
    },
  };
}

function lostAndFound(ctx) {
  ctx.hint?.(-1.96, -1.76, 1.8, 0);
  background(ctx, "#e4d6e7");
  ctx.box(0, -1.12, -0.89, 5.43, 2.52, 0.23, "#c0aec4", 0.19);
  ctx.box(0, -0.99, -0.67, 4.8, 1.67, 0.19, "#776985", 0.2);
  const sofa = ctx.toy(26, 0, 1.17, 1.96, 0.38);
  const lamp = ctx.group(-1.96, -1.77, 1.08);
  lamp.add(ctx.box(0, -0.255, 0, 0.3, 0.48, 0.25, ink, 0.093));
  lamp.add(ctx.box(0, 0.06, 0, 0.455, 0.25, 0.29, gold, 0.072));
  const beamMesh = new T.Mesh(
    ctx.own(new T.ConeGeometry(0.67, 1.52, 26, 1, true)),
    ctx.own(
      new T.MeshBasicMaterial({
        color: "#ffeac0",
        transparent: true,
        opacity: 0.29,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    ),
  );
  beamMesh.position.set(0, 0.925, -0.024);
  beamMesh.rotation.z = Math.PI;
  lamp.add(beamMesh);
  const spots = [
    [-0.83, -0.83],
    [0.0, -1.03],
    [0.89, -0.71],
  ];
  const valuables = spots.map(([x, y], i) => {
    const g = ctx.group(x, y, 0.55);
    g.add(ctx.sphere(0, 0, 0, 0.157, 0.124, 0.07, i === 0 ? gold : lavender));
    if (i)
      for (const side of both) g.add(ctx.sphere(side * 0.039, 0, 0.061, 0.018, 0.019, 0.016, ink));
    else g.add(ctx.box(0, 0, 0.068, 0.026, 0.118, 0.021, cream, 0.01));
    return g;
  });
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
    pinsAge = 0,
    aim = 0,
    throwSpeed = 1,
    lastBall = null;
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
    show("소파 밑 볼링장으로 구슬이 굴러가요.");
  }
  function reset() {
    light = true;
    first = false;
    away = false;
    furnished = false;
    launched = false;
    pinsAge = 0;
    aim = 0;
    throwSpeed = 1;
    lastBall = null;
    ball.position.set(1.98, -1.91, 1.03);
    lamp.position.set(-1.96, -1.77, 1.08);
    show("손전등을 소파 아래로 옮겨 보세요.");
  }
  reset();
  return {
    down(p) {
      if (furnished && !launched && at(p, ball.position.x, ball.position.y, 0.43)) {
        held = "ball";
        lastBall = p;
      } else if (at(p, lamp.position.x, lamp.position.y, 0.77)) held = "flashlight";
    },
    move(p) {
      if (held === "ball") {
        ball.position.x = clamp(p.x, -2.43, 2.43);
        ball.position.y = clamp(p.y, -2.21, -0.43);
        const dt = Math.max(0.016, (p.time ?? 0) - (lastBall.time ?? 0));
        throwSpeed = clamp(((p.y - lastBall.y) / dt) * 0.26, 0.65, 1.85);
        lastBall = p;
      }
      if (held === "flashlight") {
        lamp.rotation.z = clamp((lamp.position.x - p.x) * 0.92, -0.39, 0.39);
        lamp.position.x = clamp(p.x, -2.25, 2.25);
        investigate();
      }
    },
    up(p) {
      if (held === "ball" && p.y > -1.65 && Math.abs(p.x) < 1.4) {
        aim = clamp(p.x, -0.64, 0.64);
        launch();
      } else if (held === "ball") ball.position.set(1.98, -1.91, 1.03);
      held = null;
    },
    tick(dt, t) {
      beamMesh.visible = light;
      lamp.rotation.z = damp(lamp.rotation.z, 0, dt, 8);
      sofa.rotation.y = 0.034 * Math.sin(t * 1.7);
      if (launched) {
        const before = pinsAge;
        pinsAge = Math.min(1.4, pinsAge + dt * throwSpeed);
        ball.position.x = damp(ball.position.x, aim, dt, 4 * throwSpeed);
        ball.position.y = damp(ball.position.y, -0.9, dt, 4.5 * throwSpeed);
        if (before < 0.38 && pinsAge >= 0.38)
          show("구슬이 핀을 쓰러뜨렸어요. 소파 밑에 볼링장이 있었네요.");
      }
      pins.forEach((m, i) => {
        m.visible = launched;
        const contact = clamp((pinsAge - 0.25 - Math.abs(aim - m.position.x) * 0.32) * 2.7);
        m.rotation.z = contact * Math.sign(m.position.x - aim || 1) * (0.87 + throwSpeed * 0.26);
        m.position.y =
          -0.69 - Math.floor(i / 3) * 0.21 + clamp(pinsAge) * 0.18 * Math.sin(pinsAge * 3 + i);
      });
      spots.forEach(([x], i) => {
        const bright = clamp(1.23 - Math.abs(lamp.position.x - x) * 0.94);
        const visible = light && bright > 0.03;
        valuables[i].scale.setScalar(damp(valuables[i].scale.x, 0.72 + bright * 0.28, dt));
        furniture[i].scale.setScalar(damp(furniture[i].scale.x, 0.49 + bright * 0.51, dt));
        valuables[i].visible = visible && !furnished && !launched;
        furniture[i].visible = visible && furnished && !launched;
      });
      sparkling(stars, t, 0.02, -1.04, launched ? 0.61 : 0);
    },
  };
}

function stampShop(ctx) {
  ctx.hint?.(-0.78, 0.23);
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
    const fancy = ctx.group(x, -1.87, 0.57);
    fancy.add(ctx.box(0, -0.13, 0, 0.7, 0.194, 0.31, color, 0.062));
    fancy.add(ctx.box(0, -0.251, 0, 0.7, 0.09, 0.31, ink, 0.035));
    fancy.add(ctx.sphere(0, 0.13, 0, 0.167, 0.228, 0.154, color));
    fancy.add(ctx.sphere(0, 0.29, 0, 0.224, 0.154, 0.183, color));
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
    lift = 0;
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
    lift = 0;
    lastAt = null;
    show();
  }
  function stamp(x, y, force = 1) {
    const neighbor = marks.find(
      (m) => m.k === choice && m.k === 1 && at({ x, y }, m.g.position.x, m.g.position.y, 0.65),
    );
    if (neighbor)
      path = {
        x: neighbor.g.position.x,
        y: neighbor.g.position.y,
        toX: x,
        toY: y,
      };
    const moonFirst = marks.some((m) => m.k === 0);
    const houseFirst = marks.find((m) => m.k === 2);
    active = marks[sequence++ % marks.length];
    active.g.position.set(clamp(x, -2.2, 2.2), clamp(y, -1.12, 1.87), 0.53);
    active.k = choice;
    active.animate = force;
    lift = force;
    if (choice === 0 && houseFirst) {
      active.g.position.x = clamp(houseFirst.g.position.x + 0.16, -2.17, 2.17);
      active.g.position.y = clamp(houseFirst.g.position.y + 0.63, -0.9, 1.92);
      show("집 지붕 위로 달이 떠올랐어요.");
    } else if (choice === 2 && moonFirst) {
      setMaterial(active.window, gold);
      show("달빛이 드니 집 창문에 불이 켜졌어요.");
    } else {
      if (choice === 2) setMaterial(active.window, ink);
      show(
        path && choice === 1
          ? "나무 사이에 작은 오솔길이 생겼어요."
          : [
              "달이 떴어요. 집 도장도 찍어 볼까요?",
              "나무가 자랐어요. 옆에 한 그루 더 찍어 봐요.",
              "집을 지었어요. 하늘에 달을 띄워 볼까요?",
            ][choice],
      );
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
        const speed =
          Math.hypot(p.x - lastAt.x, p.y - lastAt.y) /
          Math.max(0.016, (p.time ?? 0) - (lastAt.time ?? 0));
        stamp(p.x, p.y, clamp(1.18 - speed * 0.07, 0.43, 1));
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
      lift = Math.max(0, lift - dt * 3.4);
      stamps.forEach(({ fancy, badge }, i) => {
        fancy.position.y = damp(fancy.position.y, i === choice ? -1.72 + lift * 0.23 : -1.91, dt);
        fancy.scale.y = damp(fancy.scale.y, i === choice ? 1 - lift * 0.23 : 1, dt, 18);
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
  ctx.hint?.(-1.47, -0.058, 2.63, 0);
  background(ctx, "#f4ded2");
  ctx.box(0, -1.33, -0.69, 5.42, 2.44, 0.19, "#e9bb9c", 0.2);
  const parcel = ctx.box(0, -1.04, 0.27, 3.27, 1.83, 1.11, "#dba46e", 0.167);
  ctx.box(0, -0.54, -0.27, 3.08, 0.96, 0.16, "#bd855a", 0.085);
  ctx.box(0, -0.89, 0.48, 3.05, 0.79, 0.33, "#c18c62", 0.11);
  ctx.box(-1.33, -0.89, 0.68, 0.2, 1.6, 0.43, "#e9bc91", 0.071);
  ctx.box(1.33, -0.89, 0.68, 0.2, 1.6, 0.43, "#e9bc91", 0.071);
  const lid = ctx.box(0, -0.182, 0.34, 3.32, 0.58, 0.66, "#e9bc91", 0.115);
  lid.rotation.x = -0.22;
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
  const ribbon = many(9, (i) => ctx.box(0, 0, 1.08 + i * 0.011, 0.176, 0.19, 0.052, cream, 0.029));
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
  const pajama = ctx.group(0, -0.38, 0.22);
  pajama.add(ctx.sphere(0, -0.173, 0, 0.45, 0.365, 0.185, sky));
  for (const sign of both) {
    pajama.add(ctx.sphere(sign * 0.35, -0.15, 0.032, 0.182, 0.118, 0.12, blue));
    pajama.add(ctx.sphere(sign * 0.51, -0.08, 0.041, 0.094, 0.091, 0.087, cream));
  }
  for (const [x, y] of [
    [0, -0.06],
    [-0.13, -0.23],
    [0.13, -0.29],
  ])
    pajama.add(ctx.star(x, y, 0.147, 0.063, cream));
  sleeper.add(pajama);
  const cannon = ctx.box(0.57, -0.53, 0.89, 0.17, 0.54, 0.14, coral, 0.057);
  cannon.rotation.z = -0.43;
  const confetti = many(20, (i) =>
    ctx.box(0, 0, 1.27, 0.126, 0.067, 0.04, [blue, rose, gold, mint][i % 4], 0.02),
  );
  const zzz = sparkles(ctx, 4, cream);
  let peel = 0,
    touched = null,
    mode = 0,
    passed = 0,
    t0 = 0,
    dragOrigin = 0,
    elapsed = 0,
    peelAt = 0,
    paused = false;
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
    paused = false;
    touched = null;
    mode = 0;
    passed = 0;
    show();
  }
  reset();
  return {
    down(p) {
      if (peel < 1 && at(p, -1.47 + peel * 2.96, -0.058, 0.6)) {
        touched = p;
        t0 = p.time ?? elapsed;
        peelAt = elapsed;
        dragOrigin = peel;
      }
    },
    move(p) {
      if (!touched) return;
      const next = clamp(dragOrigin + (p.x - touched.x) / 2.6, dragOrigin, 1);
      if (next > peel + 0.006) peelAt = elapsed;
      peel = next;
      if (peel >= 1) finish(!paused && (p.time ?? elapsed) - t0 < 0.53);
    },
    up(p) {
      if (!touched) return;
      const speed = (p.x - touched.x) / Math.max(0.015, (p.time ?? elapsed) - t0);
      if (peel > 0.84) finish(!paused && speed > 4.8);
      else if (peel > 0.14) {
        paused = true;
        mode = 1;
        show();
      }
      touched = null;
    },
    tick(dt, t) {
      elapsed = t;
      if (mode >= 2) passed += dt;
      if (touched && mode === 0 && peel > 0.18 && elapsed - peelAt > 0.32) {
        paused = true;
        mode = 1;
        show();
      }
      flaps.forEach((g, i) => {
        g.rotation.z = damp(g.rotation.z, (i ? -1 : 1) * peel * 1.2, dt, 12);
        g.rotation.x = damp(g.rotation.x, 0.29 + peel * 0.87, dt, 12);
      });
      lid.scale.y = damp(lid.scale.y, 1 - peel * 0.79, dt, 10);
      lid.position.y = damp(lid.position.y, -0.182 - peel * 0.26, dt, 10);
      seam.scale.x = 1 - 0.63 * peel;
      parcel.rotation.z = mode === 3 ? Math.sin(passed * 23) * Math.max(0, 1 - passed) * 0.045 : 0;
      pull.position.x = -1.47 + peel * 2.96;
      pull.visible = peel < 1;
      strips.forEach((m, i) => {
        m.visible = i >= peel * strips.length;
      });
      ribbon.forEach((m, i) => {
        const f = (i + 1) / ribbon.length;
        m.visible = peel > f * 0.63 && peel < 1;
        m.position.x = pull.position.x - f * (0.46 + peel * 0.87);
        m.position.y = -0.035 + Math.sin(f * Math.PI) * 0.36 + Math.sin(t * 11 + i) * 0.023;
        m.rotation.z = Math.cos(f * Math.PI) * 0.46;
      });
      cannon.visible = mode === 3;
      pajama.visible = mode === 3;
      sleeper.visible = mode > 0;
      sleeper.position.y = damp(
        sleeper.position.y,
        mode === 1
          ? 0.095
          : mode === 3
            ? 0.64 + Math.abs(Math.sin(passed * 10)) * 0.31 * Math.max(0, 1 - passed)
            : 0.34 + 0.025 * Math.sin(t * 3),
        dt,
      );
      eyes[0].scale.y = damp(eyes[0].scale.y, mode === 3 ? 3.1 : 1, dt, 17);
      eyes[1].scale.y = damp(eyes[1].scale.y, mode === 1 || mode === 3 ? 3.1 : 1, dt, 17);
      confetti.forEach((m, i) => {
        const a = i * 2.39996,
          age = passed * 0.89;
        m.visible = mode === 3 && age < 1.67;
        m.position.set(
          0.58 + Math.cos(a) * (0.12 + age) * (1.31 + (i % 5) * 0.14),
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
  ctx.hint?.(0.51, 1.94);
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
  const shutter = ctx.box(0.515, 0.492, 0.023, 0.26, 0.116, 0.24, gold, 0.048);
  camera.add(shutter);
  const flash = ctx.sphere(0.57, 0.285, 0.27, 0.124, 0.072, 0.079, white);
  camera.add(flash);
  const photo = [-1.29, 1.29].map((x, i) => {
    const g = ctx.group(x, -0.55, 0.66);
    g.add(ctx.box(0, 0, 0, 1.42, 1.65, 0.166, white, 0.089));
    const image = ctx.box(0, 0.11, 0.094, 1.2, 1.17, 0.101, i ? sky : blue, 0.057);
    g.add(image);
    g.add(ctx.sphere(-0.28, -0.208, 0.155, 0.264, 0.125, 0.035, mint));
    return { g, image, x, i };
  });
  const corners = both.map((sign) =>
    ctx.rod([sign * 0.12, 0, 0], [sign * 0.28, 0, 0], 0.023, cream),
  );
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
    offset = { x: 0, y: 0 },
    flashAge = 0,
    cursor = null;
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
    flashAge = 1;
    if (shots === 0) {
      shots = 1;
      photo[0].g.position.set(-0.24, 0.89, 0.66);
      frog.position.set(-0.24, 0.89, 1.33);
      leap(-1);
      show("개구리가 인화지 밖으로 나왔어요. 빈 사진을 가까이 대 보세요.");
    } else if (shots === 1) {
      shots = 2;
      photo[1].g.position.set(0.35, 0.78, 0.66);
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
    cursor = null;
    flashAge = 0;
    frog.position.set(-0.83, -0.72, 0.66);
    photo.forEach((card) => card.g.position.set(card.x, -0.55, 0.66));
    show("카메라 셔터를 눌러 연못을 찍어 보세요.");
  }
  reset();
  return {
    down(p) {
      if (at(p, 0, 1.47, 0.91) || at(p, 0.51, 1.94, 0.4)) {
        take();
        return;
      }
      selected = photo.findIndex(
        (card, i) => i < shots && at(p, card.g.position.x, card.g.position.y, 0.87),
      );
      if (selected >= 0) {
        cursor = p;
        const q = photo[selected].g.position;
        offset = { x: p.x - q.x, y: p.y - q.y };
      }
    },
    move(p) {
      if (selected < 0) return;
      cursor = p;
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
        } else if (selected !== current) {
          leap(selected);
          show("개구리가 다른 사진으로 건너갔어요.");
        } else if (at(photo[0].g.position, photo[1].g.position.x, photo[1].g.position.y, 1.84))
          leap(1 - selected);
      }
      selected = -1;
      cursor = null;
    },
    tick(dt, t) {
      photo.forEach((p, i) => {
        p.g.visible = i < shots;
        p.g.rotation.z = selected === i ? 0.09 * Math.sin(t * 6) : i ? 0.12 : -0.11;
        setMaterial(p.image, current === i ? blue : sky);
        if (selected !== i && p.g.position.y > 0.43) {
          p.g.position.x = damp(p.g.position.x, p.x, dt, 7);
          p.g.position.y = damp(p.g.position.y, -0.55, dt, 7);
        }
      });
      flashAge = Math.max(0, flashAge - dt * 4.5);
      flash.scale.setScalar(1 + flashAge * 2.6);
      shutter.position.y = 0.492 - flashAge * 0.058;
      corners.forEach((m, i) => {
        m.visible = selected >= 0 && Boolean(cursor);
        if (m.visible) m.position.set(cursor.x + (i ? 0.76 : -0.76), cursor.y - 0.79, 1.5);
      });
      pond.scale.y = 1 + 0.04 * Math.sin(t * 2);
      frog.visible = true;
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
      frog.scale.setScalar(shots === 0 ? 0.77 : current >= 0 && jump === 0 ? 0.73 : 0.97);
      frog.scale.y *= jump > 0 ? 1 + Math.sin(Math.PI * jump) * 0.28 : 1 + Math.sin(t * 4) * 0.035;
      frog.position.z = shots === 0 ? 0.66 : 1.33;
      sparkling(stars, t, 0, 1.52, jump > 0.58 ? jump * 0.9 : 0);
    },
  };
}

function finalBite(ctx) {
  ctx.hint?.(-1.99, -0.59, 1.55, 0);
  background(ctx, "#f2d7cb");
  const plate = ctx.sphere(0, -0.48, -0.18, 2.13, 1.36, 0.27, rose);
  ctx.sphere(0, -0.47, 0.023, 1.97, 1.21, 0.19, white);
  const full = ctx.group(0, -0.37, 0.62);
  full.add(ctx.sphere(0, 0, 0, 0.67, 0.38, 0.305, cream));
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.136;
    const pleat = ctx.sphere(x, 0.25 - Math.abs(x) * 0.18, 0.047, 0.087, 0.133, 0.207, "#ffe3bd");
    pleat.rotation.z = -x * 0.65;
    full.add(pleat);
  }
  for (const sign of both) {
    full.add(ctx.sphere(sign * 0.186, 0.022, 0.285, 0.047, 0.058, 0.022, navy));
    full.add(ctx.sphere(sign * 0.319, -0.036, 0.274, 0.072, 0.041, 0.031, rose));
  }
  full.add(ctx.sphere(0, -0.045, 0.311, 0.098, 0.061, 0.031, navy));
  full.add(ctx.sphere(0, -0.072, 0.337, 0.055, 0.027, 0.016, rose));
  const halves = both.map((sign) => {
    const g = ctx.group(sign * 0.25, -0.38, 0.82);
    g.add(ctx.sphere(0, 0, 0, 0.57, 0.284, 0.288, cream));
    g.add(ctx.sphere(-sign * 0.24, -0.039, 0.116, 0.257, 0.196, 0.235, gold));
    for (let i = 0; i < 3; i++) {
      g.add(
        ctx.sphere(
          -sign * 0.21 + (i - 1) * 0.11,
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
    shared = 0,
    pull = 0,
    twist = 0;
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
      pull = 0;
      twist = 0;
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
      } else if (
        (phase === 2 && at(p, 0, -0.37, 0.86)) ||
        (phase === 3 && at(p, halves[1].position.x, halves[1].position.y, 0.72))
      ) {
        held = true;
        gesture = p;
      }
    },
    move(p) {
      if (!held) return;
      if (phase === 0) {
        pressure = clamp((p.x - gesture.x) * 0.91);
        if (pressure > 0.55) advance();
      } else if (phase === 2) {
        pull = clamp(Math.hypot(p.x - gesture.x, p.y - gesture.y) * 1.57);
        twist = clamp((p.y - gesture.y) * 0.68, -0.41, 0.41);
        if (pull > 0.9) advance();
      } else if (phase === 3) shared = clamp((p.x - 0.22) * 0.61);
    },
    up(p) {
      if (!held) return;
      if (phase === 1) advance();
      else if (phase === 2 && pull > 0.66) advance();
      else if (phase === 3 && shared > 0.52) advance();
      else if (phase === 3) shared = 0;
      held = false;
    },
    tick(dt, t) {
      full.visible = phase < 3;
      full.rotation.z = damp(full.rotation.z, phase === 1 ? Math.sin(t * 9) * 0.034 : twist, dt);
      full.scale.set(1 + pull * 0.28, 1 - pull * 0.15, 1);
      if (!held) {
        pull = damp(pull, 0, dt, 7);
        twist = damp(twist, 0, dt, 7);
      }
      halves.forEach((m, i) => {
        m.visible = phase >= 3;
        m.position.x = damp(m.position.x, i ? 0.59 + shared * 1.02 : -0.6, dt);
        m.position.y = damp(m.position.y, i ? -0.36 + shared * 0.34 : -0.35, dt);
        m.rotation.z = i ? -0.15 + shared * 0.34 : 0.15;
        m.rotation.y = i ? shared * 0.48 : -0.14;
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
