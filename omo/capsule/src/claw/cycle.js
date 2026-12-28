import { MathUtils } from "three";
import { grabCues } from "./feedback.js";
import { floorY } from "./pile.js";
import { clearance, reach, chute, liftStart, liftDuration, release, prizeAt, reveal } from "./motion.js";

const { lerp, smoothstep: smooth, clamp } = MathUtils;
const { sin, PI } = Math;
export const closeUpY = (i) => (i === 1 ? 3.25 : 3.59);
export const closeUpScale = (i) => (i === 1 ? 2.96 : 3.32);

// The balls nearest the plush move out of its way and settle again.
function disturb(balls, p, amount) {
  if (!p || amount < 0.001) return;
  for (const { ball, origin } of balls) {
    const dx = origin.x - p.x,
      dz = origin.z - p.z;
    const push = (1 - smooth(Math.hypot(dx, dz), 0.5, 1.25)) * amount;
    ball.position.x += dx * push;
    ball.position.y += 0.5 * push;
    ball.position.z += dz * push;
  }
}

// The pile owns every toy below the claw, including the one just dropped.
// Keep the contact shadow on the bed rather than moving it with a bouncing toy.
export function showPile(c, poses) {
  for (const { ball, origin } of c.balls) ball.position.copy(origin);
  c.targets.forEach(({ doll, shadow }, i) => {
    const p = poses[i];
    doll.visible = shadow.visible = !!p;
    if (!p) return;
    const ground = floorY(p.z);
    const height = p.y - ground;
    if (height < 0.25) disturb(c.balls, p, p.squeeze * 1.65);
    shadow.position.set(p.x, ground - 0.643, p.z);
    shadow.material.opacity = 0.52 * (1 - smooth(height, 0, 0.77));
    doll.position.set(p.x, p.y - p.squeeze * 0.42, p.z);
    doll.rotation.set(0.045 + p.pitch, -p.x * 0.105, p.tilt);
    doll.scale.set(1 + p.squeeze * 0.44, 1 - p.squeeze, 1 + p.squeeze * 0.35);
  });
}

export function grabCycle(c, scene, camera, drive, x, z, turn, feedback) {
  const { kind, index, from: p, slip } = turn;
  const hit = kind === "catch";
  const target = c.targets[index];
  const height = clearance(index);
  const approach = Math.hypot(drive.x - x, drive.z - z) > 0.05 ? 340 : 0;
  const duration = approach + (hit ? reveal + 640 : 2520);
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
    turn.advance(ms);
    showPile(c, turn.poses);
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

    const { doll } = target;
    const rock = hit ? 0 : sin(PI * lost);
    disturb(c.balls, p, 0.143 * sin(PI * smooth(ms, 780, 1340)) + 0.125 * rock);
    if (!hit) {
      const pinch = 0.075 * grip * (1 - lost);
      doll.scale.x *= 1 - pinch;
      doll.scale.y *= 1 + pinch * 0.45;
      return;
    }
    // showPile has applied the winch height and pinch rotation. Only the
    // trolley movement and pendulum sway are relative to that position.
    doll.position.x += (trackX - x + dx * 1.66) * pull;
    doll.position.z += (trackZ - z + dz * 1.66) * pull;
    doll.rotation.x -= pull * (0.095 + dz * 0.65);
    doll.rotation.y = -p.x * 0.105 + 0.092 * sin(PI * travel);
    doll.rotation.z += dx * 1.3;
    const pinch = (0.051 + 0.03 * lower) * grip;
    doll.scale.set(1 - pinch, 1 + pinch * 0.46, 1 - pinch * 0.54);
    if (ms < release) return;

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
