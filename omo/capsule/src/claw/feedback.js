import { liftStart, release, landing, doorClosed } from "./motion.js";
import { cabinetAudio } from "./sound.js";

// Use the animation clock, including the time spent finishing an aim.
// Consume missed events on resume instead of replaying a burst of impacts.
export function grabCues(kind, index, slip, approach, emit) {
  const cues = [[liftStart - 50, kind === "miss" ? "empty" : "grip"]];
  if (kind === "catch") {
    cues.push([release, "open"], [landing(index), "land"], [doorClosed, "door"]);
  } else {
    if (kind === "slip") cues.push([liftStart + slip, "slip"]);
    cues.push([1970, "open"]);
  }
  let next = 0;
  return (elapsed) => {
    const now = elapsed - approach;
    while (next < cues.length && now >= cues[next][0]) {
      const [time, name] = cues[next++];
      if (now - time < 140) emit(name);
    }
  };
}

const pulses = { press: 9, grip: 17, empty: 8, slip: 7, land: 22 };
export function clawFeedback(read, store, reduced) {
  const soundButton = document.querySelector("#claw-sound");
  const vibrationButton = document.querySelector("#claw-vibration");
  const Context = window.AudioContext || window.webkitAudioContext;
  soundButton.hidden = !Context;
  vibrationButton.hidden = typeof navigator.vibrate !== "function";
  let sound = !!Context && read("clawSound", true) === true;
  let vibration = !vibrationButton.hidden && read("clawVibration", !reduced.matches) === true;
  let ctx, audio;

  function reflect() {
    soundButton.setAttribute("aria-pressed", String(sound));
    vibrationButton.setAttribute("aria-pressed", String(vibration));
    soundButton.title = sound ? "효과음 끄기" : "효과음 켜기";
    vibrationButton.title = vibration ? "진동 끄기" : "진동 켜기";
  }
  function pulse(ms) {
    if (!vibration || !ms || document.hidden) return;
    try {
      if (navigator.vibrate(ms)) return;
    } catch {
      // A browser may expose vibration but block it in an embedded page.
    }
    vibration = false;
    vibrationButton.hidden = true;
  }
  function disableAudio() {
    sound = false;
    stop();
    reflect();
  }
  // Some browsers only unlock Web Audio inside the original input event.
  function unlock() {
    if (!sound || document.hidden) return;
    try {
      if (!ctx || ctx.state === "closed") {
        ctx = new Context();
        audio = cabinetAudio(ctx);
      }
      if (ctx.state !== "running") ctx.resume().catch(disableAudio);
    } catch {
      disableAudio();
    }
  }
  // Output can fail even after unlocking (for example, on a route change).
  // A failed source must not break the animation loop or scoring.
  function play(name, gesture = false) {
    if (!sound || !audio || document.hidden || (!gesture && ctx.state !== "running")) return;
    try {
      audio.play(name);
    } catch {
      disableAudio();
    }
  }
  function impact(name, gesture = false) {
    play(name, gesture);
    pulse(pulses[name]);
  }
  function motor(speed, hoist = false) {
    if (!sound || document.hidden || ctx?.state !== "running") return;
    try {
      audio.drive(speed, hoist);
    } catch {
      disableAudio();
    }
  }
  function stop() {
    try {
      audio?.stop();
    } catch {
      audio = null;
      ctx = null;
    }
  }
  soundButton.onclick = () => {
    sound = !sound;
    store("clawSound", sound);
    if (sound) {
      unlock();
      play("press", true);
    } else stop();
    reflect();
  };
  vibrationButton.onclick = () => {
    vibration = !vibration;
    store("clawVibration", vibration);
    if (vibration) pulse(12);
    reflect();
  };
  reflect();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.addEventListener("pagehide", stop);
  return { unlock, impact, motor, stop };
}
