import {partyFlagCanvas} from './city_party_flags.js';
import {addCottonWeave,cc0PropMaterial} from './cc0_surface_textures.js';
import {createOutdoorPropPainter} from './outdoor_prop_materials.js';
import {mobilityModelGeometry} from './city_mobility_models.js?v=cargo-crate-obj-1';
import {WHEELBARROW_BEHIND,WHEELBARROW_CONTACT,wheelbarrowPose,wheelbarrowStyle} from './city_wheelbarrow.js';
import {handlebarBags,shoppingBagGeometry,shoppingBagMaterial,addHandlebarBags} from './city_shopping_bags.js';
import {cargoCrateMaterial,cargoCrateColor} from './city_cargo_crate.js';
import {clothFlagGeometry,animateClothFlag,flagWindTime} from './city_flag_animation.js?v=flag-wind-tick-13';
import {surfaceElevation,flagNightFactor} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {enableInstancedDirt,instancedDirtGeometry,setInstanceDirt,flushInstanceDirt} from './entity_dirt_renderer.js';
const colors={bicicleta:0x386b78,bicicleta_carga:0x9b603f,carrinho:0x52645b,patinete:0x648d82,skate:0x414943};
const inView=(r,x,y,margin=4)=>!Number.isFinite(r.renderedMinTx)||x-margin>=r.renderedMinTx&&x+margin<=r.renderedMaxTx+1&&y-margin>=r.renderedMinTy&&y+margin<=r.renderedMaxTy+1;
const displayHeight=(e,world)=>Number.isInteger(e.properties.cityVehicle.displayFloor)?e.altitude??e.properties.cityVehicle.altitude??surfaceElevation(world,e.x,e.y):surfaceElevation(world,e.x,e.y);
function displayFloorVisible(renderer,v){
  if(!Number.isInteger(v.displayFloor))return true;
  const building=renderer.cityDevelopment?.city?.building(v.displayBuildingId);
  if(building?.entity.destroyed)return false;
  const facade=renderer.cityMeshes?.get(building?.officeTenantOf||building?.id),floors=facade?.userData.floorGroups;
  return facade?.visible!==false&&(!floors||floors[v.displayFloor]?.visible===true);
}
function fixedMaterial(THREE){
  if(!THREE.TextureLoader||!THREE.MeshStandardMaterial)return new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide});
  const material=createOutdoorPropPainter(THREE).material();
  material.vertexColors=true;material.side=THREE.DoubleSide;
  material.normalScale.setScalar(.25);
  return material;
}
function paintedMaterial(THREE,kind){
  const finish=kind==='skate'?'wood':'metal';
  const material=cc0PropMaterial(THREE,finish,0xffffff,{side:THREE.DoubleSide,normalStrength:.32});
  material.vertexColors=true;
  // The tray uses a bright patch of the scan and needs no midtone boost.
  if(material.map){
    material.color.setScalar(kind==='carrinho'?1:1.39);
    material.roughness=finish==='metal'?.52:.76;
  }
  return material;
}
function vehicleTint(v){
  return typeof v.color==='number'?v.color:typeof v.color==='string'&&/^#[0-9a-f]{6}$/i.test(v.color)?parseInt(v.color.slice(1),16):colors[v.good]||0x52879a;
}
// A vehicle aboard a boat uses the same UVs, atlas and paint as on land.
export function carriedVehicleModel(THREE,vehicle){
  const group=new THREE.Group(),model=mobilityModelGeometry(THREE,vehicle.good,wheelbarrowStyle(vehicle));
  const paint=paintedMaterial(THREE,vehicle.good);
  paint.color.multiply(new THREE.Color(vehicleTint(vehicle)));
  group.add(new THREE.Mesh(model.fixed,fixedMaterial(THREE)),new THREE.Mesh(model.paint,paint));
  addHandlebarBags(THREE,group,vehicle);
  if(model.cargo){
    const cargo=cargoCrateMaterial(THREE);
    cargo.color.setHex(cargoCrateColor(vehicle.id));
    group.add(new THREE.Mesh(model.cargo,cargo));
  }
  return group;
}
function removeCycleFlag(renderer,id,group){
  renderer.scene.remove(group);
  // Cloth belongs to the shared flag cache. Each pole owns its material.
  group.traverse(o=>{o.geometry?.dispose();if(o!==group.userData.cloth)o.material?.dispose();});
  renderer.cycleFlags.delete(id);
}
function batch(renderer,THREE,key,makeGeometry,makeMaterial,capacity){
  renderer.mobilityBatches??=new Map();let b=renderer.mobilityBatches.get(key);
  if(!b||b.capacity<capacity){const source=b?.source||makeGeometry(),material=b?.material||enableInstancedDirt(THREE,makeMaterial()),count=Math.max(32,2**Math.ceil(Math.log2(Math.max(1,capacity)))),geometry=instancedDirtGeometry(THREE,source,count);if(b){renderer.scene.remove(b.mesh);if(b.geometry!==source)b.geometry.dispose();b.mesh.dispose();}
    const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;renderer.scene.add(mesh);b={mesh,geometry,source,material,capacity:count};renderer.mobilityBatches.set(key,b);
    renderer.normalMapControl?.register(material);
  }return b;
}
function placeWheelbarrow(renderer,world,e,rider,position,sin,cos){
  const front=WHEELBARROW_CONTACT[1],wheelH=surfaceElevation(world,e.x+sin*front,e.y+cos*front);
  if(rider&&rider.ridingVehicleId===e.properties.cityVehicle.id){
    const size=(rider.entity?.properties?.render?.size||1)*(renderer.isPerspectiveActive?.()?1.05:1);
    const heightScale=(rider.bodyHeightCm||170)/170;
    let feetH=surfaceElevation(world,e.x-sin*WHEELBARROW_BEHIND,e.y-cos*WHEELBARROW_BEHIND);
    const pose=wheelbarrowPose(heightScale,wheelH-feetH,size,renderer._barrowPose??={});
    // On slopes, moving the person to the grips changes their foot height.
    for(let i=0;i<3&&feetH!==wheelH;i++){
      const adjustedH=surfaceElevation(world,e.x-sin*pose.behind,e.y-cos*pose.behind);
      if(Math.abs(adjustedH-feetH)<.005)break;
      feetH=adjustedH;
      wheelbarrowPose(heightScale,wheelH-feetH,size,pose);
    }
    (renderer._wheelbarrowBehind??=new Map()).set(rider.id,pose.behind);
    position.set(e.x+sin*pose.forward,wheelH+pose.lift,e.y+cos*pose.forward);
    return pose.tilt;
  }
  const rear=.13,feetH=surfaceElevation(world,e.x-sin*rear,e.y-cos*rear);
  const tilt=Math.atan2(feetH-wheelH,front+rear);
  position.set(e.x,wheelH+Math.sin(tilt)*front,e.y);
  return tilt;
}
export function syncCityMobility(renderer,THREE,entities,world){
  renderer.mobilityBatches??=new Map();
  renderer._wheelbarrowBehind?.clear();
  const vehicles=renderer._visibleMobilityVehicles??=[];
  vehicles.length=0;
  for(let i=0;i<entities.length;i++){
    const e=entities[i],v=e?.properties?.cityVehicle;
    if(!e.destroyed&&v&&!v.boatClass&&!v.ferrying&&displayFloorVisible(renderer,v)&&inView(renderer,e.x,e.y,1))vehicles.push(e);
  }
  if(!vehicles.length){
    for(const b of renderer.mobilityBatches?.values()||[])b.mesh.count=0;
    for(const [id,g] of renderer.cycleFlags||[])removeCycleFlag(renderer,id,g);
    return;
  }
  const matrix=renderer._mobilityMatrix??=new THREE.Matrix4(),position=renderer._mobilityPosition??=new THREE.Vector3(),quaternion=renderer._mobilityQuaternion??=new THREE.Quaternion(),scale=renderer._mobilityScale??=new THREE.Vector3(),color=renderer._mobilityColor??=new THREE.Color(),axis=renderer._mobilityAxis??=new THREE.Vector3(0,1,0);
  const pitchAxis=renderer._mobilityPitchAxis??=new THREE.Vector3(1,0,0),pitchRotation=renderer._mobilityPitch??=new THREE.Quaternion();
  renderer.mobilityTemplates??=new Map();
  for(const b of renderer.mobilityBatches.values())b.mesh.count=0;
  let hasDrivenVehicle=false;
  for(let i=0;i<vehicles.length;i++)if(vehicles[i].properties.cityVehicle.driverId){hasDrivenVehicle=true;break;}
  const riders=renderer._mobilityRiders??=new Map();riders.clear();
  if(hasDrivenVehicle){
    for(let i=0;i<entities.length;i++){const c=entities[i]?.properties?.citizen;if(c?.ridingVehicleId)riders.set(c.id,c);}
  }
  const groups=renderer._mobilityGroups??=new Map();
  for(const list of groups.values())list.length=0;
  for(const e of vehicles){
    const v=e.properties.cityVehicle,style=wheelbarrowStyle(v);
    const key=style?v.good+'-'+style:v.good;
    let list=groups.get(key);if(!list){list=[];groups.set(key,list);}list.push(e);
  }
  // Each style occurs at most once per vehicle. Bikes and scooters share the batches.
  const bagCapacity=(groups.get('bicicleta')?.length||0)+(groups.get('patinete')?.length||0);
  const bags=[],bagMatrix=renderer._bagMatrix??=new THREE.Matrix4();
  for(const [key,list]of groups){
    if(!list.length)continue;
    const first=list[0].properties.cityVehicle,kind=first.good;
    let model=renderer.mobilityTemplates.get(key);
    if(!model){
      model=mobilityModelGeometry(THREE,kind,wheelbarrowStyle(first));
      renderer.mobilityTemplates.set(key,model);
    }
    const fixed=batch(renderer,THREE,`cycle-detail-${key}`,()=>model.fixed,()=>fixedMaterial(THREE),list.length);
    const painted=batch(renderer,THREE,`cycle-paint-${key}`,()=>model.paint,()=>paintedMaterial(THREE,kind),list.length);
    const cargo=model.cargo?batch(renderer,THREE,`cycle-cargo-${kind}`,()=>model.cargo,()=>cargoCrateMaterial(THREE),list.length):null;
    for(let i=0;i<list.length;i++){
      const e=list[i],v=e.properties.cityVehicle,angle=v.angle||0;
      const sin=Math.sin(angle),cos=Math.cos(angle);
      let tilt=0;
      if(kind==='carrinho'&&!Number.isInteger(v.displayFloor)){
        const rider=v.driverId&&riders.get(v.driverId);
        tilt=placeWheelbarrow(renderer,world,e,rider,position,sin,cos);
      }else{
        position.set(e.x,displayHeight(e,world),e.y);
        if(!Number.isInteger(v.displayFloor)){
          const dx=sin*.42,dz=cos*.42;
          tilt=Math.atan2(surfaceElevation(world,e.x-dx,e.y-dz)-surfaceElevation(world,e.x+dx,e.y+dz),.84);
        }
      }
      scale.set(1,1,1);quaternion.setFromAxisAngle(axis,angle);pitchRotation.setFromAxisAngle(pitchAxis,tilt);quaternion.multiply(pitchRotation);matrix.compose(position,quaternion,scale);
      fixed.mesh.setMatrixAt(i,matrix);painted.mesh.setMatrixAt(i,matrix);
      if(cargo)cargo.mesh.setMatrixAt(i,matrix);
      const tint=vehicleTint(v);
      painted.mesh.setColorAt(i,color.setHex(tint));
      setInstanceDirt(fixed.mesh,i,v);setInstanceDirt(painted.mesh,i,v);
      if(cargo){cargo.mesh.setColorAt(i,color.setHex(cargoCrateColor(v.id??e.id)));setInstanceDirt(cargo.mesh,i,v);}
      for(const bag of handlebarBags(v,v.id??e.id)){
        const {style,x,y,z}=bag;
        if(!bags[style]){
          bags[style]=batch(renderer,THREE,`cycle-bag-${style}`,()=>shoppingBagGeometry(THREE,style),()=>shoppingBagMaterial(THREE),bagCapacity).mesh;
          bags[style].count=0;
        }
        const mesh=bags[style],at=mesh.count++;
        mesh.setMatrixAt(at,bagMatrix.makeTranslation(x,y,z).premultiply(matrix));
        mesh.setColorAt(at,color.setHex(bag.color));
        setInstanceDirt(mesh,at,v);
      }
    }
    for(const b of cargo?[fixed,painted,cargo]:[fixed,painted]){b.mesh.count=list.length;b.mesh.instanceMatrix.needsUpdate=true;if(b.mesh.instanceColor)b.mesh.instanceColor.needsUpdate=true;flushInstanceDirt(b.mesh);}
  }
  for(const mesh of bags)if(mesh){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;flushInstanceDirt(mesh);}
  syncCycleFlags(renderer,THREE,vehicles,world,riders);
}

function syncCycleFlags(renderer,THREE,vehicles,world,riders){
 renderer.cycleFlags??=new Map();renderer.cycleFlagMaterials??=new Map();
 const live=renderer._cycleFlagLive??=new Set();live.clear();
 const flagKeys=renderer._cycleFlagKeyCache??=new WeakMap();
 for(const e of vehicles){const v=e.properties.cityVehicle,rider=v.driverId&&riders.get(v.driverId);const campaign=rider?.task==='campaign'&&rider.campaignInventory?.bandeiras>0?rider.campaign:null;
  const flag=v.mountedFlag?.flag||campaign?.flag;if(!flag)continue;live.add(v.id);let key=flagKeys.get(flag);if(key===undefined){key=JSON.stringify(flag);flagKeys.set(flag,key);}let material=renderer.cycleFlagMaterials.get(key);
   if(!material){let texture;const canvas=partyFlagCanvas(flag,()=>{if(texture)texture.needsUpdate=true;});texture=new THREE.CanvasTexture(canvas);texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;material=new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide,emissive:0x000000});renderer.cycleFlagMaterials.set(key,material);}material.color.setScalar(flagNightFactor(world));
  addCottonWeave(THREE,material);
  let g=renderer.cycleFlags.get(v.id);if(!g){g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.015,.02,1.25,4),cc0PropMaterial(THREE,'metal',0xa5a59a,{normalStrength:0}));pole.position.y=.625;g.add(pole);const cloth=new THREE.Mesh(clothFlagGeometry(THREE,.7,.44),material);cloth.position.set(.35,1.05,0);g.add(cloth);g.userData.cloth=cloth;renderer.scene.add(g);renderer.cycleFlags.set(v.id,g);}
   g.userData.cloth.material=material;animateClothFlag(g.userData.cloth,flagWindTime(renderer),0);g.position.set(e.x,displayHeight(e,world)+.25,e.y);g.rotation.y=0;
 }
 for(const [id,g]of renderer.cycleFlags)if(!live.has(id))removeCycleFlag(renderer,id,g);
}
