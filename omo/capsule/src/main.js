import * as T from "three";
import { Dispenser } from "./logic.js";
import { gallery } from "./gallery.js";
import { studio, star, plastic, capsule, group, pi, tau } from "./studio.js";
import { machine } from "./machine.js";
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

const prizeScene = new T.Scene();
light(prizeScene);
const trophy = group(prizeScene);
const confetti = group(prizeScene);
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
function home() {
  if (ui.busy() || rolling) return;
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
const controls = ["#spin", "#saved", "#catalog"];
function state(name) {
  document.body.dataset.state = name;
  controls.forEach((s) => ($(s).disabled = name !== "ready"));
  $("#spin span").textContent = name === "rolling" ? "두근두근…" : "한 번 돌리기";
}
function setModel(c, item, slot) {
  c.root.remove(c.t);
  const m = capsule(item, slot);
  c.t = m.t;
  c.root.add(c.t);
  c.base.children.forEach((p, i) => (p.material = m.base.children[i].material));
}
const prize = capsule(0, 0);
trophy.add(prize.root);
function spin() {
  if (rolling || ui.busy()) return;
  const i = dispenser.start();
  if (i === null) return;
  rolling = true;
  state("rolling");
  cancelAnimationFrame(frame);
  const slot = dispenser.slot,
    selected = cabinet.holders[slot].mount;
  const selectedAngle = cabinet.knob.rotation.z,
    heading = cabinet.g.rotation.y;
  const twist = cabinet.g.rotation.x;
  const startScale = cabinet.g.scale.x;
  const startPosition = cabinet.g.position.clone();
  const length = reduced.matches ? 0.16 : 2.22;
  let prev = 0,
    started = null,
    committed = false;
  cabinet.rack.mix();
  setModel(prize, i, slot);
  function animate(now) {
    if (started === null) started = now;
    const elapsed = (now - started) / 1000;
    const t = clamp(elapsed / length, 0, 1);
    if (t >= 1 || reduced.matches) {
      if (!committed) {
        dispenser.finish();
        store("round", dispenser.state);
        cabinet.refill(dispenser.display);
      }
      selected.rotation.x = 0;
      rolling = false;
      renderer.autoClear = true;
      state("ready");
      home();
      ui.reveal(i, true);
      return;
    }
    const wind = smooth(t, 0, 0.33);
    cabinet.g.rotation.y = lerp(heading, -0.04, smooth(t, 0, 0.24));
    cabinet.g.rotation.x = lerp(twist, 0, smooth(t, 0, 0.24));
    cabinet.knob.rotation.z = lerp(selectedAngle, -tau, wind);
    const open = smooth(t, 0.21, 0.37) - smooth(t, 0.52, 0.66);
    cabinet.flap.rotation.x = -open * 1.04;
    while (prev + 1 / 180 <= t) {
      prev += 1 / 180;
      cabinet.step(1 / 90, Math.sin(prev * 38) * (1 - wind) * 0.14);
    }
    if (t < 0.3) {
      selected.rotation.x = -pi * smooth(t, 0.145, 0.3);
    } else {
      if (!committed) {
        dispenser.finish();
        store("round", dispenser.state);
        cabinet.refill(dispenser.display);
        committed = true;
      }
      selected.rotation.x = -pi * (1 - smooth(t, 0.3, 0.52));
    }
    const away = smooth(t, 0.485, 0.74);
    cabinet.g.position.copy(startPosition).multiplyScalar(1 - wind);
    cabinet.g.position.y += away * 5.55;
    cabinet.g.scale.setScalar(lerp(startScale, 1, wind) - away * 0.99);
    $("#shadow").style.opacity = String(1 - away);
    renderer.autoClear = true;
    renderer.render(scene, camera);
    if (t > 0.34) {
      const lift = smooth(t, 0.48, 0.76);
      const bounce = smooth(t, 0.34, 0.48);
      const open = smooth(t, 0.73, 0.905);
      const radius = lerp(0.335, 1.5, lift);
      trophy.position.set(
        0,
        0.83 - 0.29 * bounce + lift * 2.93 + 0.24 * Math.sin(bounce * Math.PI),
        2.34 - 0.9 * lift,
      );
      prize.root.scale.setScalar(radius);
      prize.root.rotation.set(
        0.12 + 0.4 * Math.sin(tau * lift),
        -0.18 + tau * (1 - lift),
        -0.2 * (1 - lift),
      );
      prize.top.position.set(0.32 * open, open * 3.82, 0);
      prize.top.rotation.z = -0.58 * open;
      prize.base.position.set(-0.32 * open, -open * 3.85, 0);
      prize.base.rotation.z = 0.44 * open;
      prize.t.rotation.y = 0.12 + open * 0.12;
      prize.t.scale.setScalar(
        lerp(Math.min(0.72, 0.86 / prize.t.geometry.boundingSphere.radius), 1.18, open),
      );
      confetti.visible = open > 0;
      const progress = smooth(t, 0.738, 1.012);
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
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(prizeScene, camera);
      renderer.autoClear = true;
    }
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
  if (ui.busy() || rolling) return;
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
  if (!e.isPrimary || rolling || ui.busy()) return;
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
  if (rolling || ui.busy()) return;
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
  if (rolling || ui.busy()) return;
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
    if (rolling || ui.busy() || drag) return;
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
canvas.tabIndex = 0;
canvas.setAttribute("role", "button");
canvas.setAttribute("aria-label", "손잡이를 돌리거나 옆으로 밀어 기계를 둘러보세요");
canvas.onkeydown = (e) => {
  if (ui.busy() || rolling) return;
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
home();
state("ready");
$("#loading").hidden = true;
