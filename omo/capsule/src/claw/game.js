import * as T from "three";
import { friends, Round } from "./round.js";
import { clawFeedback } from "./feedback.js";
import { buildCabinet } from "./cabinet.js";
import { Drive, reach, sideLimit, backLimit, parkDepth, refillAt, refillDuration } from "./motion.js";
import { closeUpY, closeUpScale, grabCycle, showPile } from "./cycle.js";

const { clamp } = T.MathUtils;
const $ = (selector) => document.querySelector(selector);

export function clawGame({ renderer, light, stars, read, store, reduced, lock }) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 60);
  const pad = $("#claw-pad"),
    grab = $("#grab"),
    hint = $("#aim-hint");
  const sparkle = stars.clone();
  scene.add(sparkle);
  const key = light(scene);
  key.castShadow = true;
  key.position.set(-3.5, 9.75, 4.2);
  key.target.position.y = 3.32;
  scene.add(key.target);
  Object.assign(key.shadow.camera, { left: -3.7, right: 3.7, top: 3.8, bottom: -3.8, near: 2, far: 16 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.017;
  key.shadow.bias = -0.00024;
  key.shadow.radius = 3;
  key.shadow.intensity = 0.84;
  const c = buildCabinet(scene);
  const feedback = clawFeedback(read, store, reduced);
  const round = new Round(read("plush", []), read("plushPile", null));
  let drive = new Drive();
  let last = 0;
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
    // Capsule and album scenes share this renderer.
    const shadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = true;
    renderer.render(scene, camera);
    renderer.shadowMap.enabled = shadows;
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

  function updateScore() {
    $("#claw-score b").textContent = String(round.caught.length);
  }
  function updateAim(nx, nz, message) {
    x = clamp(nx, -sideLimit, sideLimit);
    z = clamp(nz, backLimit, parkDepth);
    const { kind, index } = round.grip(x, z);
    c.marker.visible = kind === "catch";
    const p = round.poses[index];
    if (p) c.marker.position.set(p.x, p.y + 0.12, p.z + 0.69);
    const line =
      kind === "catch"
        ? friends[index].name + " 위예요. 집게를 내려 봐요."
        : "집게를 끌어 인형 한가운데를 맞춰 봐요.";
    if (hint.textContent !== (message || line)) {
      hint.textContent = message || line;
      pad.setAttribute("aria-label", line + " 방향키로 이동하고 엔터로 뽑아요.");
    }
  }
  function park() {
    feedback.motor(0);
    drive = new Drive(x, z);
    c.g.rotation.y = -0.066 - (reduced.matches ? 0 : x * 0.05);
    c.pose(x, reach, z, 0);
    c.stick.rotation.set(0, 0, 0);
  }
  function advance(now) {
    glide = 0;
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (
      pad.hidden ||
      renderer.domElement.parentElement !== pad.parentElement ||
      renderer.domElement.style.visibility === "hidden"
    ) {
      swipe = null;
      feedback.stop();
      park();
      return;
    }
    const lever = swipe?.lever;
    if (lever) {
      const speed = 2.36 * Math.min(dt, 0.08);
      updateAim(x + lever.x * speed, z + lever.z * speed);
    }
    if (reduced.matches) park();
    else {
      drive.step(x, z, dt);
      feedback.motor(Math.hypot(drive.vx, drive.vz));
    }
    if (!lever && drive.settled(x, z)) {
      park();
    } else {
      if (!reduced.matches) c.g.rotation.y = -0.066 - drive.x * 0.05;
      c.pose(drive.x, reach, drive.z, 0, drive.dx, drive.dz);
      c.stick.rotation.z = -0.53 * (lever?.x ?? clamp(drive.vx / 6, -1, 1));
      c.stick.rotation.x = 0.53 * (lever?.z ?? clamp(drive.vz / 6, -1, 1));
      glide = requestAnimationFrame(advance);
    }
    render();
  }
  function startDrive() {
    if (glide) return;
    last = performance.now();
    glide = requestAnimationFrame(advance);
  }
  function aim(nx, nz, message) {
    updateAim(nx, nz, message);
    if (reduced.matches || message) {
      park();
      render();
    } else startDrive();
  }
  function reset(message) {
    const refill = round.complete && !reduced.matches;
    if (round.complete) {
      round.reset();
      store("plush", []);
      store("plushPile", round.snapshot());
    }
    holding = null;
    angle = 0;
    c.g.visible = true;
    c.button.position.y = 1.5;
    c.g.position.y = 0;
    c.flap.rotation.x = 0;
    grab.textContent = "집게 내리기";
    if (refill) {
      const drop = (ms) =>
        showPile(
          c,
          round.poses.map((p, i) => refillAt(p, i, ms)),
        );
      drop(0);
      animate(refillDuration, drop, () => updateAim(x, z, message));
    } else showPile(c, round.poses);
    updateScore();
    aim(0, round.caught.length ? parkDepth : 0, message);
    if (refill) c.marker.visible = false;
  }

  function showPrize(i, save) {
    if (save) {
      round.collect(i);
      store("plush", round.caught);
      store("plushPile", round.snapshot());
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
    glide = 0;
    c.stick.rotation.set(0, 0, 0);
    swipe = null;
    if (holding !== null) {
      c.g.add(c.targets[holding].doll);
      reset("다음 인형을 누르거나 집게를 끌어 봐요.");
      resize();
      return;
    }
    const turn = round.begin(x, z);
    const { kind, index } = turn;
    feedback.unlock();
    feedback.impact(
      reduced.matches ? { catch: "grip", slip: "slip", miss: "empty" }[kind] : "press",
      true,
    );
    const cycle = grabCycle(c, scene, camera, drive, x, z, turn, feedback);
    c.marker.visible = false;
    grab.textContent = "집는 중…";
    hint.textContent = "조금만 더, 조금만 더…";
    animate(cycle.duration, cycle.sample, () => {
      if (kind === "catch") showPrize(index, true);
      else {
        store("plushPile", round.snapshot());
        showPile(c, round.poses);
        grab.textContent = "집게 내리기";
        aim(
          x,
          z,
          kind === "slip"
            ? "앗, 미끄러졌어요! 조금 더 가운데로요."
            : "빈손이에요. 인형을 톡 눌러 보세요.",
        );
      }
    });
  }

  function animate(duration, sample, finish) {
    const start = performance.now();
    playing = true;
    lock(true);
    function motion(now) {
      const elapsed = reduced.matches ? duration : Math.max(0, now - start);
      sample(elapsed);
      if (elapsed < duration) {
        render();
        requestAnimationFrame(motion);
        return;
      }
      playing = false;
      lock(false);
      finish();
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
    for (const p of round.poses) {
      if (!p) continue;
      const d = at(p.x, p.y + 0.141, p.z);
      if (d < nearest) {
        nearest = d;
        pick = p;
      }
    }
    if (pick) aim(pick.x, pick.z);
    else aim((px - pad.clientWidth / 2) / unit, z);
  }
  pad.onpointerdown = (e) => {
    if (playing || !e.isPrimary) return;
    pad.setPointerCapture(e.pointerId);
    swipe = { id: e.pointerId, px: e.clientX, py: e.clientY, x, z, angle, moved: false };
    if (holding !== null) return;
    feedback.unlock();
    const rect = pad.getBoundingClientRect();
    const [sx, sy] = screen(-1.675, 2.035, 2.317);
    const unit = screen(1, 2, 2.317)[0] - screen(0, 2, 2.317)[0];
    if (Math.hypot(e.clientX - rect.left - sx, e.clientY - rect.top - sy) < 0.55 * unit) {
      swipe.lever = { x: 0, z: 0, unit };
    }
  };
  pad.onpointermove = (e) => {
    if (!swipe || swipe.id !== e.pointerId || playing) return;
    const dx = e.clientX - swipe.px,
      dy = e.clientY - swipe.py;
    if (Math.hypot(dx, dy) < 4 && !swipe.moved) return;
    swipe.moved = true;
    if (swipe.lever) {
      const radius = Math.max(swipe.lever.unit * 0.71, Math.hypot(dx, dy));
      swipe.lever.x = dx / radius;
      swipe.lever.z = dy / radius;
      startDrive();
    } else if (holding !== null) {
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
    if (holding === null) feedback.unlock();
    const select = !swipe.lever && !swipe.moved && holding === null;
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
    if (holding === null) feedback.unlock();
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
  else reset("왼쪽 레버를 밀거나 인형을 톡 눌러 봐요.");
  return { resize, stop: feedback.stop };
}
