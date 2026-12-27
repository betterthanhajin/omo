import * as T from "three";

// A hollow cursor shows one drag after a short pause, leaving the toy visible.
export function gesture(ctx, [x, y, dx = 0, dy = 0], reduced) {
  const ring = ctx.group(x, y, 5);
  const dragging = Math.hypot(dx, dy) > 0.15;
  const strokes = [0x192964, 0xfffcf0].map((color, i) => {
    const mat = ctx.own(new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
    const circle = new T.Mesh(ctx.own(new T.TorusGeometry(0.24, i ? 0.043 : 0.072, 8, 32)), mat);
    circle.position.z = i * 0.09;
    circle.renderOrder = 10 + i;
    ring.add(circle);
    return mat;
  });
  const path = dragging
    ? Array.from({ length: 5 }, (_, i) => {
        const part = (i + 1) / 6;
        const bead = ctx.sphere(x + part * dx, y + part * dy, 4.8, 0.047, 0.047, 0.047, 0xffffff);
        bead.material.transparent = true;
        bead.material.depthWrite = false;
        return bead;
      })
    : [];
  let finished = false;
  function hide() {
    finished = true;
    ring.visible = false;
    for (const dot of path) dot.visible = false;
  }
  function tick(t) {
    if (finished) return;
    const age = t - 0.82;
    if (age > 4.2) {
      hide();
      return;
    }
    const u = Math.max(0, age) % 2.1;
    const alpha =
      T.MathUtils.smoothstep(age, 0, 0.24) * (1 - T.MathUtils.smoothstep(age, 3.7, 4.2));
    const f = reduced ? 0 : T.MathUtils.smoothstep(u, 0.44, 1.55);
    const fade = reduced
      ? alpha
      : alpha * (1 - T.MathUtils.smoothstep(u, 1.6, 1.93)) * T.MathUtils.smoothstep(u, 0, 0.18);
    ring.visible = fade > 0;
    ring.scale.setScalar(reduced ? 1 : 1 + 0.26 * Math.sin(Math.min(u * 7, Math.PI)));
    ring.position.set(x + dx * f, y + dy * f, 5);
    strokes[0].opacity = fade * 0.45;
    strokes[1].opacity = fade;
    path.forEach((dot, i) => {
      dot.visible = fade > 0 && f < (i + 1) / 6;
      dot.material.opacity = fade * 0.84;
    });
  }
  return { tick, hide };
}
