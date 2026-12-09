// Distance-spaced wheel dust, following the rendered path of land vehicles.
import {VehicleDustField,renderVehicleDust} from './vehicle_dust_field.js?v=ground-dust-5';
import {MOBILITY_GROUND_CONTACTS} from './city_mobility_models.js?v=ground-contacts-1';
import {groundDirtAt} from './city_environment_dirt.js';
import {rgb} from './dust_field.js';
import {tileAt} from './city_terrain.js';
import {TILE_WATER,TILE_VOID} from './world_gen.js';
const local=new WeakMap();
const SAMPLE_DISTANCE=.08;
const CAPACITY=3072;
function movingVehicle(entity){
  const vehicle=entity.properties?.cityVehicle;
  if(entity.destroyed||!vehicle||vehicle.boatClass||vehicle.ferrying||vehicle.scrapped||!vehicle.driverId)return null;
  return vehicle;
}
function emit(state,history,vehicle,city,x,z,base,speed,dx,dz){
  const boost=Math.min(1,speed/4);
  const contacts=MOBILITY_GROUND_CONTACTS[vehicle.good]||[[0,-.3,.04]];
  for(let wheel=0;wheel<contacts.length;wheel++){
    const [lateral,longitudinal]=contacts[wheel];
    const wx=x+dx*longitudinal+dz*lateral,wz=z+dz*longitudinal-dx*lateral;
    const tile=tileAt(city.world,Math.floor(wx),Math.floor(wz));
    if(tile===TILE_WATER||tile===TILE_VOID){history.loads[wheel]=null;continue;}
    const source=groundDirtAt(city,wx,wz);
    let load=history.loads[wheel];
    if(source&&(!load||load.remaining<=0||source.amount>=load.amount*.75||source.kind===load.kind)){
      load={...source,remaining:.75};history.loads[wheel]=load;
    }else if(load){load.remaining=Math.max(0,load.remaining-SAMPLE_DISTANCE);}
    if(!load||load.remaining<=0)continue;
    const strength=load.amount*load.remaining/.75;
    const wet=['barro','tinta','sangue','bosta'].includes(load.kind),palette=rgb(load.color);
    // Four directions around every contact, with a rotating phase instead of
    // a rear-only trail. The simulation owns dirt transfer; these grains are visual.
    const phase=(history.sequence++*2.3999632297)%(Math.PI*2);
    for(let side=0;side<4;side++){
      if(state.grains.length>=CAPACITY)break;
      const a=phase+side*Math.PI*.5,velocity=(.9+boost*1.3)*(wet?1.05:.8);
      state.grains.push({
        x:wx,z:wz,h:base+.06+Math.random()*.03,
        vx:Math.cos(a)*velocity+dx*speed*.08,
        vz:Math.sin(a)*velocity+dz*speed*.08,
        vh:(wet?1.2:.65)+boost*.55,gravity:wet?4.2:1.8,floor:base,
        age:0,life:wet?.8:1.0,size:wet?.045+Math.random()*.035:.10+Math.random()*.05,
        opacity:Math.min(.95,(wet?.9:.65)*Math.max(.2,strength)),
        color:palette,seed:Math.random(),
      });
    }
  }
}

export function syncMovementDust(THREE,renderer,world,entities,offsets,dt,enabled=true){
  let state=local.get(renderer);
  if(!enabled||!(dt>0)||!Number.isFinite(dt)||!entities?.length||!renderer?.entityGroup){
    if(state){state.group.visible=false;state.grains.length=0;state.history=new WeakMap();state.field.begin();state.field.end();}
    return;
  }
  if(!state){
    const group=new THREE.Group();group.name='movement-dust';renderer.entityGroup.add(group);
    state={group,field:new VehicleDustField(THREE,group,CAPACITY),grains:[],history:new WeakMap(),fallbackCity:{world}};local.set(renderer,state);
  }
  if(!state.group.parent)renderer.entityGroup.add(state.group);
  state.group.visible=true;
  state.field.syncLighting(renderer);
  renderVehicleDust(state.grains,Math.min(dt,.1),state.field);

  state.fallbackCity.world=world;
  const city=renderer.cityDevelopment?.city||state.fallbackCity;
  for(const entity of entities){
    const vehicle=movingVehicle(entity);if(!vehicle)continue;
    // Mobility meshes render at entity coordinates, without citizen crowd offsets.
    const x=entity.x,z=entity.y;
    if(Number.isFinite(renderer.renderedMinTx)&&(x<renderer.renderedMinTx-2||x>renderer.renderedMaxTx+2||z<renderer.renderedMinTy-2||z>renderer.renderedMaxTy+2)){state.history.delete(entity);continue;}
    const previous=state.history.get(entity);
    const history={x,z,remainder:previous?.remainder||0,loads:previous?.loads||[],sequence:previous?.sequence||0};state.history.set(entity,history);
    if(!previous||dt>.5)continue;
    const distance=Math.hypot(x-previous.x,z-previous.z);
    if(distance>3||distance<1e-4){history.remainder=0;if(distance>3)history.loads=[];continue;}
    const dx=(x-previous.x)/distance,dz=(z-previous.z)/distance;
    const speed=distance/dt;
    for(let along=SAMPLE_DISTANCE-history.remainder;along<=distance+1e-9;along+=SAMPLE_DISTANCE){
      const px=previous.x+dx*along,pz=previous.z+dz*along;
      const map=renderer.currentMap;
      emit(state,history,vehicle,city,px,pz,map?renderer.getSurfaceElevation(map,px,pz):0,speed,dx,dz);
    }
    const total=history.remainder+distance;
    history.remainder=Math.max(0,total-Math.floor((total+1e-9)/SAMPLE_DISTANCE)*SAMPLE_DISTANCE);
  }

  if(state.grains.length>CAPACITY)state.grains.splice(0,state.grains.length-CAPACITY);
  renderVehicleDust(state.grains,0,state.field);
}
