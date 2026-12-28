import { attempt, loadPile, snapshot, stackY } from "./pile.js";

export const friends = [
  { name: "꾹잠이", x: 0, z: 0, y: 2.46, line: "뽑히는 동안에도 한 번을 안 깼어요." },
  { name: "솜토끼", x: -1.46, z: 0, y: 2.46, line: "귀를 쫑긋 세우고 차례를 기다렸대요." },
  { name: "콩개구리", x: 1.46, z: 0, y: 2.46, line: "집게가 오자 폴짝 뛰어 올라탔어요." },
  { name: "꽃돼지", x: -0.73, z: -0.61, y: stackY, line: "코끝에 꽃가루를 묻히고 왔어요." },
  { name: "삐약이", x: 0.73, z: -0.61, y: stackY, line: "높은 곳에서 날아 본 건 처음이래요." },
];

export class Round {
  constructor(saved, layout) {
    this.caught = Array.isArray(saved)
      ? [...new Set(saved.filter((i) => Number.isInteger(i) && i >= 0 && i < friends.length))]
      : [];
    this.poses = loadPile(friends, this.caught, layout);
  }
  snapshot() {
    return snapshot(this.poses);
  }
  begin(x, z) {
    return attempt(this.poses, x, z, this.grip(x, z));
  }
  get complete() {
    return this.caught.length === friends.length;
  }
  grip(x, z) {
    let closest = 0.66,
      pick;
    for (const [index, p] of this.poses.entries()) {
      if (!p) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < closest) {
        closest = d;
        pick = index;
      }
    }
    return pick === undefined
      ? { kind: "miss" }
      : { index: pick, kind: closest <= 0.36 ? "catch" : "slip" };
  }
  collect(index) {
    if (friends[index] && !this.caught.includes(index)) {
      this.caught.push(index);
      this.poses[index] = null;
    }
  }
  reset() {
    this.caught = [];
    this.poses = loadPile(friends, []);
  }
}
