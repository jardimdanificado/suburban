import {MEADOW_HERBS} from './botanical_meadow.js';
import {vegetationColor} from './vegetation_color.js';
import {meadowSurface} from './meadow_surface.js';

// Keep the instancing contract explicit. The instance index selects one of
// three small profiles; they share the grass field, contact and wind shader.
export const SHORT_MEADOW=['praxelis_diffusa','chamaecrista_diphylla','mimosa_pudica'];
export const TALL_MEADOW=['ageratum_conyzoides','clitoria_guianensis','crotalaria_maypurensis'];
const speciesColors=Object.fromEntries(Object.entries(MEADOW_HERBS).map(([id,s])=>[id,vegetationColor(s.flower)]));
function random(x,z,salt){const n=Math.sin(x*127.1+z*311.7+salt*74.7)*43758.5453;return n-Math.floor(n);}

// Jittered patch centres in world space. Run the neighbourhood search only
// for the small subset of existing grass roots selected below.
export function meadowSpeciesIndex(x,z,tall=false){
  const scale=tall?3.8:4.7,gx=x/scale,gz=z/scale,ix=Math.floor(gx),iz=Math.floor(gz);
  let nearest=Infinity,which=0;
  for(let j=iz-1;j<=iz+1;j++)for(let i=ix-1;i<=ix+1;i++){
    const dx=i+.14+random(i,j,35)*.72-gx,dz=j+.14+random(i,j,57)*.72-gz;
    const d=dx*dx+dz*dz;
    if(d<nearest){nearest=d;which=Math.floor(random(i,j,tall?97:67)*3);}
  }
  return which;
}
function* detailSteps(roots,shades,tall,{densityBoost=1}={}){
  const positions=[],shapes=[],colors=[],lighting=[],types=[];
  const species=tall?TALL_MEADOW:SHORT_MEADOW;
  for(let i=0;i<roots.length;i+=3){
    if(i%6144===0)yield;
    const x=roots[i],z=roots[i+2],seed=random(x,z,tall?11:1);
    if(seed>(tall?.0044:.00081)*densityBoost)continue;
    const patch=random(Math.floor(x/3),Math.floor(z/3),tall?13:8);
    const threshold=tall?.0008+patch*patch*.0036:.00011+patch*patch*.0007;
    if(seed>threshold*densityBoost)continue;
    const type=meadowSpeciesIndex(x,z,tall),color=speciesColors[species[type]];
    const shade=.84+.24*random(x,z,7),height=tall?.94+random(x,z,29)*.35:.33+random(x,z,5)*.138;
    positions.push(x,roots[i+1],z);
    shapes.push(random(x,z,4)*Math.PI*2,height,(tall?.21:.124)*(.84+random(x,z,31)*.33),random(x,z,6)*Math.PI*2);
    colors.push(color[0]*shade,color[1]*shade,color[2]*shade);
    lighting.push(shades[i/3]);types.push(type);
  }
  return {roots:new Float32Array(positions),shapes:new Float32Array(shapes),colors:new Float32Array(colors),shades:new Float32Array(lighting),types:new Uint8Array(types)};
}
function finish(steps){let step=steps.next();while(!step.done)step=steps.next();return step.value;}
export function grassDetailInstanceSteps(roots,shades,options){return detailSteps(roots,shades,false,options);}
export function grassDetailInstances(roots,shades,options){return finish(grassDetailInstanceSteps(roots,shades,options));}
export function tallMeadowDetailInstances(roots,shades,options){return finish(detailSteps(roots,shades,true,options));}
const surface=species=>meadowSurface(MEADOW_HERBS[species].habit);
export function grassDetailSurfaceData(index=0){return surface(SHORT_MEADOW[index]);}
export function grassDetailSurface(){return grassDetailSurfaceData().positions;}
export function tallMeadowDetailSurfaceData(index=0){return surface(TALL_MEADOW[index]);}
export function tallMeadowDetailSurface(){return tallMeadowDetailSurfaceData().positions;}
// One instanced draw per stratum. Each vertex stores the alternative shapes
// at the same index. Missing triangles collapse at the root, never in the sky.
const profiles=[];
function profile(tall){
  const index=+tall;
  if(profiles[index])return profiles[index];
  const surfaces=(tall?TALL_MEADOW:SHORT_MEADOW).map(surface);
  const n=Math.max(...surfaces.map(s=>s.parts.length));
  const positions=new Float32Array(n*3),normals=new Float32Array(n*3),parts=new Float32Array(n);
  const alternatives=[new Float32Array(n*4),new Float32Array(n*4)];
  positions.set(surfaces[0].positions);parts.set(surfaces[0].parts);
  for(let i=0;i<n;i++)normals[i*3+1]=1;
  for(let k=0;k<alternatives.length;k++){
    const src=surfaces[k+1],attribute=alternatives[k];
    for(let i=0;i<src.parts.length;i++){
      for(let j=0;j<3;j++)attribute[i*4+j]=src.positions[i*3+j];
      attribute[i*4+3]=src.parts[i];
    }
  }
  return profiles[index]={positions,normals,parts,alternatives};
}
function detailsMesh(THREE,grass,material,prepared,tall){
  const instances=tall?tallMeadowDetailInstances:grassDetailInstances;
  const data=prepared??instances(grass.geometry.getAttribute('grassRoot').array,grass.geometry.getAttribute('grassShade').array);
  if(!data.roots.length)return null;
  const geometry=new THREE.InstancedBufferGeometry(),{positions,normals,parts,alternatives}=profile(tall);
  for(const [name,array,size] of [['position',positions,3],['normal',normals,3],['detailPart',parts,1],['detailB',alternatives[0],4],['detailC',alternatives[1],4]]){
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(array,size));
  }
  for(const [name,array,size] of [['grassRoot',data.roots,3],['grassShape',data.shapes,4],['grassShade',data.shades,1],['detailColor',data.colors,3],['detailType',data.types,1]]){
    geometry.setAttribute(name,new THREE.InstancedBufferAttribute(array,size));
  }
  geometry.instanceCount=data.roots.length/3;
  geometry.boundingBox=grass.geometry.boundingBox.clone();
  const margin=tall?.66:.42;
  geometry.boundingBox.min.x-=margin;geometry.boundingBox.min.z-=margin;
  geometry.boundingBox.max.x+=margin;geometry.boundingBox.max.y+=tall?2.17:1.25;geometry.boundingBox.max.z+=margin;
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(geometry,material);
  mesh.receiveShadow=true;mesh.userData.terrainMaterialKey=tall?'tallGrassDetails':'grassDetails';return mesh;
}
export function createGrassDetailsMesh(THREE,grass,material,prepared=null){return detailsMesh(THREE,grass,material,prepared,false);}
export function createTallMeadowDetailsMesh(THREE,grass,material,prepared=null){return detailsMesh(THREE,grass,material,prepared,true);}
