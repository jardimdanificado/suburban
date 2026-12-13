import {TERRAIN_TRACK_GLSL,GRASS_TRACK_HOLD,GRASS_TRACK_LIFE} from './terrain_tracks.js?v=grass-soil-carry-1';
import {applyGrassPaletteToMaterial} from './grass_palette.js';
// Dense, rooted blade geometry. The terrain stays still; only leaf tips bend.
const BLADES_PER_AXIS = 10;
// A 16 × 16 overview chunk holds at most 4 × 4 blades per tile.
const MAX_BATCHED_BLADES = 4096;
function hash(x, z, salt = 0) {
  let value = Math.imul(x ^ Math.imul(z, 374761393) ^ salt, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return (value >>> 0) / 4294967296;
}

// A jittered world-space lattice gives every grass tile equal coverage. Roots
// are sampled on the actual terrain triangles, including slopes and borders.
export function grassRoots(positions,colors,excludedCells=new Set(),options={}){
  const job=grassRootSteps(positions,colors,excludedCells,options);
  let step=job.next();while(!step.done)step=job.next();return step.value;
}
export function* grassRootSteps(positions, colors, excludedCells = new Set(), {bladesPerAxis = BLADES_PER_AXIS,acceptRoot=null,excludedCircles=null} = {}) {
  const axis=Math.max(0,Math.floor(bladesPerAxis));
  if(!axis)return {roots:new Float32Array(),shapes:new Float32Array(),shades:new Float32Array()};
  // Allocate numeric buffers once instead of growing three boxed-number arrays
  // and copying millions of values when a field completes.
  let areaSum=0;
  for(let i=0;i<positions.length;i+=9)areaSum+=Math.max(0,(positions[i+5]-positions[i+2])*(positions[i+6]-positions[i])-(positions[i+3]-positions[i])*(positions[i+8]-positions[i+2]))*.5;
  let capacity=Math.max(16,Math.ceil(areaSum*axis*axis)+32),count=0;
  let roots=new Float32Array(capacity*3),shapes=new Float32Array(capacity*4),shades=new Float32Array(capacity);
  const occupied=new Map();
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(i, i + 9);
    const area = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (area < 1e-7) {yield;continue;} // Ignore vertical retaining faces and undersides.
    const minX = Math.floor(Math.min(ax, bx, cx) * axis);
    const maxX = Math.ceil(Math.max(ax, bx, cx) * axis);
    const minZ = Math.floor(Math.min(az, bz, cz) * axis);
    const maxZ = Math.ceil(Math.max(az, bz, cz) * axis);
    // Only circles touching this triangle's candidate lattice can graze a root.
    // The lattice bounds include the barycentric edge tolerance and jitter.
    // Custom root callbacks may change the circles before each candidate.
    const localCircles=!acceptRoot&&excludedCircles?.length?excludedCircles.filter(p=>{
      if(!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(p.r2))return true;
      const dx=Math.max(minX/axis-p.x,0,p.x-maxX/axis),dz=Math.max(minZ/axis-p.z,0,p.z-maxZ/axis);
      return dx*dx+dz*dz<=p.r2;
    }):excludedCircles;
    for (let z = minZ; z < maxZ; z++) for (let x = minX; x < maxX; x++) {
      const px = (x + .15 + hash(x, z, 17) * .7) / axis;
      const pz = (z + .15 + hash(x, z, 31) * .7) / axis;
      if(acceptRoot&&!acceptRoot(Math.fround(px),Math.fround(pz)))continue;
      const wb = ((pz - az) * (cx - ax) - (px - ax) * (cz - az)) / area;
      const wc = ((bz - az) * (px - ax) - (bx - ax) * (pz - az)) / area;
      const wa = 1 - wb - wc;
      if (wa < -1e-7 || wb < -1e-7 || wc < -1e-7) continue;
      let row=occupied.get(z);
      if(row?.has(x))continue;
      if(excludedCells.size&&excludedCells.has(`${Math.floor(px)},${Math.floor(pz)}`))continue;
      if(localCircles?.length){let grazed=false;for(let c=0;c<localCircles.length;c++){const p=localCircles[c],dx=px-p.x,dz=pz-p.z;if(dx*dx+dz*dz<=p.r2){grazed=true;break;}}if(grazed)continue;}
      if(!row){row=new Set();occupied.set(z,row);}
      row.add(x);
      const seed = hash(x, z, 71);
      if(count===capacity){
        capacity=Math.ceil(capacity*1.5);
        const nextRoots=new Float32Array(capacity*3),nextShapes=new Float32Array(capacity*4),nextShades=new Float32Array(capacity);
        nextRoots.set(roots);nextShapes.set(shapes);nextShades.set(shades);
        roots=nextRoots;shapes=nextShapes;shades=nextShades;
      }
      roots[count*3]=px;roots[count*3+1]=ay*wa+by*wb+cy*wc-.003;roots[count*3+2]=pz;
      shapes[count*4]=hash(x,z,47)*Math.PI*2;shapes[count*4+1]=.16+seed*.13;
      shapes[count*4+2]=.018+hash(x,z,59)*.012;shapes[count*4+3]=seed*Math.PI*2;
      const ao = colors ? colors[i] * wa + colors[i + 3] * wb + colors[i + 6] * wc : 1;
      shades[count++]=ao*(.88+hash(x,z,83)*.24);
    }
    yield;
  }
  return {roots:roots.slice(0,count*3),shapes:shapes.slice(0,count*4),shades:shades.slice(0,count)};
}

export function createVolumetricGrassMaterial(THREE, base, time, tracks = null, {details = false, tallMeadow = false, distanceBand = null, grassField = null, grassPalette = null} = {}) {
  const material = new THREE.MeshLambertMaterial({
    color: details ? 0xffffff : base?.color?.clone().multiplyScalar(.82) ?? 0x4b6832,
    map: base?.map ?? null,
    side: THREE.DoubleSide, transparent: false, depthWrite: true,
  });
  material.defaultAttributeValues={...material.defaultAttributeValues,grassShelter:[0,0,0,0]};
  material.onBeforeCompile = shader => {
    shader.uniforms.grassSimTick = time;
    shader.uniforms.uGrassPixelsPerTile = distanceBand?.pixelsPerTile ?? { value: 32 };
    shader.uniforms.uGrassZoom = distanceBand?.zoom ?? { value: 1 };
    shader.uniforms.uGrassPerspective = distanceBand?.perspective ?? { value: 0 };
    shader.uniforms.uGrassFieldMap = grassField?.map ?? { value: null };
    shader.uniforms.uGrassFieldWorldSize = grassField?.worldSize ?? { value: { x: 128, y: 128 } };
    shader.uniforms.uGrassFieldEnabled = grassField?.enabled ?? { value: 0 };
    shader.uniforms.uGrassFieldMaxHeight = grassField?.maxHeight ?? { value: 1.40 };
    if(tracks)Object.assign(shader.uniforms,tracks);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      ${tracks ? TERRAIN_TRACK_GLSL : ""}
      attribute vec3 grassRoot;
      attribute vec4 grassShelter;
      varying vec4 vGrassShelter;
      varying vec2 vShelterWorld;
      attribute vec4 grassShape;
      attribute float grassShade;
      attribute vec3 grassTint;
      varying vec3 vGrassTint;
      ${details ? `attribute vec3 detailColor; attribute float detailPart;
      attribute vec4 detailB;
      attribute vec4 detailC;
      attribute float detailType;
      vec3 meadowColor(float detailPart, vec3 green, vec3 bloom){
        if(detailPart > 2.5)return mix(bloom,vec3(.97,.54,.09),.54);
        if(detailPart > 1.5)return green*.73;
        if(detailPart > .5)return bloom;
        return green;
      }` : ""}
      uniform float grassSimTick;
      uniform float uGrassPixelsPerTile;
      uniform float uGrassZoom;
      uniform float uGrassPerspective;
      uniform sampler2D uGrassFieldMap;
      uniform vec2 uGrassFieldWorldSize;
      uniform float uGrassFieldEnabled;
      uniform float uGrassFieldMaxHeight;
      varying float vBandT;
      varying float vBladeHeight;
      varying float vBladeShade;
      ${details ? "varying vec3 vDetailColor;" : ""}
      ${tracks ? "varying vec2 vBladeWorld;" : ""}
      float grassTuftHeight(vec2 world){
        vec2 p=world*1.7,cell=floor(p),f=fract(p);
        f=f*f*(3.0-2.0*f);
        vec4 n=fract(sin(vec4(dot(cell,vec2(127.1,311.7)),dot(cell+vec2(1.0,0.0),vec2(127.1,311.7)),dot(cell+vec2(0.0,1.0),vec2(127.1,311.7)),dot(cell+vec2(1.0),vec2(127.1,311.7))))*43758.5453);
        return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
      }
    `).replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      ${details?'':`// Soft folded leaves catch light differently on either side.
      vec2 normalAcross=vec2(cos(grassShape.x),sin(grassShape.x));
      vec2 normalForward=vec2(-normalAcross.y,normalAcross.x);
      vec2 leafTilt=normalForward*.48+normalAcross*position.x*.24;
      objectNormal=normalize(vec3(leafTilt.x,1.0,leafTilt.y));`}
    `).replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_MAP
        vMapUv = (mapTransform * vec3(grassRoot.xz / 8.0, 1.0)).xy;
      #endif
    `).replace('#include <begin_vertex>', `#include <begin_vertex>
      ${details ? `vec4 organ = detailType < .5 ? vec4(position,detailPart) : (detailType < 1.5 ? detailB : detailC);
      vec3 bladePosition = organ.xyz;` : 'vec3 bladePosition = position;'}
      float h = bladePosition.y;
      float angle = grassShape.x;
      vec2 across = vec2(cos(angle), sin(angle));
      vec2 forward = vec2(-across.y, across.x);
      vec3 bandWorldRoot = (modelMatrix * vec4(grassRoot, 1.0)).xyz;
      bool bandIsPersp = uGrassPerspective > 0.5 || projectionMatrix[3][3] < 0.5;
      float bandT = 0.0;
      if (bandIsPersp) {
        bandT = smoothstep(10.0, 52.0, distance(cameraPosition, bandWorldRoot));
      } else {
        float pxBand = 1.0 - smoothstep(4.0, 26.0, uGrassPixelsPerTile);
        bandT = pxBand;
      }
      float baseRank = fract(grassShape.w * 1.6180339 + fract(grassRoot.x * 13.37 + grassRoot.z * 7.91) * 0.37);
      float fieldHeight = 0.24;
      float fieldType = 1.0;
      float fieldTall = 0.0;
      float fieldScale = 1.0;
      float fieldWidthScale = 1.0;
      vec3 fieldTint = vec3(1.0);
      if (uGrassFieldEnabled > 0.5) {
        vec2 fieldCoord = clamp(bandWorldRoot.xz, vec2(0.5), uGrassFieldWorldSize - vec2(0.5));
        vec2 gridPos = fieldCoord - vec2(0.5);
        vec2 baseCell = floor(gridPos);
        vec2 cellFrac = gridPos - baseCell;
        vec2 uv00 = (baseCell + vec2(0.5, 0.5)) / uGrassFieldWorldSize;
        vec2 uv10 = (baseCell + vec2(1.5, 0.5)) / uGrassFieldWorldSize;
        vec2 uv01 = (baseCell + vec2(0.5, 1.5)) / uGrassFieldWorldSize;
        vec2 uv11 = (baseCell + vec2(1.5, 1.5)) / uGrassFieldWorldSize;
        float h00 = texture2D(uGrassFieldMap, uv00).r;
        float h10 = texture2D(uGrassFieldMap, uv10).r;
        float h01 = texture2D(uGrassFieldMap, uv01).r;
        float h11 = texture2D(uGrassFieldMap, uv11).r;
        fieldHeight = mix(mix(h00, h10, cellFrac.x), mix(h01, h11, cellFrac.x), cellFrac.y) * uGrassFieldMaxHeight;
        vec2 nearestUv = (floor(clamp(bandWorldRoot.xz, vec2(0.0), uGrassFieldWorldSize - vec2(0.01))) + vec2(0.5)) / uGrassFieldWorldSize;
        fieldType = floor(texture2D(uGrassFieldMap, nearestUv).g * 255.0 + 0.5);
        fieldTall = clamp((fieldHeight - 0.32) / 0.90, 0.0, 1.0);
        float tuftNoise = fract(sin(dot(floor(bandWorldRoot.xz * 2.1), vec2(12.9898, 78.233))) * 43758.5453);
        if (fieldType < 0.5) {
          fieldScale = clamp(fieldHeight / 0.225, 0.52, 2.2) * mix(0.90, 1.10, tuftNoise);
          fieldTint = vec3(0.94, 1.08, 0.88);
        } else if (fieldType < 1.5) {
          fieldScale = clamp(fieldHeight / 0.225, 0.55, 4.4) * mix(0.80, 1.20, tuftNoise);
          fieldTint = mix(vec3(0.98, 1.02, 0.86), vec3(1.08, 1.06, 0.80), h * fieldTall);
        } else if (fieldType < 2.5) {
          fieldScale = clamp(fieldHeight / 0.225, 0.58, 6.4) * mix(0.66, 1.18, tuftNoise);
          fieldWidthScale = mix(1.0, 1.48, fieldTall);
          fieldTint = mix(vec3(0.94, 1.01, 0.78), vec3(1.18, 1.07, 0.66), h * fieldTall);
        } else if (fieldType < 3.5) {
          fieldScale = clamp(fieldHeight / 0.225, 0.55, 4.2) * mix(0.74, 1.22, tuftNoise);
          fieldWidthScale = mix(1.0, 1.22, fieldTall);
          fieldTint = mix(vec3(0.96, 0.93, 0.72), vec3(1.22, 1.03, 0.58), h * 0.65);
        } else {
          fieldScale = clamp(fieldHeight / 0.225, 0.60, 6.5) * mix(0.82, 1.18, tuftNoise);
          fieldWidthScale = mix(1.0, 1.45, fieldTall);
          fieldTint = mix(vec3(0.74, 0.96, 0.82), vec3(0.86, 1.02, 0.76), h * fieldTall);
        }
      }
      ${details
        ? `bool isFlower = grassShape.z > 0.04;
      float bandRank = isFlower ? baseRank * 0.72 : 0.30 + baseRank * 0.70;
      float bandKeep = bandIsPersp ? mix(1.0, isFlower ? 0.14 : 0.06, bandT) : mix(1.0, isFlower ? 0.55 : 0.14, bandT);
      float bandFade = 1.0 - smoothstep(max(0.0, bandKeep - 0.14), bandKeep, bandRank);
      ${tallMeadow
        ? `float tallBloomActive = uGrassFieldEnabled > 0.5 ? smoothstep(0.42, 0.74, fieldHeight) * step(0.5, fieldType) : 1.0;
      float tallDetailScale = uGrassFieldEnabled > 0.5 ? clamp(fieldHeight / 1.05, 0.45, 1.28) * tallBloomActive : 1.0;
      float widthScale = mix(1.0, .65, bandT) * bandFade * mix(1.0, 1.15, fieldTall) * tallBloomActive;
      float heightScale = mix(1.0, .65, bandT) * bandFade * tallDetailScale;`
        : `float regrowth = uGrassFieldEnabled > 0.5 ? smoothstep(.165, .215, fieldHeight) : 1.0;
      float detailFieldScale = clamp(fieldHeight / 0.24, 0.68, 2.35) * regrowth;
      float widthScale = mix(1.0, .65, bandT) * bandFade * regrowth;
      float heightScale = mix(1.0, .65, bandT) * bandFade * detailFieldScale;`}
      float leanScale = 0.065;`
        : `float bandKeep = bandIsPersp ? mix(1.0, .22, bandT) : mix(1.0, .55, bandT);
      float bandFade = 1.0 - smoothstep(max(0.0, bandKeep - .10), bandKeep, baseRank);
      float bladeWidthRank = fract(sin(dot(floor(bandWorldRoot.xz * 128.0), vec2(63.31, 27.19))) * 9513.71);
      float tuftShape=mix(.68,1.18,grassTuftHeight(bandWorldRoot.xz));
      // Retain overlapping tufts at middle distance, then reduce their scale.
      float widthScale = mix(1.0, .85, bandT) * bandFade * fieldWidthScale * mix(.70, 1.30, bladeWidthRank);
      float heightScale = mix(1.0, .72, bandT) * bandFade * fieldScale * tuftShape;
      float leanScale = .070;`}
      // Use the canopy's seeded 15–24 simulation-tick pose interval.
      float windSeed = fract(sin(dot(floor(grassRoot.xz * 2.0), vec2(12.9898, 78.233))) * 43758.5453);
      float interval = 15.0 + floor(windSeed * 10.0);
      float windEpoch = floor((grassSimTick + windSeed * 100.0) / interval);
      float bend = h;
      float arch = ${!details ? "bend * bend * mix(1.0, 1.45, fieldTall)" : "bend"};
      vec2 wind = vec2(.75, .35) * sin(windEpoch * .68 + grassShape.w) * .018 * mix(1.0, 0.45, bandT) * bandFade${!details ? " * (1.0 + fieldTall * 1.25)" : tallMeadow ? " * (1.0 + fieldTall * 0.9)" : ""};
      transformed = grassRoot + vec3(
        across.x * bladePosition.x * grassShape.z * ${details?'1.0':'1.25'} * widthScale + forward.x * (arch * leanScale * heightScale + bladePosition.z * grassShape.z * widthScale) + wind.x * arch,
        h * grassShape.y * heightScale,
        across.y * bladePosition.x * grassShape.z * ${details?'1.0':'1.25'} * widthScale + forward.y * (arch * leanScale * heightScale + bladePosition.z * grassShape.z * widthScale) + wind.y * arch);
      ${tracks ? `float contactStrength = terrainTrackStrength(grassRoot.xz, ${GRASS_TRACK_HOLD.toFixed(1)}, ${GRASS_TRACK_LIFE.toFixed(1)});
      // Expand grass contact by 2.5 cm while keeping sand imprints unchanged.
      for(int side=0;side<4;side++){
        vec2 offset=side==0?vec2(.025,0.0):side==1?vec2(-.025,0.0):side==2?vec2(0.0,.025):vec2(0.0,-.025);
        contactStrength=max(contactStrength,terrainTrackStrength(grassRoot.xz+offset, ${GRASS_TRACK_HOLD.toFixed(1)}, ${GRASS_TRACK_LIFE.toFixed(1)}));
      }
      float recovery=1.0-contactStrength;
      transformed = grassRoot + (transformed - grassRoot) * recovery;
      transformed.xz += across * (h * contactStrength * recovery * 0.35 * fieldTall);` : ""}
      ${details ? `vec3 green = vec3(.135,.30,.051) * fieldTint;
      ${grassPalette?'green=mix(green,vec3(.88),uGrassPaletteEnabled);':''}
      vDetailColor=meadowColor(organ.w,green,detailColor);` : ''}
      vGrassShelter=grassShelter;
      vShelterWorld=(modelMatrix*vec4(transformed,1.0)).xz;
      vBandT = bandT;
      vBladeHeight = ${details?'mod(organ.w,2.0)':'h'};
      vBladeShade = grassShade;
      vGrassTint = grassTint * ${grassPalette&&!details ? 'mix(fieldTint,vec3(1.0),uGrassPaletteEnabled)' : 'fieldTint'};
      ${tracks ? "vBladeWorld = (modelMatrix * vec4(transformed, 1.0)).xz;" : ""}
    `);
    // Folded leaf normals give the canopy volume without using terrain facets.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      ${tracks ? TERRAIN_TRACK_GLSL : ""}
      varying vec3 vGrassTint;
      varying vec4 vGrassShelter;
      varying vec2 vShelterWorld;
      varying float vBandT;
      varying float vBladeHeight;
      varying float vBladeShade;
      ${details ? "varying vec3 vDetailColor;" : ""}
      ${tracks ? "varying vec2 vBladeWorld;" : ""}
    `).replace('#include <color_fragment>', `#include <color_fragment>
      if(vGrassShelter.z>vGrassShelter.x && all(greaterThanEqual(vShelterWorld,vGrassShelter.xy)) && all(lessThanEqual(vShelterWorld,vGrassShelter.zw)))discard;
      ${tracks ? `if (terrainTrackStrength(vBladeWorld, ${GRASS_TRACK_HOLD.toFixed(1)}, ${GRASS_TRACK_LIFE.toFixed(1)}) > .98) discard;` : ""}
      ${details ? "diffuseColor.rgb *= vDetailColor * vBladeShade;" : `diffuseColor.rgb *= vGrassTint * vBladeShade * mix(${grassPalette ? 'vec3(.68, .76, .63)' : 'vec3(.59, .68, .45)'}, vec3(1.19, 1.16, 1.02), smoothstep(0.0,1.0,vBladeHeight));`}
    `).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal = normalize(vNormal);
    `);
  };
  material.customProgramCacheKey = () => `lambert-grass-canopy-ticks-v6-details-${details}-tall-${tallMeadow}-tracks-${!!tracks}-field-${!!grassField}:tuft-volume-v3:meadow-2`;
  if(grassPalette)applyGrassPaletteToMaterial(material,grassPalette,{grass:true,details});
  return material;
}

export function createVolumetricGrassMesh(THREE, surface, material, {excludedCells, excludedCircles=null, materialKey = 'volumetricGrass',bladesPerAxis=BLADES_PER_AXIS,rootData=null,segments=1} = {}) {
  const {roots, shapes, shades} = rootData??grassRoots(surface.getAttribute('position').array, surface.getAttribute('color')?.array, excludedCells,{bladesPerAxis,excludedCircles});
  const geometry = new THREE.InstancedBufferGeometry();
  // A rigid triangle has a sharp silhouette without intermediate curved joints.
  const blade=grassBladeSurface(segments);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(blade.positions,3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(blade.normals,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(blade.uvs,2));
  geometry.setIndex(blade.indices);
  geometry.setAttribute('grassRoot', new THREE.InstancedBufferAttribute(roots, 3));
  geometry.setAttribute('grassShape', new THREE.InstancedBufferAttribute(shapes, 4));
  geometry.setAttribute('grassShade', new THREE.InstancedBufferAttribute(shades, 1));
  geometry.setAttribute('grassTint', new THREE.InstancedBufferAttribute(rootData?.tints??new Float32Array(roots.length).fill(1), 3));
  geometry.instanceCount = roots.length / 3;
  surface.computeBoundingBox();
  geometry.boundingBox = surface.boundingBox.clone();
  geometry.boundingBox.min.addScalar(-.5);
  geometry.boundingBox.max.add(new THREE.Vector3(.5, 1.8, .5));
  geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.terrainMaterialKey = materialKey;
  return mesh;
}

export function grassBladeSurface(segments = 1){
  if (segments <= 1) {
    return {
      positions:[-1,0,0, 1,0,0, .3,1,0],
      normals:[0,1,0, 0,1,0, 0,1,0],
      uvs:[0,0, 1,0, .65,1],
      indices:[0,1,2],
    };
  }
  const positions = [], normals = [], uvs = [], indices = [];
  const nSeg = Math.floor(segments);
  for (let s = 0; s < nSeg; s++) {
    const t = s / nSeg;
    const halfW = (1 - t) * (1 - t * .4);
    const cx = t * t * 0.22;
    positions.push(cx - halfW, t, 0, cx + halfW, t, 0);
    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0.5 - halfW * 0.5, t, 0.5 + halfW * 0.5, t);
  }
  positions.push(0.3, 1, 0);
  normals.push(0, 1, 0);
  uvs.push(0.65, 1);
  for (let s = 0; s < nSeg - 1; s++) {
    const b0 = s * 2, b1 = b0 + 1, t0 = b0 + 2, t1 = b0 + 3;
    indices.push(b0, b1, t1, b0, t1, t0);
  }
  const topBase = (nSeg - 1) * 2;
  indices.push(topBase, topBase + 1, nSeg * 2);
  return { positions, normals, uvs, indices };
}

// Single-triangle instances cost more to draw than a contiguous field of
// triangles on some WebGL backends. Expand small patches after tinting.
export function batchGrassBlades(THREE, mesh) {
  const source = mesh.geometry;
  const count = source.instanceCount;
  const posAttr = source.attributes?.position;
  const vertexCount = posAttr ? (posAttr.count ?? (posAttr.array.length / posAttr.itemSize)) : 3;
  if (!source.isInstancedBufferGeometry || count === 0 || count > MAX_BATCHED_BLADES || vertexCount !== 3) return false;

  const batch = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const {array, itemSize} = attribute;
    const values = new array.constructor(count * 3 * itemSize);
    if (attribute.isInstancedBufferAttribute) {
      // All three vertices use the same root, shape, shade and tint.
      for (let i = 0; i < count; i++) {
        const start = i * itemSize;
        const dest = start * 3;
        for (let c = 0; c < itemSize; c++) {
          const value = array[start + c];
          values[dest + c] = value;
          values[dest + itemSize + c] = value;
          values[dest + 2 * itemSize + c] = value;
        }
      }
    } else {
      // The blade surface has three vertices with indices [0, 1, 2].
      for (let i = 0; i < count; i++) values.set(array, i * array.length);
    }
    batch.setAttribute(name, new THREE.BufferAttribute(values, itemSize, attribute.normalized));
  }
  batch.userData.grassBladeCount = count;
  batch.boundingBox = source.boundingBox;
  batch.boundingSphere = source.boundingSphere;
  mesh.geometry = batch;
  source.dispose();
  return true;
}
