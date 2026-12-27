import * as T from "three";
import { createStage, scenes } from "./stage.js";
import { gesture } from "./gesture.js";
import { toys } from "../data.js";

export function player(renderer, light, restore) {
  const dialog = document.querySelector("#play");
  const host = dialog.querySelector("#world");
  const message = dialog.querySelector("#clue");
  const bar = dialog.querySelector("#actions");
  const canvas = renderer.domElement;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 30);
  camera.position.z = 12;
  light(scene);

  // Keep the shadow footprint short even when a piece floats above the board.
  const key = scene.children.find((light) => light.isDirectionalLight);
  key.position.set(-2, 3, 16);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.intensity = 0.42;
  key.shadow.normalBias = 0.027;
  key.shadow.bias = -0.00035;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 8, far: 25 });
  key.shadow.camera.updateProjectionMatrix();
  let ctx, game, job, last, index, pointer, elapsed, guide;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function fit() {
    if (!dialog.open) return;
    const w = host.clientWidth;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 840 / w));
    renderer.setSize(w, w, false);
  }
  function frame(now) {
    if (!dialog.open) return;
    job = requestAnimationFrame(frame);
    const delta = (now - last) / 1000;
    if (pointer === null && delta < (reduceMotion.matches ? 0.049 : 0.031)) return;
    last = now;
    // Skip time spent in a background tab instead of simulating every missed frame.
    const dt = Math.min(delta, 0.08);
    game.tick?.(dt, (elapsed += dt));
    guide?.tick(elapsed);
    renderer.render(scene, camera);
  }
  function stop() {
    cancelAnimationFrame(job);
    pointer = null;
    game?.dispose?.();
    if (ctx) {
      scene.remove(ctx.root);
      ctx.release();
    }
    game = ctx = guide = null;
    renderer.shadowMap.enabled = false;
    bar.replaceChildren();
    message.textContent = "";
  }
  function start() {
    stop();
    let cue;
    ctx = createStage({
      hint(...coords) {
        cue = coords;
      },
      say(text) {
        if (message.textContent !== text) message.textContent = text;
      },
      buttons(actions) {
        bar.replaceChildren(
          ...actions.map(([label, act]) => {
            const button = document.createElement("button");
            button.textContent = label;
            button.onclick = () => {
              guide?.hide();
              const focused = document.activeElement === button;
              act();
              if (focused && !button.isConnected)
                bar.firstElementChild?.focus({ preventScroll: true });
            };
            return button;
          }),
        );
      },
    });
    scene.add(ctx.root);
    game = scenes[index + 1](ctx);
    renderer.shadowMap.enabled = true;
    ctx.root.traverse((m) => {
      if (!m.isMesh || m.material.transparent) return;
      m.castShadow = true;
      m.receiveShadow = true;
    });
    if (cue) guide = gesture(ctx, cue, reduceMotion.matches);
    fit();
    elapsed = 0;
    last = performance.now() - 50;
    frame(performance.now());
    dialog.scrollTop = 0;
  }
  const point = (e) => {
    const b = host.getBoundingClientRect();
    const bound = (n) => T.MathUtils.clamp(n, -3, 3);
    return {
      x: bound(((e.clientX - b.left) * 6) / b.width - 3),
      y: bound(3 - ((e.clientY - b.top) * 6) / b.height),
      time: e.timeStamp / 1000,
    };
  };
  host.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || !game) return;
    host.setPointerCapture(e.pointerId);
    guide?.hide();
    pointer = e.pointerId;
    game.down?.(point(e));
  };
  host.onpointermove = (e) => {
    if (e.pointerId === pointer) game.move?.(point(e));
  };
  host.onpointerup = (e) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    game.up?.(point(e));
  };
  host.onpointercancel = host.onlostpointercapture = (e) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    game.cancel?.();
  };
  dialog.querySelector("#restart").onclick = start;
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.onclose = () => {
    stop();
    document.querySelector("#display").append(canvas);
    canvas.setAttribute("aria-label", toys[index].name + " 모형 회전");
    restore();
  };
  return {
    fit,
    open(i) {
      index = i;
      dialog.querySelector("h2").textContent = toys[i].name;
      host.append(canvas);
      canvas.style.cursor = "";
      canvas.setAttribute("aria-label", toys[i].name + " 놀이판");
      dialog.showModal();
      start();
    },
  };
}
