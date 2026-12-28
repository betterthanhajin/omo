import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { figurine } from "./figurines.js";
export const pi = Math.PI,
  tau = 2 * pi;
export function studio(renderer) {
  const room = new T.Scene();
  room.background = new T.Color(0x656477);
  function windowLight(x, y, z, w, h, power) {
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ side: T.DoubleSide, color: new T.Color().setScalar(power) }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  windowLight(-4, 4, 2, 3.7, 1.45, 7);
  windowLight(3, 4, 0, 3, 2.5, 3.1);
  windowLight(5, 1, 1, 1, 5, 5);
  windowLight(-5, 0, -2, 1.4, 7, 3.5);
  windowLight(1, 1, -5, 4, 2, 3);
  windowLight(-4, 0.2, 3, 0.48, 3, 3.5);
  windowLight(1, -3, 1, 5, 4, 0.25);
  const generator = new T.PMREMGenerator(renderer);
  const env = generator.fromScene(room, 0, 0.1, 30, { size: 128 }).texture;
  generator.dispose();
  for (const p of room.children) {
    p.geometry.dispose();
    p.material.dispose();
  }
  return function setLighting(scene) {
    scene.environment = env;
    scene.environmentIntensity = 0.52;
    const dir = (c, i, x, y, z) => {
      const l = new T.DirectionalLight(c, i);
      l.position.set(x, y, z);
      scene.add(l);
      return l;
    };
    scene.add(new T.HemisphereLight(0xfff7f4, 0xffbfaa, 0.63));
    const key = dir(0xfff4e1, 1.68, -4, 6, 5);
    dir(0xe5eeff, 0.68, 5, 2, 4);
    dir(0xffebfc, 1.5, 2, 3, -5);
    dir(0xe8e6ff, 0.23, -0.5, -1, 4);
    return key;
  };
}
export const plastic = (color, roughness = 0.235, metalness = 0.015) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
export const chrome = plastic(0xe0d8dd, 0.23, 0.87);
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function mesh(group, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
export function box(g, m, x, y, z, w, h, d, r, steps = 4) {
  return mesh(g, new RoundedBoxGeometry(w, h, d, steps, r), m, x, y, z);
}
const sp = new T.SphereGeometry(1, 32, 22);
export function ell(g, m, x, y, z, a, b = a, c = a) {
  const s = mesh(g, sp, m, x, y, z);
  s.scale.set(a, b, c);
  return s;
}
export function ring(g, m, x, y, z, r, d) {
  return mesh(g, new T.TorusGeometry(r, d, 12, 56), m, x, y, z);
}
export function disk(g, m, x, y, z, r, d) {
  const a = mesh(g, new T.CylinderGeometry(r, r, d, 64), m, x, y, z);
  a.rotation.x = pi / 2;
  return a;
}
export function stroke(g, m, pts, r) {
  const curve = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const path = mesh(g, new T.TubeGeometry(curve, 24, r, 12, false), m);
  ell(g, m, ...pts[0], r);
  ell(g, m, ...pts.at(-1), r);
  return path;
}
export function star(g, m, x, y, z, size, points = 5) {
  const path = new T.Shape();
  for (let k = 0; k < points * 2; k++) {
    const a = pi / 2 + (k * pi) / points,
      l = k % 2 ? (points === 4 ? 0.33 : 0.56) : 0.97;
    path[k ? "lineTo" : "moveTo"](Math.cos(a) * l, Math.sin(a) * l);
  }
  path.closePath();
  const geo = new T.ExtrudeGeometry(path, {
    bevelEnabled: true,
    depth: 0.15,
    bevelSegments: 5,
    bevelSize: 0.15,
    bevelThickness: 0.19,
  });
  const s = mesh(g, geo, m, x, y, z);
  s.scale.setScalar(size);
  return s;
}
const figures = new Map();
const vinyl = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 });
export function toy(index) {
  if (!figures.has(index)) {
    const original = figurine(index),
      pieces = [];
    original.updateMatrixWorld(true);
    original.traverse((child) => {
      if (!child.isMesh) return;
      const src = child.geometry;
      const geo = src.index ? src.toNonIndexed() : src.clone();
      for (const key in geo.attributes)
        if (!["position", "normal"].includes(key)) geo.deleteAttribute(key);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      geo.applyMatrix4(child.matrixWorld);
      const color = child.material.color;
      const c = new Float32Array(geo.attributes.position.count * 3);
      for (let n = 0; n < c.length; n += 3) color.toArray(c, n);
      geo.setAttribute("color", new T.BufferAttribute(c, 3));
      pieces.push(geo);
    });
    const model = mergeGeometries(pieces);
    model.center();
    model.computeBoundingBox();
    model.computeBoundingSphere();
    const size = model.boundingBox.getSize(new T.Vector3());
    const s = 2 / Math.max(size.x, size.y, size.z);
    model.scale(s, s, s);
    for (const piece of pieces) piece.dispose();
    figures.set(index, model);
  }
  const m = new T.Mesh(figures.get(index), vinyl);
  m.name = "toy-" + index;
  return m;
}
export function glass(amount = 1) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { amount: { value: amount } },
    vertexShader: `varying vec3 n; varying vec3 e;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n;varying vec3 e;uniform float amount;
 void main(){
 vec3 N=normalize(n);vec3 E=normalize(e);
 float fres=pow(1.0-max(0.,dot(N,E)),2.35);
 vec3 r=reflect(-E,N);
 vec2 a=vec2(dot(r,normalize(vec3(.63,0.,.78))),dot(r,normalize(vec3(.40,.86,-.32))));
 float key=1.-smoothstep(.12,.20,max(abs(a.x)*.66,abs(a.y)));
 key*=smoothstep(.1,.5,r.y)*smoothstep(.12,.4,-r.x);
 float strip=(1.-smoothstep(.024,.075,abs(r.x-.81)))*smoothstep(-.4,.1,r.y)*smoothstep(.06,.4,r.z);
 float gleam=pow(max(0.,dot(N,normalize(vec3(-.34,.56,.8)))),130.);
 float rim=pow(max(0.,dot(N,normalize(vec3(.79,.31,.5)))),60.);
 float glow=key*.49+strip*.36+gleam*.74+rim*.32;
 gl_FragColor=vec4(mix(vec3(.8,.9,1.),vec3(1.),min(1.,glow*4.)),min(.96,(.036+fres*.84+glow)*amount));
 }`,
  });
}
const shade = new T.MeshBasicMaterial({
  color: 0x502015,
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
});
const half = new T.SphereGeometry(1, 36, 18, 0, tau, pi * 0.603, pi * 0.397);
const shell = new T.SphereGeometry(1, 36, 18, 0, tau, 0, pi * 0.605);
const dome = glass(0.97);
const hues = [0xff5481, 0xffbc24, 0xff4746, 0x42cbcb, 0x9e71ef, 0x5a99ff, 0xff935c, 0x7cd553];
const colors = hues.map((c) => plastic(c, 0.2));
const rims = hues.map((c) => plastic(new T.Color(c).lerp(new T.Color(0xffffff), 0.34), 0.24));
const circle = new T.TorusGeometry(0.95, 0.038, 8, 40);
const diskGeo = new T.CircleGeometry(0.89, 36);
export function capsule(index, seed, show = true) {
  const root = new T.Group(),
    top = group(root),
    base = group(root);
  const hue = seed % hues.length;
  mesh(base, half, colors[hue]);
  mesh(base, circle, rims[hue], 0, -0.318, 0).rotation.x = pi / 2;
  mesh(base, diskGeo, colors[hue], 0, -0.44, 0).rotation.x = -pi / 2;
  const shellMesh = mesh(top, shell, dome);
  shellMesh.renderOrder = 3;
  const lip = mesh(top, circle, dome, 0, -0.278, 0);
  lip.rotation.x = pi / 2;
  lip.renderOrder = 4;
  const t = show ? toy(index) : null;
  if (t) {
    root.add(t);
    t.scale.setScalar(Math.min(0.723, 0.871 / t.geometry.boundingSphere.radius));
    t.position.y = 0.11;
    t.rotation.x = -0.09;
  } else {
    ell(root, rims[hue], 0, 0.065, 0, 0.78, 0.74, 0.77);
  }
  return { root, base, top, t };
}
export function patch(g, x, y, z, w, h, opacity = 0.34, flat = false) {
  const geometry = new T.PlaneGeometry(w, h);
  const mat = shade.clone();
  mat.opacity = opacity;
  if (!shade.map) {
    const a = document.createElement("canvas");
    a.width = a.height = 96;
    const c = a.getContext("2d"),
      f = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    f.addColorStop(0, "#fff");
    f.addColorStop(0.46, "#ffffffba");
    f.addColorStop(1, "#fff0");
    c.fillStyle = f;
    c.fillRect(0, 0, 96, 96);
    shade.map = new T.CanvasTexture(a);
  }
  mat.map = shade.map;
  const obj = mesh(g, geometry, mat, x, y, z);
  if (flat) obj.rotation.x = -pi / 2;
  return obj;
}
