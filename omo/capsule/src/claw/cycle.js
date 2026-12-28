import { MathUtils } from "three";
import { grabCues } from "./feedback.js";
import { friends } from "./round.js";
import {
  clearance,
  reach,
  chute,
  liftStart,
  liftDuration,
  slipAt,
  slipTime,
  release,
  prizeAt,
  reveal,
} from "./motion.js";

const { lerp, smoothstep: smooth, clamp } = MathUtils;
const { sin, PI } = Math;
export const closeUpY = (i) => (i === 1 ? 3.25 : 3.59);
export const closeUpScale = (i) => (i === 1 ? 2.96 : 3.32);

// The balls nearest the plush move out of its way and settle again.
function disturb(balls, p, amount) {
  for (const { ball, origin } of balls) {
    const dx = origin.x - p.x,
      dz = origin.z - p.z;
    const push = (1 - smooth(Math.hypot(dx, dz), 0.5, 1.25)) * amount;
    ball.position.set(origin.x + dx * push, origin.y + 0.41 * Math.abs(push), origin.z + dz * push);
  }
}

export function grabCycle(c, scene, camera, drive, x, z, { kind, index }, feedback) {
  const hit = kind === "catch";
  const p = friends[index],
    target = c.targets[index];
  const tilt = target?.doll.rotation.z ?? 0;
  const height = clearance(index);
  const distance = p ? Math.hypot(x - p.x, z - p.z) : 0;
  const slip = slipTime(distance);
  const approach = Math.hypot(drive.x - x, drive.z - z) > 0.05 ? 340 : 0;
  const duration = approach + (hit ? reveal + 640 : 2210);
  const cues = grabCues(kind, index, slip, approach, feedback.impact);
  let previous = 0;
  let lastX = drive.x,
    lastZ = drive.z,
    lastY = reach;

  function sample(elapsed) {
    // An immediate second tap can start the grab before the motor arrives.
    const dt = (elapsed - previous) / 1000;
    drive.step(x, z, dt);
    previous = elapsed;
    const ms = elapsed - approach;
    const down = smooth(ms, 50, 780);
    const lifted = ms - liftStart;
    const pull = smooth(ms, 806, liftStart + 140);
    const lost = hit ? 0 : smooth(lifted, slip, slip + 280);
    const lift = smooth(lifted, 0, liftDuration);
    const grip = smooth(ms, 756, 1080) - (hit ? smooth(ms, 2610, 2900) : smooth(ms, 1580, 2020));
    const travel = hit ? smooth(ms, 1830, 2590) : 0;
    const trackX = lerp(drive.x, 0, travel),
      trackZ = lerp(drive.z, chute, travel);
    const lower = down - lift;
    const cy = lerp(reach, (p?.y ?? 2.46) + height, lower) - 0.049 * sin(PI * smooth(ms, 759, 946));
    // Follow the actual rail and cable speeds, excluding the pendulum sway.
    const distanceMoved = Math.hypot(trackX - lastX, trackZ - lastZ, cy - lastY);
    feedback.motor(dt > 0 && elapsed < duration ? distanceMoved / dt : 0, lower > 0);
    cues(elapsed);
    lastX = trackX;
    lastZ = trackZ;
    lastY = cy;
    // The load lags on acceleration and swings through at the end of the rail.
    const swing = -0.064 * sin(2 * PI * travel) + 0.044 * sin(PI * smooth(ms, 2590, 3030));
    const dx = drive.dx - x * swing,
      dz = drive.dz + (chute - z) * swing;
    c.button.position.y = 1.5 - 0.111 * sin(PI * smooth(elapsed, 0, 295));
    c.g.rotation.y = -0.066 - trackX * 0.05;
    // On contact the suspended wrist deflects before the plush moves.
    // After a slip the empty jaws can close all the way.
    const nudge = hit ? 1 : 0.44;
    const deflect = smooth(ms, 380, 744) * (0.82 - nudge * pull * 0.82) * (1 - lost);
    const headX = dx + ((p?.x ?? x) - x) * deflect;
    const headZ = dz + ((p?.z ?? z) - z) * deflect;
    const empty = target ? lost : 1;
    c.pose(trackX, cy, trackZ, grip * (1 + 0.58 * empty), headX, headZ);
    const zoom = smooth(ms, 80, 970) - smooth(ms, hit ? 2400 : 1530, hit ? 3150 : 2180);
    camera.zoom = 1 + 0.136 * zoom;
    camera.lookAt(0.125 * trackX * zoom, 3.62 - 0.36 * lower * zoom, 0);
    camera.updateProjectionMatrix();
    if (!target) return;

    const { doll, shadow } = target;
    const follow = pull * (1 - lost);
    const rise = hit
      ? Math.max(0, cy - height - p.y) * pull
      : slipAt(lifted, distance, reach - height - p.y);
    const pinch = (0.051 + 0.03 * lower) * grip * (1 - lost);
    const rock = hit ? 0 : sin(PI * lost);
    doll.position.set(
      lerp(p.x, trackX + dx * 1.66, follow * nudge),
      p.y + rise - 0.046 * sin(PI * smooth(ms, 755, 1110)),
      lerp(p.z, trackZ + dz * 1.66, follow * nudge),
    );
    doll.rotation.set(
      0.045 - follow * (0.095 + dz * 0.65) + (z - p.z) * rock * 0.44,
      -p.x * 0.105 + 0.092 * sin(PI * travel),
      lerp(tilt, 0.034, follow) + dx * 1.3 + (x - p.x) * (follow * 0.38 + rock * 0.41),
    );
    doll.scale.set(1 - pinch, 1 + pinch * 0.46, 1 - pinch * 0.54);
    shadow.material.opacity = 0.52 * (1 - smooth(rise, 0, 0.6));
    disturb(c.balls, p, 0.143 * sin(PI * smooth(ms, 780, 1340)) + 0.125 * rock);
    if (!hit || ms < release) return;

    const prize = prizeAt(ms, index);
    const free = smooth(ms, release, release + 358);
    c.flap.rotation.x = -prize.door;
    doll.position.set(dx * 1.66 * (1 - free), prize.y, prize.z + dz * 1.66 * (1 - free));
    doll.rotation.x = doll.rotation.x * (1 - free) + prize.pitch;
    doll.rotation.y *= 1 - free;
    doll.rotation.z *= 1 - free;
    doll.scale.set(1 - pinch, prize.sy, prize.sz - pinch * 0.54);

    if (ms < reveal) return;
    // Continue from the exact tray position into the interactive close-up.
    const close = smooth(ms, reveal, reveal + 640);
    const retreat = smooth(ms, reveal + 50, reveal + 560);
    const yaw = c.g.rotation.y;
    if (doll.parent !== scene) scene.add(doll);
    doll.position.set(
      sin(yaw) * prize.z * (1 - close),
      lerp(prize.y, closeUpY(index), close),
      Math.cos(yaw) * prize.z * (1 - close) + 1.8 * sin(PI * close),
    );
    doll.rotation.set(
      0.055 * close,
      lerp(yaw, -0.12, close) + 0.31 * sin(2 * PI * close),
      0.036 * close,
    );
    doll.scale.setScalar(lerp(1, closeUpScale(index), close));

    c.g.position.y = -8.5 * retreat;
    c.g.visible = retreat < 1;
  }
  return { duration, sample: (elapsed) => sample(clamp(elapsed, 0, duration)) };
}
