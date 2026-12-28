import * as T from "three";
import {
  group,
  box,
  ell,
  mesh,
  star,
  stroke,
  ring,
  disk,
  patch,
  plastic,
  chrome,
  pi,
} from "../studio.js";
import { cabinetPanel } from "../chute.js";
import { logo } from "../machine.js";
import { crane } from "./rig.js";
import { plush } from "./models.js";
import { friends } from "./round.js";

const cherry = plastic(0xe51c22, 0.19),
  red = plastic(0x951224),
  lightRed = plastic(0xff433a, 0.2),
  cream = plastic(0xffead0),
  gold = plastic(0xffbc05, 0.2),
  ink = plastic(0x311624),
  blue = plastic(0x399ee8),
  sky = plastic(0x7ae1ff),
  white = plastic(0xfff9e8);
const bulb = new T.MeshStandardMaterial({
  color: 0xffee8a,
  emissive: 0xffbb4a,
  emissiveIntensity: 0.64,
});

function cylinder(g, m, x, y, z, r, h) {
  return mesh(g, new T.CylinderGeometry(r, r, h, 24), m, x, y, z);
}
function casing(g) {
  // The gap behind the front panel connects the glass case to the prize door.
  for (const s of [-1, 1]) {
    box(g, red, s * 1.99, 0.16, 0, 0.67, 0.29, 3.28, 0.12);
    box(g, cherry, s * 1.71, 0.97, 0.07, 1.85, 1.54, 3.85, 0.2);
  }
  box(g, new T.MeshBasicMaterial({ color: 0x1c1324 }), 0, 0.96, -0.41, 1.66, 1.48, 2.24, 0.08);
  box(g, red, 0, 0.32, 0.1, 5.29, 0.31, 3.86, 0.141);
  box(g, red, 0, 0.43, 1.37, 1.75, 0.16, 1.87, 0.079);
  cabinetPanel(
    g,
    cherry,
    [0, 1, 1.923, 5.22, 1.48, 0.21, 0.19, 0.055],
    [-0.795, 0.455, 0.795, 1.605, 0.149],
  );
  cabinetPanel(
    g,
    cream,
    [0, 1.04, 2.021, 4.89, 1.34, 0.16, 0.175, 0.047],
    [-0.865, 0.454, 0.865, 1.612, 0.082],
  );
  box(g, lightRed, 0, 0.47, 2.213, 1.8, 0.15, 0.56, 0.069);
  for (const s of [-1, 1]) {
    const x = s * 1.675;
    box(g, cream, x, 1.248, 2.19, 1.33, 0.296, 1.114, 0.132);
    box(g, red, x, 1.137, 2.19, 1.349, 0.29, 1.122, 0.14);
    for (let j = -1; j < 2; j++) box(g, red, x + j * 0.16, 0.739, 2.111, 0.062, 0.27, 0.041, 0.019, 2);
    cylinder(g, ink, x, 1.42, 2.317, 0.39, 0.082);
    cylinder(g, chrome, x, 1.471, 2.317, 0.313, 0.068);
  }
  const stick = group(g, -1.675, 1.48, 2.317);
  cylinder(stick, chrome, 0, 0.27, 0, 0.1, 0.53);
  ell(stick, cherry, 0, 0.61, 0, 0.305);
  const button = group(g, 1.675, 1.5, 2.317);
  cylinder(button, gold, 0, 0.05, 0, 0.332, 0.17);
  ell(button, gold, 0, 0.139, 0, 0.329, 0.111, 0.329);
  const flap = group(g, 0, 1.569, 2.098);
  const acrylic = new T.MeshPhysicalMaterial({
    color: 0x879bcc,
    roughness: 0.14,
    metalness: 0.26,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  box(flap, acrylic, 0, -0.491, 0, 1.426, 0.949, 0.044, 0.021, 2).renderOrder = 4;
  box(flap, chrome, 0, -0.935, 0, 1.411, 0.056, 0.072, 0.026, 2);
  for (const s of [-1, 1]) {
    cylinder(g, chrome, 0.53 * s, 1.572, 2.113, 0.065, 0.312).rotation.z = pi / 2;
    for (const y of [0.572, 1.53]) {
      disk(g, chrome, s * 2.26, y, 2.102, 0.059, 0.027);
      box(g, ink, s * 2.26, y, 2.12, 0.073, 0.013, 0.01, 0.004, 1).rotation.z = s * 0.62;
    }
  }
  for (let j = 0; j < 3; j++) cylinder(stick, ink, 0, 0.047 + 0.049 * j, 0, 0.26 - 0.043 * j, 0.037);
  return { stick, button, flap };
}

// Reflections of the room's tall softboxes on the front and side panes.
// Keep their centres clear enough to see the grip and the prize.
function paneGlass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 n, e, local;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        local=position;
        e=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 n, e, local;
      void main(){
        vec3 N=normalize(n), E=normalize(e);
        vec3 R=reflect(-E,N);
        float edge=pow(1.-clamp(dot(E,N),0.,1.),2.);
        float x=local.x-.53*local.y+1.4*(R.x+.13);
        float key=1.-smoothstep(.16,.21,abs(x+2.56));
        float line=1.-smoothstep(.018,.034,abs(x+2.19));
        float fill=1.-smoothstep(.16,.53,abs(x-1.53));
        float strip=1.-smoothstep(.007,.036,abs(abs(local.x)-2.306));
        float glint=pow(max(0.,dot(N,normalize(vec3(-.33,-.08,.94)))),75.);
        float softbox=(key*.19+line*.14+fill*.09)*smoothstep(-.5,1.64,local.y);
        gl_FragColor=vec4(.86,.95,1.,.015+edge*.51+glint*.41+softbox+.18*strip);
      }`,
  });
}

// A diffused wash from the strip light, with darker corners inside the case.
function backLight(g) {
  const a = document.createElement("canvas");
  a.width = 256;
  a.height = 256;
  const ctx = a.getContext("2d");
  const light = ctx.createRadialGradient(126, 18, 5, 126, 14, 218);
  light.addColorStop(0, "#fff");
  light.addColorStop(0.6, "#d2e5ff");
  light.addColorStop(1, "#6589cc");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 256, 256);
  const inset = ctx.createLinearGradient(0, 0, 256, 0);
  for (const t of [0, 1]) {
    inset.addColorStop(t, "#14133180");
    inset.addColorStop(0.13 + 0.74 * t, "#14133100");
  }
  ctx.fillStyle = inset;
  ctx.fillRect(0, 0, 256, 256);
  const wall = blue.clone();
  wall.map = new T.CanvasTexture(a);
  wall.map.colorSpace = T.SRGBColorSpace;
  mesh(g, new T.PlaneGeometry(4.99, 4.3), wall, 0, 3.82, -2.549);
  for (const s of [-1, 1]) {
    const glow = patch(g, s * 2.384, 3.82, 1.767, 0.38, 5.7, 0.24);
    glow.material.color.set(0xffecd0);
    glow.material.blending = T.AdditiveBlending;
    glow.renderOrder = 6;
    box(g, chrome, s * 2.36, 3.82, 1.769, 0.052, 4.24, 0.058, 0.02, 1);
    box(g, chrome, s * 2.424, 3.82, -2.39, 0.06, 4.32, 0.063, 0.021, 1);
  }
}

function caseTop(g) {
  box(g, red, 0, 3.82, -2.65, 5.26, 4.48, 0.185, 0.088);
  backLight(g);
  for (const s of [-1, 1]) {
    for (const z of [-2.53, 1.78]) {
      box(g, cherry, s * 2.505, 3.89, z, 0.237, 4.51, 0.25, 0.113);
    }
    box(g, cream, s * 2.507, 3.85, 1.873, 0.144, 4.36, 0.089, 0.041);
    for (let j = 0; j < 8; j++) ell(g, bulb, s * 2.508, 2.08 + j * 0.5, 1.917, 0.05);
    const cloud = group(g, s * 1.91, 4.18 + 0.39 * s, -2.498);
    for (const [x, y, r] of [
      [0, 0, 0.387],
      [-0.32, -0.12, 0.242],
      [0.343, -0.087, 0.268],
    ])
      ell(cloud, white, x, y, 0, r, r, 0.112);
    box(cloud, white, 0, -0.2, 0, 1.071, 0.307, 0.192, 0.085);
    patch(g, s * 1.86, 4.01 + 0.39 * s, -2.54, 1.53, 0.98, 0.32);
  }
  for (const [x, y, r] of [
    [-1.35, 5.1, 0.143],
    [-0.66, 4.4, 0.082],
    [1.34, 3.87, 0.145],
    [0.83, 4.796, 0.108],
    [-2.08, 4.73, 0.077],
    [2.19, 5.22, 0.1],
  ])
    star(g, bulb, x, y, -2.426, r, 4);
  const led = new T.MeshBasicMaterial({ color: 0xfffce8 });
  box(g, chrome, 0, 5.858, 1.751, 4.82, 0.113, 0.198, 0.045, 2);
  box(g, led, 0, 5.794, 1.752, 4.62, 0.033, 0.155, 0.013, 2);
  const glow = patch(g, 0, 5.826, 1.81, 7.5, 0.59, 0.38);
  glow.material.color.set(0xffefbf);
  glow.material.blending = T.AdditiveBlending;
  glow.renderOrder = 6;
  const pane = box(g, paneGlass(), 0, 3.861, -0.37, 5.16, 4.4, 4.547, 0.177);
  pane.renderOrder = 5;
  box(g, red, 0, 5.98, -0.37, 5.37, 0.237, 4.67, 0.109);
  box(g, cherry, 0, 6.457, -0.37, 5.47, 1.055, 4.708, 0.421, 7);
  box(g, lightRed, 0, 6.026, -0.37, 5.5, 0.183, 4.776, 0.087);
  logo(group(g, 0, 0.465, 0.529));
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (1.814 + 0.208 * j);
      ring(g, red, x, 6.489, 1.984, 0.084, 0.018);
      ell(g, bulb, x, 6.491, 1.99, 0.079, 0.079, 0.065);
    }
    ell(g, cherry, s * 1.741, 6.899, 0.25, 0.439, 0.44, 0.38);
    ell(g, cream, s * 1.741, 6.905, 0.394, 0.301, 0.299, 0.32);
  }
}

function pit(g) {
  const balls = [];
  box(g, sky, 0, 1.677, -0.539, 5.1, 0.27, 2.492, 0.12);
  box(g, blue, 0, 1.91, -1.874, 5.046, 0.444, 1.32, 0.13);
  box(g, sky, 0, 1.863, -0.91, 5.036, 0.205, 0.92, 0.055, 2).rotation.x = 0.37;
  for (const s of [-1, 1]) {
    box(g, sky, s * 1.692, 1.718, 1.318, 1.736, 0.238, 1.221, 0.109);
    box(g, cherry, s * 1.765, 1.732, 1.971, 1.84, 0.201, 0.22, 0.094);
  }
  const colors = [0xffcb21, 0xff6f7a, 0x4de4c9, 0xfff8d9, 0x9378ef].map((c) => plastic(c));
  const rows = [1.46, 0.925, 0.552, -0.56, -2.073];
  for (const [j, depth] of rows.entries()) {
    for (let n = 0; n < 11; n++) {
      const k = n * 83 + j * 29;
      const x = (n - 5) * 0.448 + 0.041 * Math.cos(k);
      if ((j < 2 && Math.abs(x) < 1) || (j === 3 && Math.abs(Math.abs(x) - 0.83) < 0.43)) continue;
      const r = 0.231 + 0.022 * Math.cos(k * 2);
      const z = depth + 0.082 * Math.sin(k * 0.7);
      const y = (j === 4 ? 2.035 : 1.733) + r + 0.056 * Math.sin(k);
      const ball = ell(g, colors[(n * 2 + j * 3) % 5], x, y, z, r);
      ball.castShadow = true;
      balls.push({ ball, origin: ball.position.clone() });
    }
  }
  for (const s of [-1, 1]) {
    box(g, cream, s * 0.819, 1.787, 1.338, 0.081, 0.09, 1.173, 0.04);
    box(g, cream, s * 1.734, 1.684, 1.965, 1.781, 0.066, 0.15, 0.033);
  }
  return balls;
}

export function buildCabinet(scene) {
  const g = group(scene);
  g.rotation.y = -0.066;
  const controls = casing(g);
  caseTop(g);
  const balls = pit(g);
  const pose = crane(g, cherry, gold);
  const targets = friends.map((p, i) => {
    const doll = plush(i);
    doll.castShadow = true;
    g.add(doll);
    const shadow = patch(g, p.x, p.z < 0 ? 2.425 : 1.817, p.z, 1.86, 1.32, 0.52, true);
    return { doll, shadow };
  });
  g.traverse((m) => {
    if (m.isMesh && m.material.isMeshStandardMaterial) m.receiveShadow = true;
  });
  const marker = group(g);
  const aim = new T.MeshBasicMaterial({ color: 0xffeb36 });
  for (const s of [-1, 1]) {
    const p = group(marker);
    p.rotation.y = s < 0 ? pi : 0;
    stroke(
      p,
      aim,
      [
        [0.57, 0.36, 0],
        [0.749, 0.36, 0],
        [0.749, 0.18, 0],
      ],
      0.025,
    );
    stroke(
      p,
      aim,
      [
        [0.57, -0.36, 0],
        [0.749, -0.36, 0],
        [0.749, -0.18, 0],
      ],
      0.025,
    );
  }
  return { g, targets, marker, ...controls, pose, balls };
}
