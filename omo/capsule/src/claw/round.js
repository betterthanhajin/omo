export const friends = [
  { name: "꾹잠이", x: 0, z: 0, y: 2.46, line: "뽑히는 동안에도 한 번을 안 깼어요." },
  { name: "솜토끼", x: -1.58, z: 0, y: 2.48, line: "귀를 쫑긋 세우고 차례를 기다렸대요." },
  { name: "콩개구리", x: 1.58, z: 0, y: 2.44, line: "집게가 오자 폴짝 뛰어 올라탔어요." },
  { name: "꽃돼지", x: -0.82, z: -1.31, y: 3.02, line: "코끝에 꽃가루를 묻히고 왔어요." },
  { name: "삐약이", x: 0.82, z: -1.31, y: 3.02, line: "높은 곳에서 날아 본 건 처음이래요." },
];

export class Round {
  constructor(saved) {
    this.caught = Array.isArray(saved)
      ? [...new Set(saved.filter((i) => Number.isInteger(i) && i >= 0 && i < friends.length))]
      : [];
  }
  get complete() {
    return this.caught.length === friends.length;
  }
  grip(x, z) {
    for (const [index, p] of friends.entries()) {
      if (this.caught.includes(index)) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < 0.66) return { index, kind: d <= 0.36 ? "catch" : "slip" };
    }
    return { kind: "miss" };
  }
  collect(index) {
    if (friends[index] && !this.caught.includes(index)) this.caught.push(index);
  }
  reset() {
    this.caught = [];
  }
}
