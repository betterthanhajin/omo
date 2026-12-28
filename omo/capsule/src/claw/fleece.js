import * as T from "three";

// A tile of short, overlapping fibers. The same height field shades the cloth and
// perturbs the surface normal. Mipmaps keep the grain from sparkling in the cabinet.
function pileTexture() {
  const n = 128;
  const height = new Float32Array(n * n);
  let seed = 15731;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 1150; i++) {
    const x = random() * n;
    const y = random() * n;
    const a = (random() - 0.5) * 2.2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const length = 2 + random() * 3.4;
    const width = 0.7 + random() * 1.8;
    const lift = 0.06 + random() * 0.25;
    const edge = Math.ceil(length);
    for (let v = Math.floor(y) - edge; v <= Math.ceil(y) + edge; v++) {
      for (let u = Math.floor(x) - edge; u <= Math.ceil(x) + edge; u++) {
        const dx = u - x;
        const dy = v - y;
        const along = (dx * ca + dy * sa) / length;
        const across = (dy * ca - dx * sa) / width;
        const ridge = Math.max(0, 1 - along * along - across * across);
        const index = ((v + n) % n) * n + (u + n) % n;
        height[index] = Math.max(height[index], lift * ridge * ridge);
      }
    }
  }
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < height.length; j++) {
    const value = Math.round(255 * (0.68 + height[j] + 0.048 * random()));
    const pixel = j * 4;
    data[pixel] = data[pixel + 1] = data[pixel + 2] = value;
    data[pixel + 3] = 255;
  }
  const tile = new T.DataTexture(data, n, n);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.magFilter = T.LinearFilter;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.needsUpdate = true;
  return tile;
}

const pile = pileTexture();
export const fleece = new T.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.94,
  specularIntensity: 0.24,
  map: pile,
  bumpMap: pile,
  bumpScale: 0.022,
  sheen: 0.84,
  sheenColor: new T.Color(0xbba597),
  sheenRoughness: 0.74,
});
export const glassEye = new T.MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 0.33,
  specularIntensity: 0.62,
});
