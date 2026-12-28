import * as T from "three";
import { friends, Round } from "./round.js";
import { buildCabinet } from "./cabinet.js";

const { lerp, smoothstep: smooth, clamp } = T.MathUtils;
const $ = (selector) => document.querySelector(selector);

export function clawGame({ renderer, light, stars, read, store, reduced, lock }) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 60);
  const pad = $("#claw-pad"),
    grab = $("#grab"),
    hint = $("#aim-hint");
  const sparkle = stars.clone();
  scene.add(sparkle);
  light(scene);
  const c = buildCabinet(scene);
  const round = new Round(read("plush", []));
  const reach = 5.05;
  const parkDepth = 0.82;
  // Leave room for the rabbit's ears in the grip and the close-up.
  const height = (i) => (i === 1 ? 1.035 : 0.793);
  const closeUpY = (i) => (i === 1 ? 3.25 : 3.59);
  const closeUpScale = (i) => (i === 1 ? 2.96 : 3.32);
  let x = 0,
    z = 0,
    holding = null,
    playing = false,
    swipe = null,
    angle = 0,
    glide = 0;

  function render() {
    if (!camera.position.z) return;
    renderer.autoClear = true;
    renderer.render(scene, camera);
  }
  function resize() {
    $("#machine-title").textContent =
      holding === null
        ? "누구를 뽑을까?"
        : round.complete
          ? "다 모았다!"
          : friends[holding].name + " 뽑았다!";
    const w = pad.clientWidth,
      h = pad.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1024 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 6.42, Math.max(19.67, 15.2 / camera.aspect));
    camera.lookAt(0, 3.62, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sparkle.scale.x = Math.min(1.27, camera.aspect * 1.32);
    render();
  }

  function crane(cx, cy, cz, squeeze, tip = 0) {
    c.rail.position.z = cz;
    c.trolley.position.x = cx;
    const span = c.rail.position.y - cy;
    c.cable.scale.y = span;
    c.cable.position.y = -span / 2;
    c.wrist.position.set(cx, cy, cz);
    c.wrist.rotation.z = tip;
    for (const a of c.fingers) a.rotation.x = lerp(-0.34, 0.105, squeeze);
    c.stick.rotation.z = -cx * 0.19;
    c.stick.rotation.x = cz * 0.19;
  }
  function updateScore() {
    $("#claw-score b").textContent = String(round.caught.length);
  }
  function place() {
    c.targets.forEach(({ doll, shadow }, i) => {
      const p = friends[i];
      doll.visible = shadow.visible = !round.caught.includes(i);
      doll.position.set(p.x, p.y, p.z);
      doll.rotation.set(0.045, -p.x * 0.105, (i % 2 === 0 ? -1 : 1) * 0.081);
      doll.scale.setScalar(1);
    });
  }
  function aim(nx, nz, message, animate = false) {
    cancelAnimationFrame(glide);
    const fromX = c.wrist.position.x,
      fromZ = c.wrist.position.z;
    x = clamp(nx, -1.83, 1.83);
    z = clamp(nz, -1.48, parkDepth);
    const { kind, index } = round.grip(x, z);
    c.marker.visible = kind === "catch";
    c.marker.position.set(x, 2.57 - z * 0.44, z + 0.67);
    if (animate && !reduced.matches) {
      const start = performance.now();
      const move = (now) => {
        if (
          pad.hidden ||
          renderer.domElement.parentElement !== pad.parentElement ||
          renderer.domElement.style.visibility === "hidden"
        ) {
          crane(x, reach, z, 0);
          return;
        }
        const t = smooth(now - start, 0, 260);
        crane(
          lerp(fromX, x, t),
          reach,
          lerp(fromZ, z, t),
          0,
          Math.sin(t * Math.PI) * (x - fromX) * 0.053,
        );
        render();
        if (t < 1) glide = requestAnimationFrame(move);
      };
      glide = requestAnimationFrame(move);
    } else crane(x, reach, z, 0);
    const line =
      kind === "catch"
        ? friends[index].name + " 위예요. 집게를 내려 봐요."
        : "집게를 끌어 인형 한가운데를 맞춰 봐요.";
    hint.textContent = message || line;
    pad.setAttribute("aria-label", line + " 방향키로 이동하고 엔터로 뽑아요.");
    render();
  }
  function reset(message) {
    if (round.complete) {
      round.reset();
      store("plush", []);
    }
    holding = null;
    angle = 0;
    c.g.visible = true;
    c.button.position.y = 1.5;
    c.g.position.y = 0;
    c.g.scale.setScalar(1);
    grab.textContent = "집게 내리기";
    place();
    updateScore();
    aim(0, round.caught.length ? parkDepth : 0, message);
  }

  function showPrize(i, save) {
    if (save) {
      round.collect(i);
      store("plush", round.caught);
    }
    holding = i;
    const toy = c.targets[i].doll;
    c.g.visible = false;
    scene.add(toy);
    toy.position.set(0, closeUpY(i), 0);
    toy.rotation.set(0.055, -0.12, 0.036);
    toy.scale.setScalar(closeUpScale(i));
    angle = toy.rotation.y;
    hint.textContent = friends[i].line;
    pad.setAttribute("aria-label", friends[i].name + " 인형을 좌우로 돌려 보세요.");
    grab.textContent = round.complete ? "새로 채우기" : "다음 인형 뽑기";
    updateScore();
    render();
  }
  function play() {
    if (playing) return;
    cancelAnimationFrame(glide);
    swipe = null;
    if (holding !== null) {
      c.g.add(c.targets[holding].doll);
      reset("다음 인형을 누르거나 집게를 끌어 봐요.");
      resize();
      return;
    }
    const { kind, index } = round.grip(x, z);
    const hit = kind === "catch",
      p = friends[index],
      target = c.targets[index];
    const initialTilt = target?.doll.rotation.z ?? 0;
    const duration = hit ? 3560 : 1710;
    const start = performance.now();
    playing = true;
    lock(true);
    c.marker.visible = false;
    grab.textContent = "집는 중…";
    hint.textContent = "조금만 더, 조금만 더…";

    function motion(now) {
      const t = reduced.matches ? 1 : clamp((now - start) / duration, 0, 1);
      const u = t * duration;
      const lower = smooth(u, 45, 665);
      const lift = smooth(u, 886, 1590);
      const hold = smooth(u, 648, 888) - smooth(u, hit ? 2100 : 1200, hit ? 2300 : 1460);
      const travel = hit ? smooth(u, 1560, 2120) : 0;
      const release = smooth(u, 2210, 2670);
      const shake = Math.sin(lift * Math.PI) * 0.072;
      const cx = lerp(x, 0, travel),
        cz = lerp(z, 1.24, travel);
      const cy = lerp(reach, (p?.y ?? 2.46) + height(index), lower - lift);
      c.button.position.y = 1.5 - 0.12 * Math.sin(Math.PI * smooth(u, 0, 295));
      crane(cx, cy, cz, hold, shake);
      if (target) {
        const { doll, shadow } = target;
        const pull = smooth(u, 730, 982);
        const lost = kind === "slip" ? smooth(u, 1145, 1513) : 0;
        const sway = Math.sin(travel * Math.PI * 2);
        const follow = pull * (1 - lost);
        doll.position.x = lerp(p.x, cx, follow) + 0.119 * sway;
        doll.position.z = lerp(p.z, cz, follow);
        doll.position.y = lerp(p.y, cy - height(index), follow);
        doll.rotation.z =
          lerp(initialTilt, 0.055, follow) + shake * 2 + sway * 0.22 + (x - p.x) * follow * 0.77;
        doll.scale.set(1 - 0.072 * hold, 1 + 0.033 * hold, 1);
        shadow.visible = lift < 0.06 || lost > 0.95;
        if (hit && release > 0) {
          const out = smooth(u, 2620, 2980);
          const size = 1 - 0.45 * smooth(u, 2220, 2550);
          doll.scale.setScalar(size);
          doll.position.y =
            lerp(reach - height(index), 0.93, release * release) + 0.09 * Math.sin(out * Math.PI);
          doll.position.z += out * 1.13;
          doll.rotation.x = -0.249 * Math.sin(release * Math.PI);
        }
        if (kind === "slip") doll.position.y += 0.12 * Math.sin(Math.PI * smooth(u, 1513, 1690));
      }
      // Carry the same doll out of the hatch and into the viewer's hands.
      if (hit && u > 3020) {
        const toy = target.doll;
        const close = smooth(u, 3020, duration);
        const retreat = smooth(u, 3050, 3400);
        if (toy.parent !== scene) scene.add(toy);
        toy.position.set(
          lerp(-0.156, 0, close),
          lerp(0.93, closeUpY(index), close),
          2.37 * (1 - close) + 1.8 * Math.sin(Math.PI * close),
        );
        toy.rotation.set(
          0.055 * close,
          lerp(-0.066, -0.12, close) + 0.4 * Math.sin(2 * Math.PI * close),
          0.036,
        );
        toy.scale.setScalar(lerp(0.55, closeUpScale(index), close));
        c.g.position.y = retreat * 6;
        c.g.scale.setScalar(1 - 0.99 * retreat);
        c.g.visible = retreat < 1;
      }
      if (t < 1) {
        render();
        requestAnimationFrame(motion);
        return;
      }
      playing = false;
      lock(false);
      if (hit) showPrize(index, true);
      else {
        place();
        grab.textContent = "집게 내리기";
        aim(
          x,
          z,
          kind === "slip"
            ? "앗, 미끄러졌어요! 조금 더 가운데로요."
            : "빈손이에요. 인형을 톡 눌러 보세요.",
        );
      }
      resize();
    }
    requestAnimationFrame(motion);
  }

  // Work in projected screen space for taps, including on narrow phones.
  function screen(x, y, z) {
    const pt = c.g.localToWorld(new T.Vector3(x, y, z)).project(camera);
    return [((pt.x + 1) * pad.clientWidth) / 2, ((1 - pt.y) * pad.clientHeight) / 2];
  }
  function tap(px, py) {
    const at = (x, y, z) => {
      const [sx, sy] = screen(x, y, z);
      return Math.hypot(px - sx, py - sy);
    };
    const unit = screen(1, 2, 0)[0] - screen(0, 2, 0)[0];
    if (at(1.675, 1.57, 2.32) < 0.63 * unit) {
      play();
      return;
    }
    let nearest = 0.89 * unit,
      pick;
    for (const [i, p] of friends.entries()) {
      if (round.caught.includes(i)) continue;
      const d = at(p.x, p.y + 0.141, p.z);
      if (d < nearest) {
        nearest = d;
        pick = p;
      }
    }
    if (pick) aim(pick.x, pick.z, null, true);
    else aim((px - pad.clientWidth / 2) / unit, z);
  }
  pad.onpointerdown = (e) => {
    if (playing || !e.isPrimary) return;
    pad.setPointerCapture(e.pointerId);
    swipe = { id: e.pointerId, px: e.clientX, py: e.clientY, x, z, angle, moved: false };
  };
  pad.onpointermove = (e) => {
    if (!swipe || swipe.id !== e.pointerId || playing) return;
    const dx = e.clientX - swipe.px,
      dy = e.clientY - swipe.py;
    if (Math.hypot(dx, dy) < 4 && !swipe.moved) return;
    swipe.moved = true;
    if (holding !== null) {
      angle = swipe.angle + dx * 0.022;
      c.targets[holding].doll.rotation.y = angle;
      render();
    } else {
      const scale = screen(1, reach, 0)[0] - screen(0, reach, 0)[0];
      // A sideways first swipe from the return chute goes along the front row.
      const fromChute = swipe.z === parkDepth && Math.abs(dy) < 0.3 * scale;
      aim(swipe.x + dx / scale, fromChute ? 0 : swipe.z + dy / scale);
    }
  };
  pad.onpointerup = (e) => {
    if (!swipe || e.pointerId !== swipe.id) return;
    const select = !swipe.moved && holding === null;
    swipe = null;
    const rect = pad.getBoundingClientRect();
    if (select) tap(e.clientX - rect.left, e.clientY - rect.top);
  };
  pad.onlostpointercapture = pad.onpointercancel = () => {
    swipe = null;
  };
  pad.onkeydown = (e) => {
    if (playing || (e.repeat && ["Enter", " "].includes(e.key))) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Home", "Enter", " "].includes(e.key))
      return;
    e.preventDefault();
    if (e.key === "Enter" || e.key === " ") return play();
    if (holding !== null) {
      angle += e.key === "ArrowLeft" ? -0.3 : 0.3;
      c.targets[holding].doll.rotation.y = angle;
      render();
    } else if (e.key === "Home") aim(0, 0);
    else
      aim(
        x + ({ ArrowRight: 0.25, ArrowLeft: -0.25 }[e.key] || 0),
        z + ({ ArrowUp: -0.25, ArrowDown: 0.25 }[e.key] || 0),
      );
  };
  grab.onclick = play;
  if (round.complete) showPrize(round.caught.at(-1), false);
  else reset("인형을 톡 누르거나 집게를 끌어 봐요.");
  return { resize };
}
