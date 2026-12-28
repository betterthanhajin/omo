import { MathUtils } from "three";

const { smoothstep: smooth, lerp, clamp } = MathUtils;
export const reach = 5.04;
export const sideLimit = 1.83,
  backLimit = -1.48,
  parkDepth = 0.82;
export const chute = 1.29;
export const clearance = (index) => (index === 1 ? 1.16 : 1.036);

// The rail follows the controls. The suspended head reacts to changes in
// rail velocity. Small steps keep both springs stable on slow devices.
export class Drive {
  constructor(x = 0, z = 0) {
    this.x = x;
    this.z = z;
    this.vx = this.vz = this.dx = this.dz = this.wx = this.wz = 0;
  }
  step(x, z, seconds) {
    if (seconds <= 0) return;
    const count = Math.ceil(Math.min(seconds, 1.5) * 120);
    const dt = Math.min(seconds, 1.5) / count;
    for (let i = 0; i < count; i++) {
      const ax = clamp(324 * (x - this.x) - 36 * this.vx, -60, 60);
      const az = clamp(324 * (z - this.z) - 36 * this.vz, -60, 60);
      this.vx = clamp(this.vx + ax * dt, -8, 8);
      this.vz = clamp(this.vz + az * dt, -8, 8);
      this.x = clamp(this.x + this.vx * dt, -sideLimit, sideLimit);
      this.z = clamp(this.z + this.vz * dt, backLimit, parkDepth);
      this.wx += (-136 * this.dx - 9 * this.wx - 0.28 * ax) * dt;
      this.wz += (-136 * this.dz - 9 * this.wz - 0.28 * az) * dt;
      // The travel stops leave a small margin for the swinging head.
      this.dx = clamp(this.dx + this.wx * dt, -1.9 - this.x, 1.9 - this.x);
      this.dz = clamp(this.dz + this.wz * dt, -1.54 - this.z, 1.25 - this.z);
    }
  }
  settled(x, z) {
    return (
      Math.hypot(x - this.x, z - this.z, this.dx, this.dz) < 0.002 &&
      Math.hypot(this.wx, this.wz, this.vx, this.vz) < 0.025
    );
  }
}

// Times are in milliseconds from the start of a grab. Sampling absolute
// time lets the same prize finish its trip even after a background pause.
export const liftStart = 1100,
  liftDuration = 790,
  release = 2770,
  reveal = 3830;
export const gravity = 38;
const fallSeconds = (distance) => Math.sqrt((2 * distance) / gravity);
export const landing = (index) => release + 1000 * fallSeconds(reach - clearance(index) - 1);
export const doorClosed = release + 1180;
function fall(distance, ms) {
  const flight = fallSeconds(distance);
  const time = Math.max(0, ms / 1000);
  if (time < flight) return distance - (gravity * time * time) / 2;
  const t = time - flight;
  const rebound = flight * 0.18;
  return Math.max(0, gravity * t * (rebound - t / 2));
}

// On refill the front row lands first. The last two fall into its gaps.
export const refillDuration = 650;
export function refillAt(p, index, ms) {
  const delay = [0, 55, 95, 228, 296][index];
  const drop = index < 3 ? 0.76 : 0.52;
  const t = ms - delay;
  const sinceImpact = t - fallSeconds(drop) * 1000;
  if (sinceImpact >= 175) return p;
  const dy = fall(drop, t);
  const squeeze = 0.122 * (smooth(sinceImpact, -22, 22) - smooth(sinceImpact, 22, 146));
  const wobble = 0.18 * Math.cos(0.021 * Math.max(0, sinceImpact)) * (1 - smooth(sinceImpact, 0, 175));
  return { ...p, y: p.y + dy, squeeze, tilt: p.tilt + (index % 2 ? wobble : -wobble) };
}

export function slipTime(distance) {
  return lerp(490, 260, smooth(distance, 0.36, 0.66));
}

export function prizeAt(ms, index) {
  const time = ms - release;
  const y = 1 + fall(reach - clearance(index) - 1, time);
  const out = smooth(time, 435, 1050);
  const z = lerp(chute, 3.86, out);
  // Feet first. The plush rolls onto its back on the sloped tray, then
  // sits up only after clearing the acrylic flap.
  const upright = smooth(z, 2.96, 3.83);
  const pitch = -1.49 * smooth(time, 115, 425) * (1 - upright);
  const press = (1 - smooth(y, 1.04, 1.95)) * (1 - smooth(z, 2.47, 3.39));
  const door = 1.79 * smooth(z, 1.29, 2.11) * (1 - smooth(ms, release + 897, doorClosed));
  return { y: y + 0.6 * upright, z, door, pitch, sy: 1 - press * 0.095, sz: 1 - press * 0.205 };
}
