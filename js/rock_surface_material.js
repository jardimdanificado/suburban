// Bedrock uses one world-space field across tiles, slopes and cliff faces.
// Every map shares the projection; relief never follows unrelated mesh UVs.
export function createRockSurfaceMaterial(THREE, surface, normalMaps = true, wetness = { value: 0 }) {
  const material = new THREE.MeshStandardMaterial({
    map: surface.map, normalMap: normalMaps ? surface.normalMap : null,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: surface.roughnessMap, aoMap: surface.aoMap,
    roughness: 1, metalness: 0, aoMapIntensity: .7,
    color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, dithering: true,
  });
  material.userData.naturalRock = true;
  material.userData.rockSurfaceScale = { value: 1 / surface.asset.worldSize };
  material.onBeforeCompile = shader => {
    shader.uniforms.uStoneWetness = wetness;
    shader.uniforms.uStoneTextureScale = material.userData.rockSurfaceScale;
    const varyings = '\nvarying vec3 vStoneWorldPosition;\nvarying vec3 vStoneWorldNormal;';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>' + varyings)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vStoneWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vStoneWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>' + varyings + `
        uniform float uStoneWetness;
        uniform float uStoneTextureScale;
        vec4 stoneRead(sampler2D field, vec2 uvX, vec2 uvY, vec2 uvZ, vec3 weights) {
          return texture2D(field, uvX) * weights.x
            + texture2D(field, uvY) * weights.y
            + texture2D(field, uvZ) * weights.z;
        }
        #ifdef USE_NORMALMAP
        vec2 stoneSlope(sampler2D field, vec2 scale, vec2 uv) {
          vec3 mapN = texture2D(field, uv).xyz * 2.0 - 1.0;
          return mapN.xy * scale / max(mapN.z, .35);
        }
        #endif`)
      .replace('#include <map_fragment>', `
        vec3 stoneN = normalize(vStoneWorldNormal);
        vec3 stoneSigns = step(vec3(0.0), stoneN) * 2.0 - 1.0;
        vec3 stoneWeights = pow(abs(stoneN), vec3(4.0));
        stoneWeights /= max(dot(stoneWeights, vec3(1.0)), 0.0001);
        vec3 stoneP = vStoneWorldPosition * uStoneTextureScale;
        vec2 stoneUvX = vec2(-stoneP.z * stoneSigns.x, stoneP.y);
        vec2 stoneUvY = vec2(stoneP.x, -stoneP.z * stoneSigns.y);
        vec2 stoneUvZ = vec2(stoneP.x * stoneSigns.z, stoneP.y);
        #ifdef USE_MAP
          vec4 stoneColor = stoneRead(map, stoneUvX, stoneUvY, stoneUvZ, stoneWeights);
          diffuseColor *= stoneColor;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vec4 stoneSurface = stoneRead(roughnessMap, stoneUvX, stoneUvY, stoneUvZ, stoneWeights);
        #elif defined( USE_AOMAP )
          vec4 stoneSurface = stoneRead(aoMap, stoneUvX, stoneUvY, stoneUvZ, stoneWeights);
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
          vec2 stoneDx = stoneSlope(normalMap, normalScale, stoneUvX);
          vec2 stoneDy = stoneSlope(normalMap, normalScale, stoneUvY);
          vec2 stoneDz = stoneSlope(normalMap, normalScale, stoneUvZ);
          // Blend surface gradients instead of flattening the geometric normal.
          vec3 stoneGradient = vec3(0.0, stoneDx.y, -stoneDx.x * stoneSigns.x) * stoneWeights.x
            + vec3(stoneDy.x, 0.0, -stoneDy.y * stoneSigns.y) * stoneWeights.y
            + vec3(stoneDz.x * stoneSigns.z, stoneDz.y, 0.0) * stoneWeights.z;
          vec3 stoneBase = inverseTransformDirection(normal, viewMatrix);
          stoneGradient -= stoneBase * dot(stoneGradient, stoneBase);
          normal = normalize(mat3(viewMatrix) * (stoneBase + stoneGradient * faceDirection));
        #endif`)
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment
        .replace('texture2D( aoMap, vAoMapUv ).r', 'stoneSurface.r'));
  };
  material.customProgramCacheKey = () => 'cc0-rock-world-surface-v1';
  return material;
}
