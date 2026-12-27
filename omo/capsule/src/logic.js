const all = () => Array.from({ length: 30 }, (_, i) => i);
const choose = (n) => Math.floor(Math.random() * n);
function shuffle(a) {
  for (let i = a.length - 1; i > 0; --i) {
    let j = choose(i + 1);
    [a[j], a[i]] = [a[i], a[j]];
  }
  return a;
}
function valid(s) {
  if (!s || ![s.won, s.slots, s.stock].every(Array.isArray) || s.slots.length !== 6) return false;
  const inventory = [...s.won, ...s.stock, ...s.slots.filter((n) => n !== null)];
  return (
    inventory.length === 30 &&
    all().every((i) => inventory.includes(i)) &&
    s.slots.filter((n) => n !== null).length === Math.min(6, 30 - s.won.length)
  );
}
export class Dispenser {
  constructor(saved) {
    this.slot = null;
    if (valid(saved)) this.state = saved;
    else
      this.state = {
        won: [],
        slots: [1, 7, 0, 27, 16, 2],
        stock: shuffle(all().filter((i) => ![1, 7, 0, 27, 16, 2].includes(i))),
      };
    this.refresh();
  }
  refresh() {
    const fillers = this.state.won.slice(-6).reverse();
    this.display = this.state.slots.map((n) => n ?? fillers.pop());
    if (this.count === 30) this.display = this.state.won.slice(0, 6);
  }
  get count() {
    return this.state.won.length;
  }
  start() {
    if (this.slot !== null) return null;
    if (this.count === 30)
      this.state = {
        won: [],
        slots: [...this.display],
        stock: shuffle(all().filter((n) => !this.display.includes(n))),
      };
    const valid = this.state.slots.map((n, i) => (n === null ? -1 : i)).filter((i) => i !== -1);
    this.slot = valid[choose(valid.length)];
    return this.state.slots[this.slot];
  }
  finish() {
    if (this.slot === null) return null;
    const prize = this.state.slots[this.slot];
    this.state.won.push(prize);
    this.state.slots[this.slot] = this.state.stock.pop() ?? null;
    this.slot = null;
    this.refresh();
    return prize;
  }
}
export class Rack {
  constructor() {
    this.balls = Array.from({ length: 12 }, (_, i) => {
      const x = ((i % 3) - 1) * 1.31,
        y = i % 6 < 3 ? 3.51 : 4.79,
        z = i < 6 ? 0.76 : -0.76;
      return { x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0 };
    });
  }
  mix() {
    for (const b of this.balls) {
      b.vy = 2 + Math.random() * 2;
      b.vx = (Math.random() - 0.5) * 4;
      b.vz = Math.random() * 2 - 1;
    }
  }
  step(dt) {
    for (const b of this.balls) {
      b.vy -= 13 * dt;
      b.vx += (b.px - b.x) * 21 * dt;
      b.vz += (b.pz - b.z) * 18 * dt;
      b.vx *= Math.exp(-dt * 4);
      b.vz *= Math.exp(-dt * 4);
      b.x += dt * b.vx;
      b.y += dt * b.vy;
      b.z += dt * b.vz;
    }
    for (let loop = 0; loop < 3; loop++) {
      for (let i = 0; i < 12; i++) {
        const a = this.balls[i];
        for (let j = i + 1; j < 12; j++) {
          const b = this.balls[j];
          let x = a.x - b.x,
            y = a.y - b.y,
            z = a.z - b.z;
          const d = Math.hypot(x, y, z);
          if (d >= 1.245 || d === 0) continue;
          x /= d;
          y /= d;
          z /= d;
          const correction = (1.245 - d) * 0.5;
          a.x += correction * x;
          a.y += correction * y;
          a.z += correction * z;
          b.x -= correction * x;
          b.y -= correction * y;
          b.z -= correction * z;
          const s = Math.min(0, (a.vx - b.vx) * x + (a.vy - b.vy) * y + (a.vz - b.vz) * z) * 0.68;
          a.vx -= s * x;
          a.vy -= s * y;
          a.vz -= s * z;
          b.vx += s * x;
          b.vy += s * y;
          b.vz += s * z;
        }
      }
      for (const a of this.balls) {
        for (const [k, l, r] of bounds) {
          if (a[k] < l) {
            a[k] = l;
            a["v" + k] = Math.abs(a["v" + k]) * 0.38;
          }
          if (a[k] > r) {
            a[k] = r;
            a["v" + k] = -Math.abs(a["v" + k]) * 0.38;
          }
        }
      }
    }
  }
}
const bounds = [
  ["x", -1.43, 1.43],
  ["y", 3.49, 4.94],
  ["z", -0.87, 0.87],
];
