import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js?v=banner-placement-2';
import {flagNightFactor} from './city_terrain.js?v=entrance-retaining-clearance-1';

// One opaque surface mesh per building closes only its actual exterior openings.
// Coordinates match the room walls, which already include the building rotation.
export function createBuildingOpeningFaces(THREE,cellMasks){
  const positions=[],colors=[];
  const quad=(a,b,c,d,shades)=>{
    for(const index of [0,1,2,0,2,3]){
      positions.push(...[a,b,c,d][index]);
      const shade=shades[index];colors.push(shade,shade,shade);
    }
  };
  for(const {units,facadeMask,openingMask,doorMask} of cellMasks)for(const unit of units){
    for(const [bit,dx,dz] of [[1,0,-1],[2,0,1],[4,-1,0],[8,1,0]]){
      if(!(facadeMask&bit)||!((openingMask|doorMask)&bit))continue;
      const door=!!(doorMask&bit),halfWidth=door?.22:.17;
      const low=unit.z*CITY_FLOOR_HEIGHT+(door?0:.56),high=unit.z*CITY_FLOOR_HEIGHT+(door?1.45:1.36);
      // Recess the opaque back and close its edges so oblique views cannot
      // reveal the empty room behind the wall or its decorative trim.
      const point=(along,height,depth)=>[unit.x+.5+dx*(.5-depth)+(dx?0:along),height,unit.y+.5+dz*(.5-depth)+(dx?along:0)];
      const depth=door?.16:.12;
      const front=[point(-halfWidth,low,0),point(halfWidth,low,0),point(halfWidth,high,0),point(-halfWidth,high,0)];
      const back=[point(-halfWidth,low,depth),point(halfWidth,low,depth),point(halfWidth,high,depth),point(-halfWidth,high,depth)];
      quad(...back,[.35,.35,.12,.12]);
      quad(front[0],back[0],back[3],front[3],[.85,.35,.12,.65]);
      quad(back[1],front[1],front[2],back[2],[.35,.7,.5,.12]);
      quad(front[3],back[3],back[2],front[2],[.45,.12,.12,.45]);
      // Raise door thresholds slightly above the room floor to avoid z-fighting.
      const sillLow=low+(door?.002:0);
      quad(point(-halfWidth,sillLow,0),point(halfWidth,sillLow,0),point(halfWidth,sillLow,depth),point(-halfWidth,sillLow,depth),[1,1,.35,.35]);
    }
  }
  if(!positions.length)return null;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeBoundingSphere();
  const material=new THREE.MeshBasicMaterial({color:0x26323a,vertexColors:true,side:THREE.DoubleSide,transparent:false,toneMapped:false});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.userData.skipStaticMerge=true;
  mesh.userData.openingNightColor=new THREE.Color(0xffd45c);
  return mesh;
}

export function updateBuildingOpeningFaces(mesh,world){
  if(!mesh)return;
  const glow=Math.max(0,Math.min(1,(1-flagNightFactor(world))/.82));
  if(mesh.userData.openingNightGlow===glow)return;
  mesh.userData.openingNightGlow=glow;
  mesh.material.color.setHex(0x26323a).lerp(mesh.userData.openingNightColor,glow);
}
