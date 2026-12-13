// Photographic PBR scans share a world-space projection across all rock tiers.
export function createRockSurfaceMaterial(THREE, surface, normalMaps = true, wetness = { value: 0 }, baseSurface = null) {
  const material = new THREE.MeshStandardMaterial({
    map: surface.map, normalMap: normalMaps ? surface.normalMap : null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: surface.roughnessMap, aoMap: surface.aoMap,
    roughness: 1, metalness: 0, aoMapIntensity: .7,
    color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, dithering: true,
  });
  material.userData.naturalRock = true;
  material.userData.rockSurfaceScale = { value: 1 / surface.asset.worldSize };
  material.userData.rockSurfaceVariation = { value: 1 };
  material.userData.rockBaseSurface = baseSurface;
  if (baseSurface) material.defines = { STONE_LAYERED: 1 };
  material.onBeforeCompile = shader => {
    shader.uniforms.uStoneWetness = wetness;
    shader.uniforms.uStoneTextureScale = material.userData.rockSurfaceScale;
    shader.uniforms.uStoneVariation = material.userData.rockSurfaceVariation;
    if (baseSurface) {
      shader.uniforms.uStoneBaseMap = { value: baseSurface.map };
      shader.uniforms.uStoneBaseNormal = { value: baseSurface.normalMap };
      shader.uniforms.uStoneBaseSurface = { value: baseSurface.surfaceMap };
      shader.uniforms.uStoneBaseScale = { value: 1 / baseSurface.asset.worldSize };
    }
    const varyings = `
varying vec3 vStoneWorldPosition;
varying vec3 vStoneWorldNormal;
#ifdef STONE_LAYERED
varying float vStoneLayerBlend;
#endif`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>' + varyings + `
        #ifdef STONE_LAYERED
        attribute float rockBlend;
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vStoneWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vStoneWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        #ifdef STONE_LAYERED
        vStoneLayerBlend = rockBlend;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>' + varyings + `
        uniform float uStoneWetness;
        uniform float uStoneTextureScale;
        uniform float uStoneVariation;
        #ifdef STONE_LAYERED
        uniform sampler2D uStoneBaseMap;
        uniform sampler2D uStoneBaseNormal;
        uniform sampler2D uStoneBaseSurface;
        uniform float uStoneBaseScale;
        #endif
        vec2 stoneHash(vec2 p) {
          return fract(sin(vec2(dot(p, vec2(127.1, 311.7)),
            dot(p, vec2(269.5, 183.3)))) * 43758.5453);
        }
        float stoneNoise(vec2 p) {
          vec2 cell = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(stoneHash(cell).x, stoneHash(cell + vec2(1.0, 0.0)).x, f.x),
            mix(stoneHash(cell + vec2(0.0, 1.0)).x, stoneHash(cell + vec2(1.0)).x, f.x), f.y);
        }
        struct StonePatch { vec2 a; vec2 b; vec2 dx; vec2 dy; float blend; };
        StonePatch stonePatch(vec2 uv) {
          // Overlapping scan offsets change over broad, continuous patches,
          // independently of the tile grid. No UV warp or rotation.
          float choice = stoneNoise(uv * .31) * 7.0;
          float index = floor(choice);
          StonePatch sampleSet;
          sampleSet.a = uv + stoneHash(vec2(index, 19.0)) * 11.0 * uStoneVariation;
          sampleSet.b = uv + stoneHash(vec2(index + 1.0, 19.0)) * 11.0 * uStoneVariation;
          sampleSet.dx = dFdx(uv); sampleSet.dy = dFdy(uv);
          sampleSet.blend = smoothstep(.15, .85, fract(choice));
          return sampleSet;
        }
        vec4 stoneTexel(sampler2D field, vec2 uv, vec2 dx, vec2 dy) {
          #ifdef texture2DGradEXT
            return texture2DGradEXT(field, uv, dx, dy);
          #else
            return texture2D(field, uv);
          #endif
        }
        vec4 stonePatchRead(sampler2D field, StonePatch sampleSet) {
          return mix(stoneTexel(field, sampleSet.a, sampleSet.dx, sampleSet.dy),
            stoneTexel(field, sampleSet.b, sampleSet.dx, sampleSet.dy), sampleSet.blend);
        }
        vec4 stoneRead(sampler2D field, StonePatch x, StonePatch y, StonePatch z, vec3 weights) {
          return stonePatchRead(field, x) * weights.x
            + stonePatchRead(field, y) * weights.y
            + stonePatchRead(field, z) * weights.z;
        }
        #ifdef USE_NORMALMAP
        vec2 stoneSlope(sampler2D field, StonePatch sampleSet, vec2 scale) {
          vec3 a = stoneTexel(field, sampleSet.a, sampleSet.dx, sampleSet.dy).xyz * 2.0 - 1.0;
          vec3 b = stoneTexel(field, sampleSet.b, sampleSet.dx, sampleSet.dy).xyz * 2.0 - 1.0;
          return mix(a.xy / max(a.z, .35), b.xy / max(b.z, .35), sampleSet.blend) * scale;
        }
        vec3 stoneGradient(sampler2D field, StonePatch x, StonePatch y, StonePatch z, vec3 weights, vec3 signs, vec2 scale) {
          vec2 dx = stoneSlope(field, x, scale), dy = stoneSlope(field, y, scale), dz = stoneSlope(field, z, scale);
          return vec3(0.0, dx.y, -dx.x * signs.x) * weights.x
            + vec3(dy.x, 0.0, -dy.y * signs.y) * weights.y
            + vec3(dz.x * signs.z, dz.y, 0.0) * weights.z;
        }
        #endif`)
      .replace('#include <map_fragment>', `
        vec3 stoneN = normalize(vStoneWorldNormal);
        vec3 stoneSigns = step(vec3(0.0), stoneN) * 2.0 - 1.0;
        vec3 stoneWeights = pow(abs(stoneN), vec3(4.0));
        stoneWeights /= max(dot(stoneWeights, vec3(1.0)), 0.0001);
        vec3 stoneP = vStoneWorldPosition * uStoneTextureScale;
        StonePatch stoneX = stonePatch(vec2(-stoneP.z * stoneSigns.x, stoneP.y));
        StonePatch stoneY = stonePatch(vec2(stoneP.x, -stoneP.z * stoneSigns.y));
        StonePatch stoneZ = stonePatch(vec2(stoneP.x * stoneSigns.z, stoneP.y));
        #ifdef STONE_LAYERED
          vec3 stoneBaseP = vStoneWorldPosition * uStoneBaseScale;
          StonePatch stoneBaseX = stonePatch(vec2(-stoneBaseP.z * stoneSigns.x, stoneBaseP.y));
          StonePatch stoneBaseY = stonePatch(vec2(stoneBaseP.x, -stoneBaseP.z * stoneSigns.y));
          StonePatch stoneBaseZ = stonePatch(vec2(stoneBaseP.x * stoneSigns.z, stoneBaseP.y));
          float stoneLayer = clamp(vStoneLayerBlend, 0.0, 1.0);
        #endif
        #ifdef USE_MAP
          vec4 stoneColor = stoneRead(map, stoneX, stoneY, stoneZ, stoneWeights);
          #ifdef STONE_LAYERED
            stoneColor = mix(stoneRead(uStoneBaseMap, stoneBaseX, stoneBaseY, stoneBaseZ, stoneWeights), stoneColor, stoneLayer);
          #endif
          diffuseColor *= stoneColor;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vec4 stoneSurface = stoneRead(roughnessMap, stoneX, stoneY, stoneZ, stoneWeights);
        #elif defined( USE_AOMAP )
          vec4 stoneSurface = stoneRead(aoMap, stoneX, stoneY, stoneZ, stoneWeights);
        #endif
        #if defined( STONE_LAYERED ) && (defined( USE_ROUGHNESSMAP ) || defined( USE_AOMAP ))
          stoneSurface = mix(stoneRead(uStoneBaseSurface, stoneBaseX, stoneBaseY, stoneBaseZ, stoneWeights), stoneSurface, stoneLayer);
        #endif`)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = roughness;
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor *= stoneSurface.g;
        #endif
        roughnessFactor = mix(roughnessFactor, max(.28, roughnessFactor * .52),
          clamp(uStoneWetness, 0.0, 1.0) * (.75 + stoneWeights.y * .25));`)
      .replace('#include <normal_fragment_maps>', `
        #ifdef USE_NORMALMAP
          vec3 gradient = stoneGradient(normalMap, stoneX, stoneY, stoneZ, stoneWeights, stoneSigns, normalScale);
          #ifdef STONE_LAYERED
            gradient = mix(stoneGradient(uStoneBaseNormal, stoneBaseX, stoneBaseY, stoneBaseZ, stoneWeights, stoneSigns, normalScale), gradient, stoneLayer);
          #endif
          vec3 stoneBase = inverseTransformDirection(normal, viewMatrix);
          gradient -= stoneBase * dot(gradient, stoneBase);
          normal = normalize(mat3(viewMatrix) * (stoneBase + gradient * faceDirection));
        #endif`)
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment
        .replace('texture2D( aoMap, vAoMapUv ).r', 'stoneSurface.r'));
  };
  material.customProgramCacheKey = () => 'cc0-rock-patches-v2' + (baseSurface ? ':layered' : '');
  return material;
}
