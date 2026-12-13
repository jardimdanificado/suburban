// Photographed CC0 PBR scans, bundled locally; see data/textures/rocks/sources.json.
export const ROCK_SURFACES = Object.freeze({
  // Poly Haven reports scan dimensions in millimeters; world units are meters.
  rock: Object.freeze({ id: 'rock_06', worldSize: 1.5 }),
  mountain: Object.freeze({ id: 'dark_rock_02', worldSize: 2.000917 }),
  peak: Object.freeze({ id: 'rock_boulder_dry', worldSize: 1.8 }),
});
const cache = new WeakMap();

// Materials can bind stable Texture objects while the images load. Tile variants
// and both cameras share the same scan instead of reloading it for every tile.
export function rockSurfaceTextures(THREE, style = 'rock', variant = 0) {
  const asset = ROCK_SURFACES[style] || ROCK_SURFACES.rock;
  let textures = cache.get(THREE);
  if (!textures) { textures = new Map(); cache.set(THREE, textures); }
  if (textures.has(asset.id)) return textures.get(asset.id);
  const loader = new THREE.TextureLoader(), pending = [];
  const load = (suffix, colorSpace) => {
    const url = new URL(`../data/textures/rocks/${asset.id}_${suffix}_2k.webp`, import.meta.url).href;
    let resolve, reject;
    pending.push(new Promise((done, fail) => { resolve = done; reject = fail; }));
    const texture = loader.load(url, resolve, undefined, error => {
      reject(new Error(`Could not load CC0 rock texture: ${url}`, { cause: error }));
    });
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    texture.flipY = true;
    texture.colorSpace = colorSpace;
    return texture;
  };
  const map = load('diff', THREE.SRGBColorSpace);
  const normalMap = load('nor_gl', THREE.NoColorSpace);
  // Poly Haven ARM packs ambient occlusion in R and roughness in G.
  const surfaceMap = load('arm', THREE.NoColorSpace);
  const ready = Promise.all(pending);
  const result = { asset, map, normalMap, surfaceMap, aoMap: surfaceMap, roughnessMap: surfaceMap, ready };
  // LoadingManager reports failures in the game; readiness still rejects for
  // callers that await it, without an unhandled rejection during construction.
  ready.catch(() => {});
  textures.set(asset.id, result);
  return result;
}
