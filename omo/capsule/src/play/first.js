import * as T from "three";

const gold = 0xffbd20,
  rice = 0xfffbef,
  ink = 0x253457,
  red = 0xff3745,
  coral = 0xff8f86,
  pink = 0xffafd0,
  green = 0x51c383,
  mint = 0x9cebc8,
  sky = 0x9be1ff,
  blue = 0x377bff,
  wood = 0xcb7b51;
const { clamp, lerp } = T.MathUtils;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const ease = (a, b, dt, speed = 10) => lerp(a, b, 1 - Math.exp(-speed * dt));
const sides = [-1, 1];
const dist = (p, x, y) => Math.hypot(p.x - x, p.y - y);
function back(c, color) {
  c.box(0, 0, -1.8, 5.74, 5.6, 0.36, color, 0.18);
}
function face(c, g, y, z) {
  for (const s of sides) {
    g.add(
      c.sphere(0.22 * s, y, z, 0.055, 0.08, 0.06, ink),
      c.sphere(0.35 * s, y - 0.11, z - 0.02, 0.09, 0.046, 0.04, coral),
    );
  }
  g.add(c.sphere(0, y - 0.1, z, 0.07, 0.05, 0.05, ink));
}
// Printed labels stay on the object as it moves in depth.
function print(c, mesh, text, color = "#223774") {
  if (typeof document === "undefined") return;
  let map = mesh.material.map;
  if (!map) {
    const page = document.createElement("canvas");
    page.width = 512;
    page.height = 512;
    map = c.own(new T.CanvasTexture(page));
    map.colorSpace = T.SRGBColorSpace;
    mesh.material.map = map;
    mesh.material.needsUpdate = true;
  }
  const pen = map.image.getContext("2d");
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, 512, 512);
  pen.fillStyle = color;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const lines = text.split("\n");
  pen.font = lines.length === 1 ? "bold 235px sans-serif" : "bold 55px sans-serif";
  lines.forEach((line, i) => pen.fillText(line, 256, 256 + (i - (lines.length - 1) / 2) * 91, 445));
  map.needsUpdate = true;
}
function feed(c) {
  back(c, 0xffd79a);
  const m = c.group(0, 0.35, 0);
  for (const s of sides) {
    const ring = new T.Mesh(
      c.own(new T.TorusGeometry(0.56, 0.195, 16, 48)),
      c.own(new T.MeshStandardMaterial({ color: red, roughness: 0.22 })),
    );
    ring.position.set(s * 1.65, 0.35, 0.1);
    c.root.add(ring);
    c.sphere(s * 1.65, 0.35, -0.2, 0.56, 0.56, 0.24, 0x782637);
    m.add(
      c.rod([s * 0.61, -0.65, 0], [s * 0.46, 0.58, 0], 0.16, red),
      c.rod([s * 0.46, 0.58, 0], [0, -0.13, 0], 0.16, red),
    );
    m.add(
      c.sphere(s * 0.46, 0.58, 0, 0.163, 0.163, 0.163, red),
      c.sphere(s * 0.61, -0.65, 0, 0.16, 0.16, 0.16, red),
    );
  }
  m.add(c.sphere(0, -0.13, 0, 0.16, 0.16, 0.16, red));
  face(c, m, 0.27, 0.18);
  const corn = c.group(-1.38, -1.58, 1),
    cloud = c.group(1.32, -1.58, 1);
  corn.add(c.sphere(0, 0, 0, 0.4, 0.48, 0.39, gold), c.sphere(0, -0.35, 0, 0.26, 0.22, 0.21, rice));
  face(c, corn, 0.1, 0.36);
  for (const s of sides) cloud.add(c.sphere(0.38 * s, -0.1, 0, 0.36, 0.35, 0.35, rice));
  cloud.add(c.sphere(0, 0.07, 0, 0.45, 0.48, 0.46, rice));
  face(c, cloud, 0.07, 0.45);
  const snacks = [corn, cloud];
  const drops = many(24, (i) =>
    i % 2 ? c.toy(1, 0, 0, 0.23, 2) : c.sphere(0, 0, 2, 0.07, 0.18, 0.08, blue),
  );
  const bucket = c.toy(1, 0, 1.91, 0.63, 0.2);
  let mask = 0,
    clock = 5,
    grab;
  function eat(kind) {
    mask = clock < 1.55 ? mask | kind : kind;
    clock = 0;
    c.say(
      [
        "",
        "팝콘이 퐁! 구름도 같이 넣어 볼까요?",
        "비가 와요. 옥수수도 넣어 보세요.",
        "팝콘 소나기! 입을 크게 벌려요.",
      ][mask],
    );
  }
  c.say("옥수수나 구름을 왼쪽 O에 넣어 보세요.");
  c.buttons([
    ["옥수수", () => eat(1)],
    ["구름", () => eat(2)],
    ["같이 먹기", () => eat(3)],
  ]);
  return {
    down(p) {
      grab = snacks.find((s) => dist(p, s.position.x, s.position.y) < 0.88);
      if (!grab && p.y > -0.5) eat(3);
    },
    move(p) {
      if (grab) grab.position.set(p.x, p.y, 1.2);
    },
    up(p) {
      if (grab) {
        if (dist(p, -1.65, 0.35) < 1.15 || p.y < -0.65) eat(1 + snacks.indexOf(grab));
        grab = null;
      }
    },
    tick(dt, t) {
      clock += dt;
      m.scale.y = 1 + (clock < 0.63 ? 0.22 * Math.sin(clock * 25) : 0);
      bucket.rotation.z = 0.13 * Math.sin(3 * t);
      snacks.forEach((s, i) => {
        if (s !== grab)
          s.position.lerp(
            new T.Vector3(i ? 1.32 : -1.38, -1.58 + 0.09 * Math.sin(3 * t + i), 1),
            1 - Math.exp(-11 * dt),
          );
      });
      drops.forEach((d, i) => {
        const a = clock - 0.29 - i * 0.041;
        const pop = i % 2;
        d.visible = a >= 0 && a < 1.45 && Boolean(pop ? mask & 1 : mask & 2);
        if (!d.visible) return;
        d.position.set(1.65 + (Math.sin(i * 53) * 2.1 - 2) * a, 0.36 + 6 * a - 8.7 * a * a, 2);
        d.rotation.z = pop ? a * 7 : 0;
      });
    },
  };
}
function blanket(c) {
  back(c, 0x8db1ff);
  c.box(0, 0.15, -1.22, 4.5, 4.81, 0.48, rice, 0.21);
  c.box(0, 1.65, -0.8, 3.48, 1.16, 0.5, pink, 0.22);
  const cat = c.toy(2, 0, 1.04, 1.55);
  const cover = c.group(0, -0.72, 1.22);
  cover.add(c.box(0, 0, 0, 4.34, 3, 0.27, blue, 0.13));
  for (let i = -3; i <= 3; i++) cover.add(c.box(0.6 * i, 0, 0.14, 0.29, 2.84, 0.04, sky));
  for (let i = -2; i <= 2; i++) cover.add(c.box(0, 0.55 * i, 0.17, 4.29, 0.15, 0.045, sky));
  cover.add(c.box(0, 1.24, 0.19, 4.41, 0.46, 0.21, rice));
  for (let i = 0; i < 4; i++) c.sphere((i - 1.5) * 0.66, 0.08, 0.95, 0.23, 0.34, 0.18, 0xffc48b);
  const pillow = c.box(0, -3.7, 2, 1.85, 0.86, 0.5, pink, 0.24);
  const patch = c.star(0, -3.7, 2.31, 0.24, gold);
  let start = null,
    target = -0.72,
    hold = 0,
    gift = false;
  function pull(d) {
    target = clamp(-0.72 + d, -2.04, 0.5);
    gift = d > 0.47;
    hold = 0.42;
    c.say(
      gift
        ? "이불을 양보하니 베개를 건네줘요."
        : d < -0.93
          ? "꼭 쥔 발이 네 개나 돼요!"
          : "냥이가 도로 당겨 가요. 위로 밀어 볼까요?",
    );
  }
  c.say("이불을 아래로 당기거나 위로 밀어 보세요.");
  c.buttons([
    ["살짝 들추기", () => pull(-1.23)],
    ["덮어 주기", () => pull(1.1)],
  ]);
  return {
    down(p) {
      start = p.y;
    },
    move(p) {
      if (start != null) pull(p.y - start);
    },
    up(p) {
      if (start != null) pull(Math.abs(p.y - start) < 0.15 ? -1.2 : p.y - start);
      start = null;
    },
    tick(dt, t) {
      if (start == null && (hold -= dt) < 0 && !gift) target = -0.72;
      cover.position.y = ease(cover.position.y, target, dt, 12);
      cat.rotation.z = 0.042 * Math.sin(3 * t);
      patch.position.y = pillow.position.y = ease(
        pillow.position.y,
        gift && hold <= 0 ? -1.76 : -3.7,
        dt,
        7,
      );
      patch.rotation.z = pillow.rotation.z = 0.13;
    },
  };
}
function receipt(c) {
  back(c, mint);
  const printer = c.toy(3, 0.88, 1.46, 1);
  const button = c.sphere(-1.45, 1.3, 0.3, 0.69, 0.59, 0.4, red);
  c.sphere(-1.45, 1.22, -0.03, 0.83, 0.75, 0.35, ink);
  c.box(0, 0.18, 0.31, 3.66, 0.4, 0.45, ink);
  const sheet = c.box(0, -1.1, 0.52, 3.14, 2.24, 0.065, rice, 0.015);
  let presses = 0,
    tears = 0,
    out = false,
    fall = 0,
    press = 0,
    origin;
  function push() {
    presses++;
    press = 0.22;
    c.say("빨간 단추를 " + presses + "번 눌렀어요. 영수증을 뽑아 보세요.");
  }
  function draw() {
    if (out) return;
    out = true;
    fall = 0;
    sheet.rotation.z = 0;
    sheet.position.x = 0;
    sheet.scale.y = 0.02;
    print(
      c,
      sheet,
      "OMO SHOP\n빨간 단추 " + presses + "회\n영수증 찢기 " + tears + "회\n합계    0원",
    );
    c.say("단추 " + presses + "회 · 영수증 찢기 " + tears + "회 · 0원");
    c.buttons([
      ["단추 누르기", push],
      ["찢기", tear],
    ]);
  }
  function tear() {
    out = false;
    tears++;
    fall = 0.01;
    c.say("찌익! 다시 뽑으면 찢은 횟수도 찍혀요.");
    options();
  }
  function options() {
    c.buttons([
      ["단추 누르기", push],
      ["뽑기", draw],
    ]);
  }
  options();
  c.say("빨간 단추를 누르고 계산대를 터치해 보세요.");
  return {
    down(p) {
      if (p.y > 0.15) p.x < -0.33 ? push() : draw();
      else origin = p;
    },
    up(p) {
      if (origin && out && dist(p, origin.x, origin.y) > 0.38) tear();
      origin = null;
    },
    tick(dt) {
      press -= dt;
      button.scale.y = press > 0 ? 0.68 : 1;
      printer.rotation.z = press > 0 ? -0.09 : 0;
      sheet.visible = out || (fall > 0 && fall < 1);
      if (out) {
        sheet.scale.y = ease(sheet.scale.y, 1, dt, 9);
        sheet.position.y = 0.14 - 1.12 * sheet.scale.y;
      } else if (sheet.visible) {
        fall += dt;
        sheet.rotation.z = fall * 1.8;
        sheet.position.y -= dt * fall * 24;
      }
    },
  };
}

function birds(c) {
  back(c, sky);
  c.rod([-2.75, 0.07, -0.55], [2.75, 0.07, -0.55], 0.038, ink);
  const line = (i) => 1.23 * (i - 1.5);
  const flock = many(4, (i) => {
    const tile = c.group(line(i), i % 2 ? -1.22 : -1.96, 0);
    tile.add(c.box(0, 0, 0, 0.93, 0.93, 0.19, blue), c.box(0, 0, 0.1, 0.74, 0.74, 0.1, rice));
    const bird = c.toy(4, 0, 0, 0.49, 0.51);
    bird.material.color.set([0xfffffa, 0x9dc5ff, 0xffd78f, 0xffa6c5][i]);
    return { tile, bird, flying: false, seat: i };
  });
  let selected,
    shift = 0;
  const lined = () => flock.every((f) => Math.abs(f.tile.position.y) < 0.25);
  function align() {
    flock.forEach(({ tile }, i) => tile.position.set(line(i), 0, 0));
    c.say("전깃줄에 모였어요. 맨 끝 칸을 눌러 봐요.");
  }
  function hop() {
    if (!lined()) align();
    shift = (shift + 1) % 4;
    flock.forEach((f, i) => {
      f.seat = (i + shift) % 4;
      f.flying = true;
    });
    c.say("한 자리씩 옆으로! 맨 끝 새는 처음으로 돌아와요.");
  }
  function fly(f) {
    f.flying = true;
    c.say("빈칸을 전깃줄에 끌어다 놓아 보세요.");
  }
  c.say("체크새를 터치해 날려 보내세요.");
  c.buttons([
    ["날리기", () => flock.forEach(fly)],
    ["줄 세우기", align],
    ["옆으로", hop],
  ]);
  return {
    down(p) {
      const i = clamp(Math.round(p.x / 1.23 + 1.5), 0, 3);
      if (lined()) {
        hop();
        return;
      }
      selected = flock[i];
      fly(selected);
    },
    move(p) {
      if (selected) selected.tile.position.y = clamp(p.y, -2.15, 0.31);
    },
    up() {
      if (selected && selected.tile.position.y > -0.65) selected.tile.position.y = 0;
      selected = null;
      if (lined()) align();
    },
    tick(dt, t) {
      flock.forEach(({ bird, tile, flying, seat }, i) => {
        const landed = lined() || !flying;
        const target = flock[seat].tile.position;
        bird.position.x = ease(
          bird.position.x,
          landed ? target.x : tile.position.x + 0.33 * Math.cos(3 * t + i),
          dt,
        );
        const y = landed ? target.y : 1.48 + 0.37 * Math.sin(4 * t + i);
        bird.position.y = ease(
          bird.position.y,
          y + (lined() ? 0.36 * Math.abs(bird.position.x - target.x) : 0),
          dt,
        );
        bird.rotation.z = (landed ? 0.09 : 0.42) * Math.sin(5 * t + i);
      });
    },
  };
}
function fishing(c) {
  back(c, 0x7ccdeb);
  const water = c.box(0, -0.97, -1.4, 5.7, 3.61, 0.31, blue);
  const bubbles = many(14, (i) =>
    c.sphere(((i * 1.51) % 4.64) - 2.1, 0, -1, 0.08, 0.08, 0.06, sky),
  );
  c.toy(5, -1.47, 1.66, 0.94);
  c.box(2.14, 0.1, -0.55, 0.45, 4.88, 0.25, rice);
  const grip = c.box(2.14, 2, 0.22, 0.54, 0.83, 0.33, gold);
  const line = c.box(0.09, 0, 0.05, 0.04, 1, 0.055, ink);
  const hook = c.sphere(0.09, 0, 0.21, 0.18, 0.22, 0.15, red);
  const cursor = c.group(0.09, 0, 1),
    hour = c.group(0.09, 0, 1);
  const arrow = c.own(new T.ConeGeometry(0.37, 0.73, 3));
  const head = new T.Mesh(arrow, c.own(new T.MeshStandardMaterial({ color: rice })));
  cursor.add(head, c.box(0, -0.39, 0, 0.19, 0.46, 0.17, rice));
  cursor.rotation.z = 0.53;
  for (const s of sides) {
    hour.add(c.box(0, 0.49 * s, 0.02, 1, 0.16, 0.38, wood));
    const sand = new T.Mesh(
      c.own(new T.ConeGeometry(0.39, 0.49, 20)),
      c.own(new T.MeshStandardMaterial({ color: gold })),
    );
    sand.rotation.x = s > 0 ? Math.PI : 0;
    sand.position.y = 0.22 * s;
    hour.add(sand);
    hour.add(c.box(0.45 * s, 0, 0, 0.09, 0.99, 0.16, wood));
  }
  const web = c.box(-0.77, -1.47, 0.47, 3.53, 1.33, 0.12, rice);
  print(c, web, "WWW 1999\nUNDER CONSTRUCTION");
  let depth = 0,
    catchId = 0,
    retro = 0,
    wait = 0;
  function cast(v) {
    depth = clamp(v, 0, 1);
    catchId = 0;
    wait = 0;
    retro = 0;
    c.say(depth > 0.7 ? "바닥에 닿았어요! 손을 떼세요." : "조금 더 내리면 뭐가 걸릴까요?");
  }
  function reel() {
    catchId = depth > 0.7 ? 2 : 1;
    depth = 0;
    c.say(catchId === 1 ? "커서를 낚았어요. 이번엔 바닥까지!" : "모래시계예요. 뒤집어 보세요.");
  }
  function flip() {
    if (catchId !== 2) {
      cast(1);
      reel();
    }
    retro = 3.1;
    c.say("1999년 바다에 오신 걸 환영합니다.");
  }
  c.say("오른쪽 손잡이를 아래로 끌었다 놓아 보세요.");
  c.buttons([
    [
      "살짝",
      () => {
        cast(0.38);
        wait = 0.5;
      },
    ],
    [
      "깊이",
      () => {
        cast(1);
        wait = 0.55;
      },
    ],
    ["뒤집기", flip],
  ]);
  return {
    down(p) {
      if (p.x < 1.43 && catchId === 2) flip();
      else cast((2 - p.y) / 4);
    },
    move(p) {
      cast((2 - p.y) / 4);
    },
    up() {
      if (!retro) reel();
    },
    tick(dt, t) {
      if (wait > 0 && (wait -= dt) <= 0) reel();
      retro = Math.max(0, retro - dt);
      const d = (grip.position.y = ease(grip.position.y, 2 - depth * 4, dt));
      const y = (hook.position.y = 0.64 - (2 - d) * 0.66);
      line.position.y = (y + 2.26) / 2;
      line.scale.y = 2.26 - y;
      cursor.position.y = hour.position.y = y - 0.61;
      cursor.visible = catchId === 1;
      hour.visible = catchId === 2;
      web.visible = retro > 0;
      hour.rotation.z = ease(hour.rotation.z, retro ? Math.PI : 0, dt);
      water.material.color.set(retro ? 0x152971 : blue);
      bubbles.forEach((m, i) => (m.position.y = ((t * 0.65 + i * 0.53) % 3.2) - 2.52));
    },
  };
}
function thread(c) {
  back(c, 0xffd1dd);
  c.box(0, 1.43, 0, 4.91, 0.8, 0.37, rice);
  const bar = c.box(-0.1, 1.43, 0.27, 4.46, 0.52, 0.23, blue);
  const label = c.box(0, 2.22, 0, 1.57, 0.66, 0.2, gold);
  const end = c.sphere(0, 1.43, 0.53, 0.25, 0.25, 0.2, gold);
  const yarn = c.box(0, 0, 0.39, 0.058, 1, 0.055, blue);
  const sock = c.toy(6, 0, -1, 1.23, 0.6);
  const foot = c.sphere(0, 0, 0.32, 0.67, 0.27, 0.29, coral);
  let progress = 0.01,
    goal = 0.01,
    prev = -1,
    rewind = false;
  function unravel(v) {
    goal = clamp(v, 0, 1);
    rewind = false;
    c.say(goal > 0.95 ? "다 짰어요! 막대를 채워 볼까요?" : "실을 더 당기면 양말이 자라요.");
  }
  function fill() {
    rewind = true;
    goal = 0;
    c.say("누가 발로 막대를 밀어 주네요.");
  }
  c.say("노란 실밥을 왼쪽으로 잡아당겨 보세요.");
  c.buttons([
    ["당기기", () => unravel(goal + 0.25)],
    ["채우기", fill],
  ]);
  return {
    down(p) {
      unravel(0.5 - p.x / 4.46);
    },
    move(p) {
      unravel(0.5 - p.x / 4.46);
    },
    tick(dt) {
      progress = ease(progress, goal, dt, rewind ? 3 : 12);
      const value = Math.min(99, Math.round((1 - progress) * 100));
      if (prev !== value) {
        print(c, label, value + "%");
        prev = value;
      }
      bar.scale.x = Math.max(0.008, 1 - progress);
      bar.position.x = -2.23 * progress;
      const x = (end.position.x = 2.23 - progress * 4.46);
      yarn.position.set(x / 2, 0.69, 0.33);
      yarn.scale.y = Math.hypot(x, 1.48);
      yarn.rotation.z = -Math.atan2(x, 1.48);
      sock.scale.setScalar(0.12 + progress * 1.14);
      sock.position.y = -0.12 - progress;
      foot.visible = rewind && progress > 0.015;
      foot.position.set(x - 0.63, 1.43, 0.63);
    },
  };
}
function night(c) {
  back(c, 0x394887);
  const canopy = c.group(0, 0.8, 1);
  const stand = c.toy(7, 0, -1.09, 1.45, 0.03);
  const tin = c.group(0, -1.71, 1);
  tin.add(c.box(0, 0, 0, 3.87, 1.89, 0.43, 0x78abb9, 0.2));
  for (let i = -3; i < 4; i++) tin.add(c.box(0.48 * i, 0, 0.26, 0.16, 1.52, 0.1, sky));
  const lid = c.box(0, -0.73, 1.45, 4.21, 0.4, 0.34, sky);
  const choices = many(3, (i) => {
    const g = c.group((i - 1) * 1.74, 1.83, 1);
    g.add(c.sphere(0, 0, -0.51, 0.73, 0.73, 0.18, rice));
    if (i === 0) {
      for (const s of sides) g.add(c.sphere(s * 0.16, -0.05, 0, 0.3, 0.36, 0.29, red));
      g.add(
        c.rod([0, 0.2, 0], [0.07, 0.48, 0], 0.05, wood),
        c.sphere(-0.12, 0.35, 0, 0.2, 0.1, 0.09, green),
      );
    } else if (i === 1)
      g.add(
        c.sphere(0, 0.13, 0, 0.38, 0.39, 0.33, gold),
        c.box(0, -0.28, 0, 0.38, 0.31, 0.22, ink),
      );
    else {
      g.add(c.rod([0, -0.47, 0], [0, 0.35, 0], 0.045, wood));
      for (let k = -2; k <= 2; k++)
        g.add(c.sphere(k * 0.19, 0.29 - 0.042 * k * k, 0, 0.18, 0.24, 0.25, k % 2 ? rice : red));
    }
    return g;
  });
  const lights = many(9, (i) =>
    c.sphere(
      0.57 * (i - 4),
      0.59 + 0.033 * (i - 4) ** 2,
      0.55,
      0.13,
      0.16,
      0.15,
      i % 2 ? gold : coral,
    ),
  );
  for (const s of sides) {
    canopy.add(c.rod([s * 1.85, -2.75, 0], [s * 1.85, -1, 0], 0.048, wood));
    for (let i = -2; i <= 2; i++)
      canopy.add(
        c.sphere(
          1.85 * s + i * 0.25,
          -1.01 - 0.065 * i * i,
          0,
          0.23,
          0.2,
          0.34,
          i % 2 ? red : rice,
        ),
      );
  }
  let grab,
    items = 0;
  function drop(i) {
    items |= 1 << i;
    c.say(
      items === 7
        ? "불 켜진 야시장에서 사과잼 한 병 어때요?"
        : [
            "잼 가게가 열렸어요. 전구도 넣어 봐요.",
            "골목에 불이 켜졌어요!",
            "가게마다 파라솔이 생겼어요.",
          ][i],
    );
  }
  c.say("사과, 전구, 우산을 휴지통에 넣어 보세요.");
  c.buttons(["사과", "전구", "우산"].map((label, i) => [label, () => drop(i)]));
  return {
    down(p) {
      grab = choices.find((g) => dist(p, g.position.x, g.position.y) < 0.88);
    },
    move(p) {
      if (grab) grab.position.set(p.x, p.y, 2);
    },
    up() {
      if (grab) drop(choices.indexOf(grab));
      grab = null;
    },
    tick(dt, t) {
      choices.forEach((g, i) => {
        if (g !== grab)
          g.position.lerp(new T.Vector3((i - 1) * 1.74, 1.83, 1), 1 - Math.exp(-9 * dt));
      });
      lid.position.y = ease(lid.position.y, items ? -2.4 : -0.73, dt);
      tin.position.y = lid.position.y - 0.98;
      stand.visible = !!(items & 1);
      stand.position.y = ease(stand.position.y, stand.visible ? -1.09 : -2, dt);
      lights.forEach((m, i) => {
        m.visible = !!(items & 2);
        m.material.emissive.setScalar(0.21 + 0.16 * Math.sin(4 * t + i));
      });
      canopy.visible = !!(items & 4);
    },
  };
}
function corner(c) {
  back(c, sky);
  c.toy(8, 0, -0.31, 1.97, 0);
  const headband = c.group(0, 0.92, 1.31);
  headband.add(
    c.box(0, 0, 0, 2.71, 0.55, 0.21, rice, 0.1),
    c.sphere(0.86, 0.13, 0.2, 0.36, 0.32, 0.28, coral),
  );
  const hinge = c.group(-2.45, 2.41, 1.88);
  hinge.add(c.box(2.45, -2.41, 0, 4.98, 4.87, 0.13, rice, 0.06));
  const tab = c.box(4.44, -4.37, 0.16, 0.94, 0.92, 0.15, gold);
  tab.rotation.z = 0.1;
  hinge.add(tab);
  for (let i = 0; i < 4; i++) hinge.add(c.box(2.12, -1.1 - i * 0.63, 0.11, 3.05, 0.1, 0.04, sky));
  const tape = c.box(1.88, -1.97, 2.25, 2, 0.56, 0.16, red);
  tape.rotation.z = 0.82;
  let opened = false,
    count = 0,
    origin;
  function toggle() {
    if (count === 3) {
      count = 0;
      c.say("테이프가 떨어졌어요. 이번엔 살살 열어 봐요.");
      return;
    }
    opened = !opened;
    if (opened) count++;
    if (count === 3) opened = false;
    c.say(
      opened
        ? count === 1
          ? "목욕 중이래요! 얼른 덮어 주세요."
          : "이번엔 수건을 둘렀어요."
        : count === 3
          ? "안에서 붙인 테이프예요. 떼어 볼까요?"
          : "조용해졌어요. 다시 들춰 볼까요?",
    );
  }
  c.say("오른쪽 아래 노란 귀퉁이를 들춰 보세요.");
  c.buttons([
    [
      "들추기",
      () => {
        if (!opened) toggle();
      },
    ],
    [
      "덮기",
      () => {
        if (opened) toggle();
      },
    ],
  ]);
  return {
    down(p) {
      origin = p;
    },
    move(p) {
      if (!opened && count < 2) hinge.rotation.z = clamp(dist(origin, p.x, p.y) * 0.26, 0, 1.3);
    },
    up: toggle,
    tick(dt) {
      hinge.rotation.z = ease(hinge.rotation.z, opened ? 1.46 : 0, dt, 9);
      hinge.rotation.x = -0.25 * Math.sin(hinge.rotation.z * 2);
      headband.visible = count >= 2;
      tape.visible = count === 3;
    },
  };
}
function windowToy(c) {
  back(c, 0xffb87e);
  const windows = many(4, (i) => {
    const g = c.group([-1.08, 1.2, 1.98, 1.18][i], [0.85, -0.11, -1.49, -2][i], i * 0.45);
    const s = [1.44, 1, 0.63, 0.43][i];
    g.add(c.box(0, 0, -0.42, 2, 2, 0.3, rice), c.box(0, 0, -0.22, 1.77, 1.73, 0.15, sky));
    const pane = c.group(-0.89, 0, 0);
    g.add(pane);
    pane.add(
      c.box(0.89, 0, 0, 1.77, 1.75, 0.19, blue),
      c.box(0.89, 0, 0.12, 1.55, 1.53, 0.06, sky),
      c.box(0.89, 0, 0.2, 0.09, 1.64, 0.12, rice),
      c.box(0.89, 0, 0.2, 1.58, 0.09, 0.12, rice),
      c.sphere(1.59, -0.17, 0.29, 0.14, 0.14, 0.13, gold),
    );
    return { g, pane, s };
  });
  const resident = c.toy(9, 0, -0.34, 1.66, 2.18);
  let count = 0,
    knock = 0;
  function open() {
    count = Math.min(count + 1, 4);
    c.say(count === 4 ? "망원경으로 이쪽을 보고 있어요!" : "옆에 생긴 창문도 열어 보세요.");
  }
  function close() {
    count = 0;
    knock = 1.3;
    c.say("똑똑! 저쪽에서도 열어 달래요.");
  }
  c.say("노란 손잡이를 눌러 창을 열어 보세요.");
  c.buttons([
    ["창 열기", open],
    ["모두 닫기", close],
  ]);
  return {
    up(p) {
      if (count && p.x < -0.2 && p.y > 0) close();
      else open();
    },
    tick(dt, t) {
      knock -= dt;
      windows.forEach(({ g, pane, s }, i) => {
        g.visible = i <= count;
        g.scale.setScalar(ease(g.scale.x, g.visible ? s : 0.06, dt));
        pane.rotation.y = ease(pane.rotation.y, i < count ? -1.41 : 0, dt);
        g.rotation.z = i === 0 && knock > 0 ? 0.073 * Math.sin(knock * 28) : 0;
      });
      resident.visible = count === 4;
      resident.rotation.z = 0.11 * Math.sin(3 * t);
    },
  };
}
function pasture(c) {
  back(c, 0xffebca);
  const colors = [green, coral, blue, gold];
  const scribbles = many(17, (i) => {
    const m = c.box(0, 0, 0, 2.6, 0.092, 0.1, colors[i % 4]);
    m.position.set(1.28 * Math.sin(i * 1.66), 1.83 - i * 0.22, 0);
    m.rotation.z = 0.37 * Math.sin(i);
    return m;
  });
  const eraser = c.box(0, 0, 0.48, 1.24, 0.65, 0.32, pink, 0.16);
  eraser.rotation.z = 0.26;
  const worm = c.toy(10, 0, -0.7, 1.33, 0.29);
  const bands = many(6, (i) => c.sphere(0, 0, 0, 0.14, 0.2, 0.12, colors[i % 4]));
  const leaves = many(26, () => c.sphere(0, 0, 0.11, 0.13, 0.095, 0.09, green));
  let erased = 0,
    stripes = 0,
    points = 0,
    active = false,
    eating = 0;
  function draw(p) {
    if (erased < 17) {
      eraser.position.set(p.x, p.y, 0.48);
      for (const m of scribbles)
        if (
          m.visible &&
          Math.abs(p.y - m.position.y) < 0.67 &&
          Math.abs(p.x - m.position.x) < 1.96
        ) {
          m.visible = false;
          erased++;
        }
      if (erased === 17) c.say("애벌레가 됐어요. 잎사귀를 그려 주세요.");
    } else if (
      points < leaves.length &&
      (!points || leaves[points - 1].position.distanceTo(new T.Vector3(p.x, p.y, 0.11)) > 0.14)
    ) {
      const m = leaves[points++];
      m.position.set(p.x, p.y, 0.11);
      m.material.color.set(colors[stripes % 4]);
    }
  }
  function meal() {
    if (points) eating = 1;
  }
  function sample() {
    if (erased < 17) {
      for (const m of scribbles) m.visible = false;
      erased = 17;
      c.say("꼬물꼬물! 잎사귀를 그려 주세요.");
      return;
    }
    for (let i = 0; i < 19; i++)
      draw({ x: 1.18 + 0.75 * Math.cos(i * 0.36), y: 1.41 + 0.38 * Math.sin(i * 0.36) });
    meal();
  }
  c.say("분홍 지우개로 낙서를 문질러 보세요.");
  c.buttons([
    ["낙서 지우기", sample],
    [
      "먹이 주기",
      () => {
        if (erased < 17) sample();
        sample();
      },
    ],
  ]);
  return {
    down(p) {
      active = !eating;
      if (active) draw(p);
    },
    move(p) {
      if (active) draw(p);
    },
    up() {
      active = false;
      meal();
    },
    tick(dt, t) {
      eraser.visible = erased < 17;
      worm.visible = erased > 0;
      worm.scale.setScalar(0.12 + erased / 14);
      worm.rotation.z = 0.1 * Math.sin(t * 5);
      if (eating) {
        const next = leaves[Math.max(0, points - 1)].position;
        worm.position.lerp(
          new T.Vector3(next.x * 0.78, next.y * 0.73, 0.29),
          1 - Math.exp(-dt * 7),
        );
        eating -= dt;
        if (eating <= 0) {
          stripes++;
          points = 0;
          eating = 0;
          c.say("줄무늬가 " + stripes + "개예요! 다른 색도 먹여 볼까요?");
        }
      } else worm.position.lerp(new T.Vector3(-0.5 + 0.64 * Math.sin(t * 2), -0.6, 0.29), dt * 4);
      leaves.forEach((m, i) => (m.visible = i < points && (!eating || i < eating * points)));
      bands.forEach((m, i) => {
        m.visible = i < stripes;
        m.position.set(
          worm.position.x - 0.87 + i * 0.26,
          worm.position.y - 0.33 + 0.05 * Math.sin(t * 5 + i),
          1.25,
        );
      });
    },
  };
}
function doodle(c) {
  back(c, 0xffe28e);
  const mascot = c.toy(11, 0, 0, 1.25);
  const trail = many(19, (i) =>
    c.sphere((i - 9) * 0.25, -1.55 + 0.18 * Math.sin(i * 0.64), 0, 0.063, 0.064, 0.068, blue),
  );
  const line = c.group(0, 0, 0.24);
  const strokes = [];
  for (let i = 0; i < 60; i++) {
    const bar = c.box(0, 0, 0, 1, 0.145, 0.16, blue),
      dot = c.sphere(0, 0, 0.06, 0.087, 0.087, 0.092, blue);
    const leg = i % 3 === 0 ? c.box(0, 0, -0.12, 0.088, 0.48, 0.12, ink) : null;
    line.add(bar, dot);
    if (leg) line.add(leg);
    strokes[i] = { bar, dot, leg };
  }
  const eyes = sides.map(() => c.sphere(0, 0, 0.1, 0.09, 0.11, 0.09, ink));
  line.add(...eyes);
  let points = [],
    walking = false,
    loop = false,
    centerX = 0,
    centerY = 0,
    phase = 0;
  function add(p) {
    const x = clamp(p.x, -2, 2),
      y = clamp(p.y, -1.85, 2.02);
    if (points.length < 60 && (!points.length || dist(points.at(-1), x, y) > 0.107))
      points.push({ x, y });
  }
  function begin(p) {
    walking = false;
    points = [];
    centerX = centerY = phase = 0;
    add(p);
  }
  function walk() {
    if (points.length < 2) {
      const p = points[0];
      add({ x: p.x > 0.7 ? p.x - 1 : p.x + 1, y: p.y + 0.3 });
    }
    loop = points.length > 5 && dist(points[0], points.at(-1).x, points.at(-1).y) < 0.58;
    centerX = points.reduce((a, p) => a + p.x, 0) / points.length;
    centerY = points.reduce((a, p) => a + p.y, 0) / points.length;
    walking = true;
    c.say(
      loop
        ? "다리를 쏙 넣고 데굴데굴 굴러요."
        : points.length > 18
          ? "발이 이렇게 많다니! 끝을 이어 그려 볼까요?"
          : "종종종! 이번엔 더 길게 그어 봐요.",
    );
  }
  function sample(circle) {
    begin({ x: -1.33, y: 0 });
    for (let i = 1; i <= 30; i++)
      add(
        circle
          ? { x: -1.33 * Math.cos((i * Math.PI) / 15), y: 1.3 * Math.sin((i * Math.PI) / 15) }
          : { x: -1.33 + i * 0.106, y: 0.45 * Math.sin(i * 0.31) },
      );
    walk();
  }
  c.say("아무 선이나 그어 보세요. 손을 떼면 걸어요.");
  c.buttons([
    ["구불구불", () => sample(false)],
    ["동그라미", () => sample(true)],
  ]);
  return {
    down: begin,
    move: add,
    up: walk,
    tick(dt, t) {
      mascot.visible = !points.length;
      for (const m of trail) m.visible = mascot.visible;
      mascot.position.set(0.44 * Math.sin(t * 2), 0.32 + 0.15 * Math.abs(Math.sin(t * 5)), 0);
      mascot.rotation.z = 0.16 * Math.cos(t * 5);
      if (walking) phase += dt * (points.length < 12 ? 3 : 1.5);
      line.position.x = walking ? centerX * 0.3 + 0.56 * Math.sin(phase) : 0;
      line.position.y = walking ? centerY * 0.22 + 0.08 * Math.abs(Math.sin(phase * 4)) : 0;
      line.rotation.z = walking && loop ? -phase : 0;
      strokes.forEach(({ bar, dot, leg }, i) => {
        const p = points[i],
          q = points[i + 1] || (loop && walking ? points[0] : p);
        bar.visible = dot.visible = !!p;
        if (leg) leg.visible = !!p && walking && !loop;
        if (!p) return;
        const wave = (k) => (walking && !loop ? 0.105 * Math.sin(phase * 5 + k * 0.42) : 0);
        const x = p.x - centerX,
          y = p.y - centerY + wave(i),
          dx = q.x - p.x,
          dy = q.y - p.y + wave(i + 1) - wave(i);
        dot.position.set(x, y, 0);
        bar.position.set(x + dx * 0.5, y + dy * 0.5, 0);
        bar.scale.x = Math.hypot(dx, dy) + 0.03;
        bar.rotation.z = Math.atan2(dy, dx);
        if (leg) {
          leg.position.set(x, y - 0.21, -0.1);
          leg.rotation.z = Math.sin(phase * 6 + i) * 0.75;
        }
        if (i === 0) eyes.forEach((e, j) => e.position.set(x + 0.19 * j, y + 0.11, 0.11));
      });
      for (const e of eyes) e.visible = walking;
    },
  };
}
function reef(c) {
  back(c, sky);
  c.box(0, -0.73, -1.31, 5.7, 4.1, 0.32, 0x469ae2);
  const fins = many(2, (i) => {
    const sock = c.group();
    sock.add(
      c.box(0, 0.08, 0, 0.64, 1.15, 0.48, rice, 0.22),
      c.box(0.15, -0.37, 0, 0.96, 0.47, 0.52, i ? pink : gold, 0.23),
      c.box(0, 0.54, 0, 0.76, 0.23, 0.54, i ? pink : gold, 0.095),
    );
    const fish = c.toy(12, (i * 2 - 1) * 1.24, 1.94, 0.67, 0.53);
    const pattern = c.group(0, 0, 1.33);
    for (let n = 0; n < 3; n++)
      pattern.add(
        i
          ? c.sphere((n - 1) * 0.21, 0.04 * (n % 2), 0, 0.068, 0.068, 0.06, coral)
          : c.box((n - 1) * 0.17, 0, 0, 0.063, 0.34, 0.052, gold),
      );
    return { fish, pattern, sock, free: false };
  });
  many(12, (i) =>
    c.sphere(
      2.35 * Math.cos(i * 2),
      -2.51 + 0.25 * Math.sin(i),
      -0.51,
      0.22,
      0.32,
      0.24,
      i % 2 ? mint : pink,
    ),
  );
  let held,
    mixed = false;
  function swim(i) {
    fins[i].free = true;
    c.say(
      fins.every((f) => f.free)
        ? "두 마리가 짝이 됐어요. 무늬도 바꿔 봐요."
        : "다른 양말도 물에 넣어 볼까요?",
    );
  }
  function swap() {
    swim(0);
    swim(1);
    mixed = !mixed;
    c.say(mixed ? "줄무늬와 땡땡이를 나눠 가졌어요." : "원래 옷으로 갈아입었어요.");
  }
  c.say("양말을 물에 담가 물고기로 만들어 주세요.");
  c.buttons([
    ["줄무늬", () => swim(0)],
    ["땡땡이", () => swim(1)],
    ["무늬 바꾸기", swap],
  ]);
  return {
    down(p) {
      held = fins.find((f) => dist(p, f.fish.position.x, f.fish.position.y) < 1);
    },
    move(p) {
      if (held) held.fish.position.set(p.x, p.y, 0.53);
    },
    up() {
      if (held) {
        const other = fins[1 - fins.indexOf(held)];
        if (held.fish.position.distanceTo(other.fish.position) < 1.08) swap();
        else swim(fins.indexOf(held));
        held = null;
      }
    },
    tick(dt, t) {
      fins.forEach((f, i) => {
        const { fish, pattern, free } = f,
          s = i * 2 - 1;
        if (held !== f)
          fish.position.lerp(
            new T.Vector3(
              free ? 1.14 * Math.sin(t * 1.58) + s * 0.76 : s * 1.24,
              free ? -0.62 + 0.43 * Math.cos(t * 2.9) + s * 0.39 : 1.94,
              0.53,
            ),
            1 - Math.exp(-dt * 6),
          );
        fish.visible = free;
        f.sock.visible = !free;
        f.sock.position.copy(fish.position);
        fish.rotation.z = free ? 0.21 * Math.sin(t * 6) : s * 0.18;
        fish.rotation.y = free ? 0.4 * Math.cos(t * 1.58) : 0;
        pattern.children.forEach((m, j) => {
          const dest = mixed && j === 2 ? fins[1 - i].fish : fish;
          m.position.x = dest.position.x + (j - 1) * 0.19;
          m.position.y = dest.position.y - 0.08;
        });
      });
    },
  };
}
function roll(c) {
  back(c, 0xffc483);
  const mat = c.group(0, -0.58, 0);
  mat.add(c.box(0, 0, 0, 4.38, 3.69, 0.26, ink), c.box(0, 0, 0.15, 4.04, 3.02, 0.15, rice));
  const vegetables = [0xff7226, green, gold].map((color, i) =>
    c.box(0, 2.12 - 0.42 * i, 0.49, 3.3, 0.28, 0.28, color),
  );
  const slice = c.toy(13, 0, 0.14, 1.97, 0.49);
  const expressions = sides.map((s) => c.box(0.54 * s, 0.54, 2.47, 0.35, 0.081, 0.09, ink));
  let placed = 0,
    cuts = 0,
    slant = 0,
    held,
    start;
  function place(i, angle = 0) {
    if (placed & (1 << i)) return;
    placed |= 1 << i;
    vegetables[i].position.set(0, 0.13 - 0.61 * i, 0.49 + 0.04 * i);
    vegetables[i].rotation.z = angle;
    slant += angle;
    c.say(placed === 7 ? "아래에서 위로 쓱 밀어 말아 보세요." : "나머지 재료도 올려 주세요.");
    if (placed === 7) c.buttons([["돌돌 말기", cut]]);
  }
  function cut() {
    if (placed !== 7) return;
    cuts++;
    c.say(
      cuts === 1
        ? "김밥이 웃고 있어요. 한 조각 더 썰어 볼까요?"
        : cuts +
            "번째 조각! " +
            (Math.abs(slant) > 0.09
              ? "썰 때마다 표정이 바뀌어요."
              : "다음엔 재료를 비스듬히 놓아 보세요."),
    );
    c.buttons([["한 조각 더", cut]]);
  }
  c.say("당근, 오이, 단무지를 김 위에 끌어다 놓으세요.");
  c.buttons(
    ["당근", "오이", "단무지"].map((label, i) => [label, () => place(i, i === 1 ? 0.25 : 0)]),
  );
  return {
    down(p) {
      start = p;
      held =
        placed === 7
          ? -1
          : vegetables.findIndex(
              (v, i) => !(placed & (1 << i)) && Math.abs(v.position.y - p.y) < 0.24,
            );
    },
    move(p) {
      if (held >= 0) vegetables[held].position.y = p.y;
    },
    up(p) {
      if (held >= 0) place(held, clamp((p.x - start.x) * 0.25, -0.43, 0.43));
      else if (placed === 7) cut();
      else place(vegetables.findIndex((v, i) => !(placed & (1 << i))));
      held = -1;
    },
    tick(dt, t) {
      mat.visible = cuts === 0;
      vegetables.forEach((v) => (v.visible = mat.visible));
      slice.visible = cuts > 0;
      slice.rotation.y = 0.21 * Math.sin(t * 2);
      slice.rotation.z = ease(slice.rotation.z, cuts * 2 * Math.PI, dt, 7);
      expressions.forEach((e, i) => {
        e.visible = !!cuts && Math.abs(slant) > 0.09;
        e.position.y = 0.67 + 0.11 * Math.sin(cuts + i);
        e.rotation.z = sides[i] * 0.54 * Math.sin(cuts * 2);
      });
    },
  };
}
function shadows(c) {
  back(c, 0x9394c9);
  c.box(0, -1.66, -1.28, 5.66, 2.2, 0.21, 0x617dae);
  const lamp = c.group(-0.15, 1.81, 0.64);
  lamp.add(
    c.rod([0, 0.03, 0], [0, 0.94, 0], 0.08, ink),
    c.sphere(0, -0.1, 0, 0.4, 0.39, 0.33, gold),
    c.box(0, 0.21, 0, 1, 0.22, 0.34, ink),
  );
  const cone = c.sphere(0, -0.65, -0.65, 1.43, 2.16, 0.08, 0xffeeab);
  cone.material.transparent = true;
  cone.material.opacity = 0.45;
  cone.material.depthWrite = false;
  c.box(1.95, -0.53, 0, 0.22, 2.2, 0.29, wood);
  c.sphere(1.94, 0.61, 0.03, 0.71, 0.91, 0.53, green);
  c.sphere(1.53, 0.38, 0.07, 0.55, 0.55, 0.47, mint);
  for (const s of sides) c.box(-0.96 + s * 0.6, -1.32, 0, 0.18, 0.76, 0.21, wood);
  for (let i = 0; i < 3; i++)
    c.box(-0.96, -0.29 - i * 0.34, 0.04, 1.95, 0.26, 0.31, i === 2 ? gold : wood);
  c.sphere(1.83, -1.84, -0.55, 0.68, 0.22, 0.12, ink);
  const shadow = c.box(0, -1.84, -0.36, 1, 0.33, 0.13, ink);
  const dog = c.toy(14, -1, -0.54, 0.55, 0.86);
  let light = 0,
    run = 0;
  function move(x) {
    light = clamp(x, -2.29, 2.2);
    run = 0;
    c.say(
      light < -1.49 ? "그림자가 이어졌어요! 나무 위까지 폴짝!" : "불빛을 왼쪽 끝으로 옮겨 보세요.",
    );
  }
  c.say("가로등을 움직여 강아지를 태워 보세요.");
  c.buttons([
    ["미끄럼틀", () => move(1.6)],
    ["나무까지", () => move(-2.2)],
  ]);
  return {
    down(p) {
      move(p.x);
    },
    move(p) {
      move(p.x);
    },
    tick(dt, t) {
      lamp.position.x = ease(lamp.position.x, light, dt);
      cone.position.x = light * 0.5;
      cone.rotation.z = -light * 0.22;
      const length = 1.37 - light * 1.09;
      shadow.scale.x = Math.abs(length);
      shadow.position.x = -1.14 + length / 2;
      run = (run + dt * 0.45) % 1;
      const across = Math.min(1, run * 1.84);
      const climb = light < -1.49 ? Math.min(1, Math.max(0, (run - 0.53) * 2.82)) : 0;
      dog.position.x = lerp(-1.14, clamp(length - 1.14, -2.15, 1.9), across);
      dog.position.y =
        lerp(-0.46, -1.44, across) + climb * 3.21 + 0.11 * Math.abs(Math.sin(t * 11));
      dog.rotation.z = 0.26 * Math.sin(run * 7) + 0.4 * climb;
    },
  };
}
function pocket(c) {
  back(c, 0x89c5f5);
  const pouch = c.group(0, -0.38, 1);
  pouch.add(c.box(0, 0, 0, 3.69, 3, 0.34, blue, 0.17));
  for (const side of sides)
    for (let i = 0; i < 7; i++)
      pouch.add(c.box(side * 1.63, -1.14 + i * 0.37, 0.2, 0.061, 0.16, 0.063, rice));
  pouch.add(c.box(0, 1.24, 0.22, 3.93, 0.44, 0.22, sky));
  const lump = c.sphere(0, -0.44, 1.15, 0.88, 0.71, 0.49, blue);
  const ears = sides.map((s) => c.sphere(s * 0.38, 1.21, 0.51, 0.26, 0.91, 0.24, rice));
  const snail = c.toy(15, 0, -0.01, 1.58, 0.16);
  let state = 0,
    origin,
    last,
    rub = 0;
  function next() {
    state = (state + 1) % 4;
    c.say(
      [
        "주머니를 옆으로 밀어 보세요.",
        "뭔가 볼록해요. 문질러 볼까요?",
        "귀가 쫑긋! 주머니를 아래로 뒤집어 봐요.",
        "토끼인 줄 알았는데 달팽이였어요!",
      ][state],
    );
    c.buttons([[["밀기", "문지르기", "뒤집기", "다시 숨기기"][state], next]]);
  }
  state = 3;
  next();
  return {
    down(p) {
      origin = last = p;
      rub = 0;
    },
    move(p) {
      rub += dist(p, last.x, last.y);
      last = p;
      if (state < 3) pouch.position.x = clamp((p.x - origin.x) * 0.43, -0.68, 0.68);
    },
    up(p) {
      if (rub < 0.21 || state !== 1 || rub > 0.43) next();
    },
    tick(dt, t) {
      const out = state === 3;
      snail.visible = out;
      snail.position.x = 1.07 * Math.sin(t * 0.85);
      snail.rotation.z = 0.09 * Math.cos(t * 4);
      ears.forEach((e, i) => {
        e.visible = state === 2;
        e.rotation.z = -sides[i] * (0.22 + 0.16 * Math.cos(6 * t));
      });
      lump.visible = state > 0 && !out;
      lump.position.x = 0.46 * Math.sin(t * 4);
      pouch.position.x = ease(pouch.position.x, 0, dt, 4);
      pouch.position.y = ease(pouch.position.y, out ? -3.87 : -0.38, dt, 7);
      pouch.rotation.x = ease(pouch.rotation.x, out ? Math.PI : 0, dt, 6);
    },
  };
}

export const first = {
  1: feed,
  2: blanket,
  3: receipt,
  4: birds,
  5: fishing,
  6: thread,
  7: night,
  8: corner,
  9: windowToy,
  10: pasture,
  11: doodle,
  12: reef,
  13: roll,
  14: shadows,
  15: pocket,
};
