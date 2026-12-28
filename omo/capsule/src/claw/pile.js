import { MathUtils } from "three";
import {
  backLimit,
  sideLimit,
  clearance,
  reach,
  liftStart,
  liftDuration,
  slipTime,
  gravity,
} from "./motion.js";

const { clamp, smoothstep: smooth, lerp } = MathUtils;
// The soft collision hull is narrower front-to-back than across the ears.
const width = 1.35,
  depth = 1.13,
  height = 1.47;
const step = 1 / 120;
const front = 0.145;
export const floorY = (z) => 2.46 + 0.32 * smooth(-z, 0.5, 1.32);
export const stackY = 2.46 + height * Math.sqrt(1 - (0.73 / width) ** 2 - (0.61 / depth) ** 2);

function body(p, i) {
  return {
    x: p.x,
    y: p.y,
    z: p.z,
    tilt: p.tilt ?? (i % 2 ? 1 : -1) * (i > 2 ? 0.16 : 0.081),
    bounce: [0.18, 0.21, 0.23, 0.15, 0.28][i],
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    pitch: 0,
    squeeze: 0,
    locked: false,
  };
}

export function snapshot(poses) {
  return poses.map((p) => p && { x: p.x, y: p.y, z: p.z, tilt: p.tilt });
}

function separation(a, b) {
  return ((a.x - b.x) / width) ** 2 + ((a.y - b.y) / height) ** 2 + ((a.z - b.z) / depth) ** 2;
}

// Two cushions can cradle a third. Friction holds a resting stack until
// one support moves, or the claw overcomes that friction.
function cradled(p, poses) {
  if (p.y < 3.12 || Math.hypot(p.vx, p.vy, p.vz) > 0.45) return false;
  let left = false,
    right = false;
  for (const b of poses) {
    if (!b || p.y - b.y < 0.55 || (b.vy > 0.25 && b.y > floorY(b.z) + 0.015) || separation(p, b) > 1.15)
      continue;
    if (b.x < p.x) left = true;
    if (b.x > p.x) right = true;
  }
  return left && right;
}

function bounds(p) {
  const floor = floorY(p.z);
  if (p.y < floor) {
    const impact = Math.max(0, -p.vy);
    p.y = floor;
    p.vy = impact > 1 ? p.bounce * impact : 0;
    if (impact > 1) p.squeeze = Math.max(p.squeeze, Math.min(0.135, impact * 0.018));
    p.spin += p.vx * 0.11;
    p.vx *= 0.855;
    p.vz *= 0.855;
  }
  if (Math.abs(p.x) > sideLimit) {
    p.x = clamp(p.x, -sideLimit, sideLimit);
    p.vx *= -0.19;
  }
  if (p.z > front || p.z < backLimit) {
    p.z = clamp(p.z, backLimit, front);
    p.vz *= -0.15;
  }
}

// Project overlapping ellipsoids apart and exchange only the approaching
// part of their velocities. The plush in the jaws moves with the winch.
function collide(a, b) {
  const d2 = separation(a, b);
  if (d2 >= 1 || (a.locked && b.locked)) return;
  const d = Math.sqrt(d2);
  let nx = (b.x - a.x) / (width * width),
    ny = (b.y - a.y) / (height * height),
    nz = (b.z - a.z) / (depth * depth);
  if (d === 0) nx = 1;
  const length = Math.hypot(nx, ny, nz);
  nx /= length;
  ny /= length;
  nz /= length;
  const overlap = ((1 - d) * (d || 1)) / length;
  const speed = Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz);
  const share = a.locked || b.locked ? 1 : 0.5;
  const push = (p, w) => {
    p.x += nx * overlap * w;
    p.y += ny * overlap * w;
    p.z += nz * overlap * w;
    const impulse = speed * 1.12 * w;
    p.vx += nx * impulse;
    p.vy += ny * impulse;
    p.vz += nz * impulse;
    p.spin += nx * impulse * 1.55;
    p.squeeze = Math.max(p.squeeze, Math.min(0.09, speed * 0.016));
  };
  if (!a.locked) push(a, -share);
  if (!b.locked) push(b, share);
}

function stepPile(poses, held) {
  for (const p of poses) {
    if (!p) continue;
    const resting = p.locked;
    p.locked = p === held || cradled(p, poses);
    if (resting && !p.locked && held) {
      // Roll toward the gap left by the missing support.
      p.spin += clamp(p.x - held.x, -1, 1) * 5.4;
    }
    if (p.locked) {
      if (p !== held) p.vx = p.vy = p.vz = p.spin = 0;
      continue;
    }
    p.vy -= gravity * step;
    p.vx *= 0.986;
    p.vz *= 0.986;
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.z += p.vz * step;
    p.spin += (-44 * (p.tilt - clamp(p.tilt, -0.12, 0.12)) - 7.2 * p.spin - 2.7 * p.vx) * step;
    p.tilt = clamp(p.tilt + p.spin * step, -0.57, 0.57);
    p.pitch = lerp(p.pitch, clamp(p.vz * 0.11, -0.31, 0.31), 0.12);
    p.squeeze *= 0.87;
    bounds(p);
  }
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < poses.length; i++) {
      const a = poses[i];
      if (!a) continue;
      for (let j = i + 1; j < poses.length; j++) if (poses[j]) collide(a, poses[j]);
      if (!a.locked) bounds(a);
    }
  }
}

export function loadPile(friends, caught, saved) {
  const valid =
    Array.isArray(saved) &&
    saved.length === friends.length &&
    saved.every((p, i) =>
      caught.includes(i)
        ? p === null
        : p &&
          [p.x, p.y, p.z, p.tilt].every(Number.isFinite) &&
          Math.abs(p.x) <= sideLimit &&
          p.z >= backLimit &&
          p.z <= front &&
          p.y >= 2.45 &&
          p.y <= 3.65 &&
          Math.abs(p.tilt) <= 0.57,
    );
  if (valid) {
    const loaded = saved.map((p, i) => p && body(p, i));
    const supported = loaded.every(
      (p, i) =>
        !p ||
        ((Math.abs(p.y - floorY(p.z)) < 0.01 || cradled(p, loaded)) &&
          loaded.every((b, j) => !b || i === j || separation(p, b) > 0.98)),
    );
    if (supported) return loaded;
  }
  const poses = friends.map((p, i) => (caught.includes(i) ? null : body(p, i)));
  if (caught.length) for (let n = 0; n < 180; n++) stepPile(poses, null);
  return poses;
}

export function attempt(poses, x, z, { kind, index }) {
  const p = poses[index];
  const from = p && { ...p };
  const active = poses.slice();
  const hit = kind === "catch";
  const slip = p ? slipTime(Math.hypot(x - p.x, z - p.z)) : 0;
  let frame = 0;
  function tick(ms) {
    const up = ms - liftStart;
    // The trolley takes the prize out of the pile before it reaches the chute.
    if (hit && up >= liftDuration) active[index] = null;
    const held = hit || up < slip ? active[index] : null;
    if (held) {
      const pull = smooth(ms, 806, liftStart + 140) * (hit ? 1 : 0.44);
      const rise = (reach - clearance(index) - from.y) * smooth(up, 0, liftDuration);
      const y = from.y + rise - 0.046 * Math.sin(Math.PI * smooth(ms, 755, 1110));
      p.vy = (y - p.y) / step;
      const nx = lerp(from.x, x, pull),
        nz = lerp(from.z, z, pull);
      p.vx = (nx - p.x) / step;
      p.vz = (nz - p.z) / step;
      p.x = nx;
      p.z = nz;
      p.y = y;
      p.tilt = lerp(from.tilt, 0.034 + (x - from.x) * 0.38, pull);
    } else if (p && !hit && up - slip < step * 1000) {
      // A dangling toy keeps some sideways momentum as the jaws let go.
      p.vy *= 0.22;
      p.vx = (x - from.x) * 2.8;
      p.vz = (z - from.z) * 2.8;
      p.spin = p.vx * 3.5;
    }
    if (ms >= 755 && ms < 755 + step * 1000) {
      for (const b of poses) {
        if (!b || b === p || b.y > (from?.y ?? 2.46) + 0.4) continue;
        const dx = b.x - x,
          dz = b.z - z;
        const dy = b.y - (from?.y ?? 2.46);
        const nudge = 1 - smooth(Math.hypot(dx, dy, dz), 0.91, 1.84);
        b.vx += dx * nudge * 2.25;
        b.vz += dz * nudge * 2.1;
        b.spin += dx * nudge * 3;
      }
    }
    stepPile(active, held);
  }
  return {
    kind,
    index,
    poses,
    from,
    slip,
    advance(ms) {
      const end = Math.floor(Math.min(ms, 3100) / (step * 1000));
      while (frame < end) tick(++frame * step * 1000);
    },
  };
}
