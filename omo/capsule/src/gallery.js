import { player } from "./play/player.js";
import * as T from "three";
import { toy } from "./studio.js";
import { toys } from "./data.js";

const $ = (s) => document.querySelector(s);
export function gallery(renderer, light, dispenser, spin, drawHome, store, read) {
  const result = $("#result"),
    album = $("#album"),
    canvas = renderer.domElement;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 1, 0.1, 40);
  light(scene);
  const saved = read("liked", []);
  const liked = new Set(Array.isArray(saved) ? saved.filter((n) => Number.isInteger(n) && toys[n]) : []);
  let tab = "all",
    index = 0,
    figure,
    job,
    pointer = null,
    origin = false;
  const thumbnails = new Map();
  function status() {
    $("#counter").innerHTML = "뽑은 장난감 &nbsp;<b>" + dispenser.count + "</b> / 30";
    $("#saved").setAttribute("aria-pressed", String(liked.size > 0));
    $("#like").setAttribute("aria-pressed", String(liked.has(index)));
    $("#like").setAttribute("aria-label", liked.has(index) ? "찜 해제" : "찜하기");
  }
  function fit(w, h, resolution, scale = 1) {
    renderer.setPixelRatio(resolution);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0.55, Math.max(5.64, 5.75 / camera.aspect) * scale);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }
  function model(i) {
    if (figure) scene.remove(figure);
    figure = toy(i);
    figure.rotation.order = "YXZ";
    figure.rotation.y = -0.19;
    figure.rotation.x = 0.03;
    scene.add(figure);
  }
  const play = player(renderer, light, paint);
  $("#play-button").onclick = () => play.open(index);
  function paint() {
    if ($("#play").open) return play.fit();
    if (!result.open) return;
    const host = $("#display");
    fit(host.clientWidth, host.clientHeight, Math.min(2, window.devicePixelRatio));
    renderer.render(scene, camera);
  }
  function thumbnail(i, el) {
    if (!el?.isConnected) return;
    if (!thumbnails.has(i)) {
      fit(184, 184, 1, 1.03);
      model(i);
      renderer.render(scene, camera);
      const photo = document.createElement("canvas");
      photo.width = 184;
      photo.height = 184;
      photo.getContext("2d").drawImage(canvas, 0, 0, 184, 184);
      thumbnails.set(i, photo);
    }
    el.prepend(thumbnails.get(i));
  }
  function list() {
    cancelAnimationFrame(job);
    const ids = toys
      .map((_, i) => i)
      .filter(
        (i) => tab === "all" || (tab === "liked" ? liked.has(i) : dispenser.state.won.includes(i)),
      );
    for (const b of document.querySelectorAll("[data-tab]"))
      b.setAttribute("aria-pressed", String(tab === b.dataset.tab));
    const grid = $("#grid");
    grid.innerHTML =
      ids
        .map(
          (i) =>
            '<button data-id="' +
            i +
            '"><span class="mini">' +
            (liked.has(i) ? '<svg><use href="#heart"/></svg>' : "") +
            "</span><span>" +
            toys[i].name +
            "</span></button>",
        )
        .join("") ||
      "<p>" +
        (tab === "liked"
          ? "하트를 누른 장난감이 여기에 모여요."
          : "첫 캡슐을 뽑아 도감을 채워 보세요.") +
        "</p>";
    const todo = [];
    for (const btn of grid.querySelectorAll("button")) {
      const i = Number(btn.dataset.id);
      if (thumbnails.has(i)) thumbnail(i, btn.firstChild);
      else todo.push([i, btn.firstChild]);
    }
    function batch() {
      if (!album.open || result.open) return;
      for (let n = 0; n < 3 && todo.length; n++) thumbnail(...todo.shift());
      if (todo.length) job = requestAnimationFrame(batch);
    }
    batch();
  }
  function openAlbum(next) {
    tab = next;
    renderer.domElement.style.visibility = "hidden";
    album.showModal();
    album.scrollTop = 0;
    list();
  }
  function reveal(i, prize) {
    index = i;
    origin = prize;
    cancelAnimationFrame(job);
    $("#name").textContent = toys[i].name;
    $("#desc").textContent = toys[i].body;
    $("#badge").textContent = (prize ? "뽑기 성공!  " : "장난감 도감  ") + "No." + toys[i].id;
    $("#again span").textContent = prize ? "한 번 더 뽑기" : "도감으로";
    status();
    model(i);
    $("#display").append(canvas);
    canvas.style.visibility = "";
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", toys[i].name + " 모형 회전");
    result.showModal();
    result.scrollTop = 0;
    paint();
  }
  function back() {
    pointer = null;
    $("#viewport").append(canvas);
    canvas.setAttribute("role", "button");
    canvas.setAttribute("aria-label", "손잡이를 돌리거나 옆으로 밀어 기계를 둘러보세요");
    if (album.open) {
      canvas.style.visibility = "hidden";
      list();
    } else {
      canvas.style.visibility = "";
      drawHome();
    }
  }
  $("#like").onclick = () => {
    if (liked.has(index)) liked.delete(index);
    else liked.add(index);
    store("liked", [...liked]);
    status();
  };
  $("#catalog").onclick = () => openAlbum("all");
  $("#saved").onclick = () => openAlbum("liked");
  $(".tabs").onclick = (e) => {
    const btn = e.target.closest("[data-tab]");
    if (!btn) return;
    tab = btn.dataset.tab;
    album.scrollTop = 0;
    list();
  };
  $("#grid").onclick = (e) => {
    const btn = e.target.closest("[data-id]");
    if (btn) reveal(Number(btn.dataset.id), false);
  };
  $("#again").onclick = () => {
    result.close();
    if (origin) requestAnimationFrame(() => spin());
  };
  for (const d of [result, album]) {
    d.querySelector(".close").onclick = () => d.close();
    d.onclose = back;
    d.onclick = (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        d.close();
    };
  }
  const display = $("#display");
  display.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    display.setPointerCapture(e.pointerId);
    pointer = { x: e.clientX, y: e.clientY, ax: figure.rotation.y, ay: figure.rotation.x };
  };
  display.onpointermove = (e) => {
    if (!pointer || !e.isPrimary) return;
    figure.rotation.y = pointer.ax + (e.clientX - pointer.x) * 0.023;
    figure.rotation.x = T.MathUtils.clamp(pointer.ay + (e.clientY - pointer.y) * 0.018, -1.54, 1.54);
    renderer.render(scene, camera);
  };
  display.onlostpointercapture = () => {
    pointer = null;
  };
  display.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      figure.rotation.y += e.key === "ArrowLeft" ? -0.28 : 0.28;
    else figure.rotation.x += e.key === "ArrowUp" ? -0.25 : 0.25;
    paint();
  };
  status();
  return { reveal, paint, busy: () => album.open || result.open };
}
