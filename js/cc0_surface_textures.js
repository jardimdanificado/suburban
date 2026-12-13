// Bundled Poly Haven CC0 scans. Provenance: data/textures/surfaces/sources.json.
export const CC0_SURFACES = Object.freeze({
  sand: Object.freeze({ id: 'sand_03', worldSize: 2 }),
  dirt: Object.freeze({ id: 'brown_mud_dry', worldSize: 2.6, resolution: 128 }),
  farm: Object.freeze({ id: 'farm_soil', worldSize: 3.2, resolution: 128 }),
  cotton: Object.freeze({ id: 'cotton_jersey', worldSize: .2638 }),
  burlap: Object.freeze({ id: 'hessian_230', worldSize: .268 }),
  wood: Object.freeze({ id: 'fine_grained_wood', worldSize: .6 }),
  bark: Object.freeze({ id: 'bark_brown_02', worldSize: 1 }),
  plaster: Object.freeze({ id: 'white_plaster_rough_02', worldSize: 1 }),
  metal: Object.freeze({ id: 'rusty_painted_metal', worldSize: 2.2 }),
});
const runtimes = new WeakMap();
const DETAILS = new Set(['cotton','wood','plaster','metal','glass']);
// Width of one tile in meters. Plastic and cardboard use a prop-sized repeat.
const CITY_DETAILS = Object.freeze({clay:2.5,corrugated:2.7,concrete:2,brick:1.8,pavers:2,leather:.4,plastic:.4,cardboard:.5,thatch:.54});
export function surfaceRepeatSize(kind){
  return CC0_SURFACES[kind]?.worldSize ?? CITY_DETAILS[kind] ?? 1;
}
const detailRuntimes = new WeakMap();

export function cc0MaterialDetailTextures(THREE,kind){
  const packed=DETAILS.has(kind),colorOnly=kind==='grass';
  if(!packed&&!colorOnly&&!Object.hasOwn(CITY_DETAILS,kind))throw new Error(`Unknown material detail: ${kind}`);
  if(!THREE?.TextureLoader)return null;
  let cache=detailRuntimes.get(THREE);if(!cache){cache=new Map();detailRuntimes.set(THREE,cache);}
  if(cache.has(kind))return cache.get(kind);
  const loader=new THREE.TextureLoader(),pending=[];
  const load=(suffix,colorSpace)=>{
    const url=new URL(`../data/textures/${packed||colorOnly?'material-details':'city-materials'}/${kind}_${suffix}.webp?v=street-finish-1`,import.meta.url).href;
    let done,fail;pending.push(new Promise((resolve,reject)=>{done=resolve;fail=reject;}));
    const texture=loader.load(url,done,undefined,error=>fail(new Error(`Could not load ${kind} detail: ${url}`,{cause:error})));
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;texture.anisotropy=4;texture.flipY=true;texture.colorSpace=colorSpace;return texture;
  };
  const map=load('color',THREE.SRGBColorSpace),normalMap=colorOnly?null:load('normal',THREE.NoColorSpace),surfaceMap=packed?load('surface',THREE.NoColorSpace):null;
  const ready=Promise.all(pending);ready.catch(()=>{});
  const result={map,normalMap,surfaceMap,roughnessMap:surfaceMap,ready};cache.set(kind,result);return result;
}

// BoxGeometry's normalized UVs otherwise stretch a full slab into each edge.
export function surfaceBoxGeometry(THREE,width,height,depth,repeatSize){
  const geometry=new THREE.BoxGeometry(width,height,depth),uv=geometry.attributes?.uv;
  if(!uv?.setXY)return geometry;
  const faceDimensions=[[depth,height],[depth,height],[width,depth],[width,depth],[width,height],[width,height]];
  for(let i=0;i<uv.count;i++){
    const [u,v]=faceDimensions[Math.floor(i/4)];
    uv.setXY(i,uv.getX(i)*u/repeatSize,uv.getY(i)*v/repeatSize);
  }
  return geometry;
}

// Keep an integer number of wraps around the seam, with planar end caps.
export function surfaceCylinderGeometry(THREE,top,bottom,height,segments,size){
  const geometry=new THREE.CylinderGeometry(top,bottom,height,segments);
  const {uv,position,normal}=geometry.attributes??{};
  if(!size||!uv?.setXY)return geometry;
  const turns=Math.max(1,Math.round(Math.PI*(top+bottom)/size));
  for(let i=0;i<uv.count;i++){
    if(Math.abs(normal.getY(i))>.99)uv.setXY(i,position.getX(i)/size,position.getZ(i)/size);
    else uv.setXY(i,uv.getX(i)*turns,uv.getY(i)*height/size);
  }
  return geometry;
}

// UVs belong to the model, so painted variants can share the same scan.
export function cc0PropMaterial(THREE,kind,color,{normalStrength=.25,side,flatShading=false}={}){
  const options={color,flatShading,...(side===undefined?{}:{side})};
  const scan=kind==='farm'?THREE.TextureLoader&&cc0SurfaceTextures(THREE,'farm'):cc0MaterialDetailTextures(THREE,kind);
  if(!scan||!THREE.MeshStandardMaterial)return new THREE.MeshLambertMaterial(options);
  return new THREE.MeshStandardMaterial({...options,map:scan.map,roughness:.86,
    ...(normalStrength?{normalMap:scan.normalMap,normalScale:new THREE.Vector2(normalStrength,normalStrength)}:{})});
}

const wovenMaterials=new WeakSet();
const clothWeaves=new WeakMap();
export function clothWeaveTexture(THREE){
  if(!THREE?.TextureLoader||typeof document==='undefined')return null;
  if(clothWeaves.has(THREE))return clothWeaves.get(THREE);
  let resolve,reject;
  const ready=new Promise((done,fail)=>{resolve=done;reject=fail;});
  ready.catch(()=>{});
  const texture=new THREE.TextureLoader().load(new URL('../data/textures/material-details/weave_color.webp',import.meta.url).href,resolve,undefined,reject);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
  // Treat the grayscale scan as a modulation mask, with 0.72 as the neutral point.
  texture.colorSpace=THREE.NoColorSpace;
  const result={texture,ready};clothWeaves.set(THREE,result);return result;
}
export function addCottonWeave(THREE,material,{projection='uv',strength=projection==='uv'?.86:.94}={}){
  if(!material||wovenMaterials.has(material))return material;
  const weave=clothWeaveTexture(THREE);if(!weave)return material;
  const base=material.onBeforeCompile,key=material.customProgramCacheKey?.()||'';
  material.onBeforeCompile=(shader,renderer)=>{
    base?.call(material,shader,renderer);shader.uniforms.uCc0CottonWeave={value:weave.texture};
    if(projection==='uv'){
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vCc0WeaveUv;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvCc0WeaveUv = uv;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vCc0WeaveUv;');
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uCc0CottonWeave;');
    const target='#include <alphamap_fragment>';
    const coordinate=projection==='uv'?'vCc0WeaveUv*vec2(1.20,.70)':'(vCitizenLocalPos.xy + vec2(.72,.08)*vCitizenLocalPos.z)*1.28';
    const weight=projection==='combined'?'vCitizenSurfaceType':'1.0';
    shader.fragmentShader=shader.fragmentShader.replace(target,`${target}\nfloat cc0FabricTone=texture2D(uCc0CottonWeave,${coordinate}).r;\ndiffuseColor.rgb*=1.0+(cc0FabricTone-.72)*1.85*${weight}*${strength.toFixed(3)};`);
  };
  material.customProgramCacheKey=()=>`${key}:cc0-cotton-weave-3:${projection}:${strength}`;
  wovenMaterials.add(material);return material;
}

export function cc0SurfaceTextures(THREE, kind) {
  const asset = CC0_SURFACES[kind];
  if (!asset) throw new Error(`Unknown CC0 surface: ${kind}`);
  let cache = runtimes.get(THREE);
  if (!cache) { cache = new Map(); runtimes.set(THREE, cache); }
  if (cache.has(kind)) return cache.get(kind);
  const loader = new THREE.TextureLoader(), pending = [];
  const load = (suffix, colorSpace) => {
    const url = new URL(`../data/textures/surfaces/${asset.id}_${suffix}_${asset.resolution ?? '1k'}.webp`, import.meta.url).href;
    let done, fail;
    pending.push(new Promise((resolve, reject) => { done = resolve; fail = reject; }));
    const texture = loader.load(url, done, undefined, error => fail(new Error(`Could not load CC0 surface: ${url}`, { cause: error })));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    texture.flipY = true;
    texture.colorSpace = colorSpace;
    return texture;
  };
  const map = load('diff', THREE.SRGBColorSpace), normalMap = load('nor_gl', THREE.NoColorSpace);
  const surfaceMap = load('arm', THREE.NoColorSpace), ready = Promise.all(pending);
  ready.catch(() => {});
  const surface = { asset, map, normalMap, roughnessMap: surfaceMap, aoMap: surfaceMap, ready };
  cache.set(kind, surface);
  return surface;
}

// One physical scale across tiles, transition strips and the underwater apron.
// Keep standard map chunks so the existing palette, footprints and rain compose.
export function addWorldSurfaceUV(material, worldSize) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile?.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec3 surfaceWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz / ${worldSize.toFixed(6)};
      vec3 surfaceProjectionNormal = abs(mat3(modelMatrix) * normal);
      vec2 surfaceWorldUv = surfaceWorldPosition.xz;
      // Exposed map borders need a vertical projection, not stretched topsoil.
      if(surfaceProjectionNormal.x > surfaceProjectionNormal.y && surfaceProjectionNormal.x > surfaceProjectionNormal.z)
        surfaceWorldUv = vec2(surfaceWorldPosition.z, -surfaceWorldPosition.y);
      else if(surfaceProjectionNormal.z > surfaceProjectionNormal.y)
        surfaceWorldUv = vec2(surfaceWorldPosition.x, -surfaceWorldPosition.y);
      #ifdef USE_MAP
        vMapUv = surfaceWorldUv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = surfaceWorldUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = surfaceWorldUv;
      #endif
      #ifdef USE_AOMAP
        vAoMapUv = surfaceWorldUv;
      #endif`);
  };
  material.customProgramCacheKey = () => `${key}:cc0-world-uv-v1:${worldSize}`;
  return material;
}

export function cc0GroundMaterial(THREE, kind, normalMaps = true) {
  const surface = cc0SurfaceTextures(THREE, kind);
  const material = new THREE.MeshStandardMaterial({
    map: surface.map, normalMap: normalMaps ? surface.normalMap : null,
    normalScale: new THREE.Vector2(.42, .42),
    roughnessMap: surface.roughnessMap, aoMap: surface.aoMap,
    roughness: 1, metalness: 0, aoMapIntensity: .45,
    color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, dithering: true,
  });
  // Keep the coast's warm palette while retaining the scan's fine grains.
  if(kind==='sand')material.color.setRGB(2.1,1.85,1.35);
  material.userData.cc0Surface = kind;
  return addWorldSurfaceUV(material, surface.asset.worldSize);
}
