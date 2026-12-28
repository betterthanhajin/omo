import * as T from "three";
import { Dispenser } from "./logic.js";
import { gallery } from "./gallery.js";
import { studio, star, plastic, group, pi, tau } from "./studio.js";
import { machine } from "./machine.js";
import { clawGame } from "./claw/game.js";
import { trayArrival } from "./chute.js";
const $ = (s) => document.querySelector(s);
const dispenser = new Dispenser(read("round", null));
function createRenderer() {
  try {
    return new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (error) {
    document.body.dataset.state = "unsupported";
    $("#loading").textContent = "3D 화면을 열 수 없어요. Safari나 Chrome에서 다시 열어 주세요.";
    for (const b of document.querySelectorAll("button")) b.disabled = true;
    throw error;
  }
}
const renderer = createRenderer();
const light = studio(renderer);
const scene = new T.Scene();
light(scene);
const cabinet = machine(scene, dispenser.display);
const camera = new T.PerspectiveCamera(24, 1, 0.15, 80);
const canvas = renderer.domElement;
const viewport = $("#viewport");
viewport.append(canvas);
function fit(host) {
  const w = host.clientWidth,
    h = host.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1024 / Math.max(w, h)));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
function front() {
  fit(viewport);
  camera.position.set(0, 4.72, Math.max(17.6, 13.5 / camera.aspect));
  camera.lookAt(0, 3.49, 0);
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("omo3d-1-" + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function store(key, value) {
  try {
    localStorage.setItem("omo3d-1-" + key, JSON.stringify(value));
  } catch {}
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = T.MathUtils.clamp,
  smooth = T.MathUtils.smoothstep,
  lerp = T.MathUtils.lerp;
const stars = group(scene);
const yellow = plastic(0xffdc20, 0.22),
  white = plastic(0xfffbee, 0.25);
for (const [x, y, s, n, points] of [
  [-2.82, 5.34, 0.2, 0, 4],
  [2.78, 4.22, 0.235, 0, 4],
  [-2.92, 1.56, 0.158, 0, 4],
  [2.74, 5.92, 0.105, 1, 4],
  [-2.8, 3.54, 0.103, 1, 4],
  [2.83, 1.96, 0.14, 1, 4],
  [-2.56, 6.01, 0.04, 1, 4],
  [3.02, 3.8, 0.057, 1, 4],
  [-2.57, 1.1, 0.04, 1, 4],
  [2.57, 0.98, 0.052, 0, 4],
]) {
  const a = star(stars, n ? white : yellow, x, y, 0.34, s, points);
  a.rotation.set(0.12, 0.16, x * 0.04);
}
let rolling = false,
  drag = null,
  frame = 0;
const ui = gallery(renderer, light, dispenser, spin, home, store, read);

const confetti = group(scene);
confetti.visible = false;
const colors = [yellow, white, plastic(0xfa3e67), plastic(0x31ecc2)];
for (let i = 0; i < 22; i++) {
  const a = star(confetti, colors[i % 4], 0, 0, 0, 0.073 + (i % 3) * 0.034, i % 3 ? 4 : 5);
  a.rotation.z = i;
}
renderer.autoClear = false;
function clearRender() {
  renderer.autoClear = true;
  renderer.render(scene, camera);
}
let claw,
  playingClaw = false;

function chooseMachine(active) {
  if (rolling || ui.busy() || drag || document.body.dataset.state === "grabbing") return;
  cancelAnimationFrame(frame);
  if (!active) claw?.stop();
  playingClaw = active;
  $("#stage").classList.toggle("playing-claw", active);
  for (const id of ["capsule-copy", "spin", "counter"]) $("#" + id).hidden = active;
  for (const id of ["aim-hint", "claw-pad", "claw-actions", "claw-score"]) $("#" + id).hidden = !active;
  $("#to-claw").setAttribute("aria-pressed", String(active));
  $("#to-capsule").setAttribute("aria-pressed", String(!active));
  viewport.setAttribute("aria-label", active ? "OMO 인형뽑기 기계" : "OMO 캡슐 뽑기 기계");
  const hash = active ? "#claw" : "";
  if (location.hash !== hash && location.protocol !== "file:") {
    history.replaceState(null, "", location.pathname + location.search + hash);
  }
  if (active)
    claw ??= clawGame({
      renderer,
      light,
      stars,
      read,
      store,
      reduced,
      lock(busy) {
        state(busy ? "grabbing" : "ready");
      },
    });
  home();
}
function home() {
  if (ui.busy() || rolling) return;
  canvas.tabIndex = playingClaw ? -1 : 0;
  if (playingClaw) {
    canvas.setAttribute("role", "presentation");
    canvas.removeAttribute("aria-label");
    claw.resize();
    return;
  }
  $("#machine-title").textContent = "뭐가 나올까?";
  canvas.setAttribute("role", "button");
  canvas.setAttribute("aria-label", "손잡이를 돌리거나 옆으로 밀어 기계를 둘러보세요");
  front();
  stars.scale.x = Math.min(1, camera.aspect / 0.94);
  cabinet.g.rotation.set(0, -0.103, 0);
  cabinet.knob.rotation.z = 0;
  cabinet.flap.rotation.x = 0;
  cabinet.g.position.set(0, 0, 0);
  cabinet.g.scale.setScalar(1);
  $("#shadow").style.opacity = "1";
  cabinet.step(1 / 90);
  clearRender();
}
const controls = ["#spin", "#saved", "#catalog", "#to-capsule", "#to-claw", "#grab"];
function state(name) {
  document.body.dataset.state = name;
  controls.forEach((s) => ($(s).disabled = name !== "ready"));
  $("#spin span").textContent = name === "rolling" ? "두근두근…" : "한 번 돌리기";
}
function spin() {
  if (playingClaw || rolling || ui.busy()) return;
  const i = dispenser.start();
  if (i === null) return;
  rolling = true;
  state("rolling");
  cancelAnimationFrame(frame);
  const slot = dispenser.slot,
    selectedAngle = cabinet.knob.rotation.z,
    heading = cabinet.g.rotation.y,
    twist = cabinet.g.rotation.x,
    startScale = cabinet.g.scale.x,
    startPosition = cabinet.g.position.clone();
  let prev = 0,
    started = null,
    motion = null;
  const revealPosition = new T.Vector3(0, 3.47, 1.44);
  const revealRotation = new T.Quaternion().setFromEuler(new T.Euler(0.12, -0.18, 0));
  let trayPosition, trayRotation, trayScale, toyScale;
  cabinet.rack.mix();

  function animate(now) {
    if (started === null) started = now;
    const t = clamp((now - started) / 2530, 0, 1);
    if (t >= 1 || reduced.matches) {
      motion?.restore();
      dispenser.finish();
      store("round", dispenser.state);
      cabinet.refill(dispenser.display);
      confetti.visible = false;
      rolling = false;
      state("ready");
      home();
      ui.reveal(i, true);
      return;
    }

    const wind = smooth(t, 0, 0.32);
    cabinet.g.rotation.y = lerp(heading, -0.04, smooth(t, 0, 0.17));
    cabinet.g.rotation.x = lerp(twist, 0, smooth(t, 0, 0.17));
    cabinet.g.position.copy(startPosition).multiplyScalar(1 - wind);
    cabinet.g.scale.setScalar(lerp(startScale, 1, wind));
    cabinet.knob.rotation.z = lerp(selectedAngle, -tau, wind);
    while (prev + 1 / 180 <= t) {
      prev += 1 / 180;
      cabinet.step(1 / 90, Math.sin(prev * 38) * (1 - wind) * 0.14);
    }
    if (t >= 0.17) {
      motion ??= cabinet.dispense(slot);
      if (t <= trayArrival) motion.step(t);
      else {
        const { root, top, base, t: toy } = motion.capsule;
        if (!trayPosition) {
          motion.step(trayArrival);
          scene.attach(root);
          trayPosition = root.position.clone();
          trayRotation = root.quaternion.clone();
          trayScale = root.scale.x;
          toyScale = toy.scale.x;
        }
        motion.swingFlap(t);
        const lift = smooth(t, trayArrival, 0.855);
        const away = smooth(t, 0.72, 0.885);
        const open = smooth(t, 0.85, 0.974);
        cabinet.g.position.y += away * 5.55;
        cabinet.g.scale.multiplyScalar(1 - away * 0.99);
        $("#shadow").style.opacity = String(1 - away);
        root.position.lerpVectors(trayPosition, revealPosition, lift);
        root.position.z += 0.47 * Math.sin(pi * lift);
        root.quaternion.slerpQuaternions(trayRotation, revealRotation, lift);
        root.scale.setScalar(lerp(trayScale, 1.5, lift));
        top.position.set(0.32 * open, open * 3.82, 0);
        top.rotation.z = -0.58 * open;
        base.position.set(-0.32 * open, -open * 3.85, 0);
        base.rotation.z = 0.44 * open;
        toy.rotation.y = 0.12 + open * 0.12;
        toy.scale.setScalar(lerp(toyScale, 1.18, open));
        confetti.visible = open > 0;
        const progress = smooth(t, 0.855, 1);
        confetti.children.forEach((s, j) => {
          const angle = j * 2.39996,
            r = (2 + (j % 4) * 0.315) * progress;
          s.position.set(
            Math.cos(angle) * r,
            3.6 + Math.sin(angle) * r + progress * (1 - progress) * 2,
            2.28,
          );
          s.scale.setScalar((0.06 + 0.043 * (j % 4)) * Math.sin(pi * progress));
          s.rotation.z = j + progress * (j % 2 ? 3 : -3.5);
        });
      }
    }
    clearRender();
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}
function point(e) {
  const r = canvas.getBoundingClientRect();
  const center = cabinet.knob.localToWorld(new T.Vector3(0, 0, 0.23)).project(camera);
  const x = e.clientX - (r.left + ((1 + center.x) * r.width) / 2),
    y = e.clientY - (r.top + ((1 - center.y) * r.height) / 2);
  return {
    cx: e.clientX,
    cy: e.clientY,
    angle: Math.atan2(y, x),
    over: Math.hypot(x, y) < Math.max(31, r.height * 0.111),
  };
}
function drawDrag() {
  if (playingClaw || ui.busy() || rolling) return;
  const { g } = cabinet;
  // Keep the camera framing stable when a corner swings towards the viewer.
  const margin = Math.min(
    0.18,
    0.105 * Math.abs(Math.sin(2 * (g.rotation.y + 0.103))) + 0.28 * Math.abs(g.rotation.x),
  );
  const pivot = new T.Vector3(0, 3.4, 0);
  g.scale.setScalar(1 - margin);
  g.position.copy(pivot).sub(
    pivot
      .clone()
      .applyEuler(g.rotation)
      .multiplyScalar(1 - margin),
  );
  clearRender();
}
canvas.onpointerdown = (e) => {
  if (playingClaw || !e.isPrimary || rolling || ui.busy()) return;
  cancelAnimationFrame(frame);
  canvas.setPointerCapture(e.pointerId);
  const p = point(e);
  drag = {
    ...p,
    id: e.pointerId,
    turn: p.over && Math.cos(cabinet.g.rotation.y) > 0.7,
    rot: cabinet.g.rotation.y,
    pitch: cabinet.g.rotation.x,
    twist: 0,
  };
};
canvas.onpointermove = (e) => {
  if (playingClaw || rolling || ui.busy()) return;
  if (!drag) {
    if (e.pointerType === "mouse") canvas.style.cursor = point(e).over ? "pointer" : "grab";
    return;
  }
  if (e.pointerId !== drag.id) return;
  const p = point(e);
  if (drag.turn) {
    const diff = p.angle - drag.angle;
    drag.twist += Math.atan2(Math.sin(diff), Math.cos(diff));
    drag.angle = p.angle;
    cabinet.knob.rotation.z = -clamp(drag.twist, -pi, pi * 1.92);
  } else {
    cabinet.g.rotation.y = drag.rot + (p.cx - drag.cx) * 0.014;
    cabinet.g.rotation.x = clamp(drag.pitch + (p.cy - drag.cy) * 0.006, -0.28, 0.4);
  }
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(drawDrag);
};
function release(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const turn = drag.turn;
  drag = null;
  if (playingClaw || rolling || ui.busy()) return;
  if (turn && e.type === "pointerup") {
    spin();
    return;
  }
  cabinet.knob.rotation.z = 0;
  // A quick swipe may end before the first animation frame has run.
  drawDrag();
  const start = performance.now(),
    y = cabinet.g.rotation.y + 0.103,
    angle = Math.atan2(Math.sin(y), Math.cos(y)),
    pitch = cabinet.g.rotation.x;
  const center = (now) => {
    if (playingClaw || ui.busy() || rolling || drag) return;
    const t = reduced.matches ? 1 : smooth((now - start) / 1000, 0.72, 1.33);
    cabinet.g.rotation.y = -0.103 + angle * (1 - t);
    cabinet.g.rotation.x = pitch * (1 - t);
    if (t > 0) drawDrag();
    if (t < 1) frame = requestAnimationFrame(center);
  };
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(center);
}
for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
  canvas.addEventListener(name, release);
canvas.onkeydown = (e) => {
  if (playingClaw || ui.busy() || rolling) return;
  if (["Enter", " "].includes(e.key)) {
    e.preventDefault();
    spin();
  } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    cabinet.g.rotation.y += e.key === "ArrowLeft" ? -0.26 : 0.26;
    drawDrag();
  }
};
window.addEventListener("resize", () => {
  if (ui.busy()) ui.paint();
  else if (!rolling) home();
});
canvas.addEventListener("webglcontextrestored", () => {
  if (ui.busy()) ui.paint();
  else home();
});
$("#spin").onclick = spin;
$("#to-claw").onclick = () => chooseMachine(true);
$("#to-capsule").onclick = () => chooseMachine(false);
chooseMachine(location.hash === "#claw");
state("ready");
$("#loading").hidden = true;
