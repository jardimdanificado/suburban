import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';
import {HOUSE_STYLES,architectureFor} from './city_culture.js?v=architecture-silhouette-1';
/** Retail/depot racks and supply crates share one instanced mesh per premises. */
export function marketFixtures(THREE,b){
  const units=b.units.filter(u=>!['bathroom','dining'].includes(u.roomType)),count=Math.min(12,units.length),parts=[];
  const style=HOUSE_STYLES[architectureFor(b.type,b.id)]||HOUSE_STYLES.modern,dutch=style.motif==='dutch_colonial',color=b.type==='greengrocer'?0x4f914b:style.accent??0xc75840,cloth=style.trim??0xf3e4bd,wood=dutch?0x654733:0x815a3d,burlap=0xb89660,variant=(Math.imul((Number(b.id)||0)+31,2654435761)>>>0)%3;
  const depot=!!b.wholesaleDepot;
  for(let i=0;i<count;i++){
    const unit=units[Math.floor(i*units.length/count)],add=(x,y,z,w,h,d,tint)=>parts.push({unit,x,y,z,w,h,d,tint});
    if(depot){
      // Heavy timber pallet + stacked depot supply crates and burlap grain sacks.
      add(0,.05,0,.84,.08,.76,wood);
      for(const x of [-.35,.35])for(const z of [-.32,.32])add(x,.65,z,.055,1.25,.055,0x495052);
      for(const y of [.42,.88,1.28])add(0,y,0,.82,.04,.74,wood);
      for(let c=0;c<2;c++){
        const x=-.20+c*.40;
        add(x,.23,-.12,.32,.26,.30,0x9b7042);
        add(x,.60,-.12,.30,.24,.28,0xa87d4b);
        add(x,.64,.18,.24,.18,.22,burlap);
        add(x,1.06,0,.28,.22,.26,[0xd85a32,0x72a43e,0xe9c45c][(c+variant)%3]);
      }
      continue;
    }
    for(let stripe=0;stripe<4;stripe++)add(-.36+stripe*.24,CITY_FLOOR_HEIGHT-.18,0,.24,.08,.90,variant===1?color:stripe%2?cloth:color);
    for(let scallop=0;scallop<6;scallop++)add(-.4+scallop*.16,CITY_FLOOR_HEIGHT-.25,.45,.16,.08,.05,variant===2?color:cloth);
    for(const x of [-.4,.4]){add(x,(CITY_FLOOR_HEIGHT-.18)/2,-.32,.05,CITY_FLOOR_HEIGHT-.18,.05,wood);add(x,.16,-.32,.085,.08,.085,style.trim);}
    add(0,.44,.16,.86,.10,.44,wood);
    add(0,.22,.16,.80,.30,.04,color);
    for(let crate=0;crate<3;crate++){const x=-.27+crate*.27;add(x,.54,.16,.23,.14,.30,0xb58a4f);add(x,.63,.16,.17,.09,.22,[0xd85a32,0x72a43e,0xe9c45c][(crate+variant)%3]);}
    add(0,1.32,-.34,.55,.18,.055,variant===1?style.wall:color);
    add(0,1.23,-.34,.43,.025,.065,style.trim);
  }
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),parts.length);
  mesh.userData.parts=parts;mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}
export function positionMarketFixtures(THREE,mesh,b,ground){
  const matrix=new THREE.Matrix4(),turn=(b.rotation||0)*Math.PI/2,cos=Math.cos(turn),sin=Math.sin(turn),color=new THREE.Color();
  mesh.userData.parts.forEach((p,i)=>{
    matrix.makeRotationY(turn);matrix.scale(new THREE.Vector3(p.w,p.h,p.d));
    matrix.setPosition(p.unit.x+.5+p.x*cos+p.z*sin,ground(p.unit)+p.y,p.unit.y+.5-p.x*sin+p.z*cos);
    mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(p.tint));
  });mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}
