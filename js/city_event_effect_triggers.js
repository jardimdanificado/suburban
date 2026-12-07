// Local visual observations only: never consume goods, change tasks, or create incidents.
// The city currently has no burst-pipe, electrical-grid, machine-jam, burnt-food,
// sneeze, or scored-goal simulation. Their explicit event contracts are supported
// for real future producers and the preview; unrelated activity must not fake them.
import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';
import {roomFurniture} from './city_furniture_catalog.js';
import {ROAD_TILES,canStep,terrainWalkable} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';

const finitePoint=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.y);
const alive=person=>person&&!person.dead&&!person.entity?.destroyed&&(person.needs?.health??100)>0;
const positive=value=>Number.isFinite(value)&&value>0;
const ACTIONS=Object.freeze({
  breakdown:'breakdown','vehicle-breakdown':'breakdown',
  braking:'braking','hard-braking':'braking',
  pothole:'pothole','pothole-hit':'pothole',
  'pipe-burst':'pipe-burst','electrical-fault':'electrical-fault',
  construction:'construction','construction-completed':'construction',
  demolition:'demolition','demolition-completed':'demolition',
  'machine-jam':'machine-jam','machine-jammed':'machine-jam',
  'burnt-food':'burnt-food','food-burnt':'burnt-food',
  'pressure-cooker':'pressure-cooker','pressure-cooker-release':'pressure-cooker',
  sneeze:'sneeze','citizen-sneezed':'sneeze',
  fright:'fright','citizen-frightened':'fright',
  slip:'slip','citizen-slipped':'slip',dizzy:'dizzy','citizen-dizzy':'dizzy',
  'water-exit':'water-exit','water-exited':'water-exit',
  breakage:'breakage','object-broken':'breakage',
  argument:'argument','heated-argument':'argument',goal:'goal','sports-goal':'goal',
});

function personFor(city,id){
  if(id==null)return null;
  const indexed=city.society?.citizensById?.get?.(id)??city.accounts?.get?.(`citizen:${id}`);
  return indexed?.entity?indexed:city.citizens?.find(person=>person.id===id)??null;
}
function buildingFor(city,id){return id==null?null:city.building?.(id)??city.buildings?.find(building=>building.id===id)??null;}
function scenePosition(city,scene,point,scenePoint){
  if(!finitePoint(point))return null;
  if(scene?.buildingId!=null){
    const building=buildingFor(city,scene.buildingId);
    if(!building||building.entity?.destroyed)return null;
    const resolved=scenePoint?.(scene,point);
    return finitePoint(resolved)?resolved:null;
  }
  return {x:point.x,y:point.y,height:Number.isFinite(point.height)?point.height:Number.isFinite(point.z)?point.z:Number.isFinite(scene?.height)?scene.height:0};
}
function personPosition(city,person,scenePoint){
  if(!alive(person))return null;
  if(person.indoorLocation)return scenePosition(city,person.indoorLocation,person.indoorLocation.position,scenePoint);
  return finitePoint(person.entity)?{x:person.entity.x,y:person.entity.y,height:Number.isFinite(person.skybridgeZ)?person.skybridgeZ:0}:null;
}
function directionFor(value){
  if(!finitePoint(value))return undefined;
  const length=Math.hypot(value.x,value.y);
  return length>1e-6?{x:value.x/length,y:value.y/length}:undefined;
}
function cue(kind,point,key,event,options={}){
  if(!finitePoint(point))return null;
  const result={kind,x:point.x,y:point.y,height:Number.isFinite(point.height)?point.height:0,key:`${kind}:${key}`,seed:event.id,...options};
  if(!result.direction)delete result.direction;
  return result;
}
function buildingDimensions(building){
  return {width:positive(building?.width)?building.width:1,depth:positive(building?.depth)?building.depth:1,
    roofHeight:Math.max(1,building?.floors||1)*CITY_FLOOR_HEIGHT};
}
function buildingCenter(building){
  return finitePoint(building?.entity)?{x:building.entity.x+(building.width||1)/2,y:building.entity.y+(building.depth||1)/2}:null;
}
function pairPosition(city,event,data,scenePoint){
  const a=personFor(city,data.actorId??event.citizenIds?.[0]),b=personFor(city,data.targetId??event.citizenIds?.[1]);
  const ap=personPosition(city,a,scenePoint),bp=personPosition(city,b,scenePoint);
  if(!ap||!bp||a.id===b.id||(a.indoorLocation?.buildingId??null)!==(b.indoorLocation?.buildingId??null)||
    Math.abs((ap.height||0)-(bp.height||0))>.3||Math.hypot(ap.x-bp.x,ap.y-bp.y)>4)return null;
  return {point:{x:(ap.x+bp.x)/2,y:(ap.y+bp.y)/2,height:((ap.height||0)+(bp.height||0))/2},
    key:[a.id,b.id].sort((x,y)=>x-y).join(':'),direction:directionFor({x:bp.x-ap.x,y:bp.y-ap.y})};
}
function explicitCue(city,event,data,kind,scenePoint){
  const id=data.citizenId??data.actorId??event.citizenIds?.[0],person=personFor(city,id);
  if(id!=null&&!alive(person))return null;
  const buildingId=data.scene?.buildingId??data.buildingId,building=buildingFor(city,buildingId);
  if(buildingId!=null&&(!building||building.entity?.destroyed)&&kind!=='demolition')return null;
  const vehicle=data.vehicleId==null?null:city.vehicles?.units?.get?.(data.vehicleId);
  if(data.vehicleId!=null&&(!vehicle||vehicle.scrapped||vehicle.entity?.destroyed))return null;
  const explicit=data.position??data.scene?.position??(finitePoint(data)?data:null),scene=data.scene??person?.indoorLocation;
  if(data.position!=null&&!finitePoint(data.position))return null;
  if(data.scene?.buildingId!=null&&!explicit&&person?.indoorLocation?.buildingId!==data.scene.buildingId)return null;
  let point=scenePosition(city,scene,explicit,scenePoint);
  if(explicit&&scene?.buildingId!=null&&!point)return null;
  if(!point&&person)point=personPosition(city,person,scenePoint);
  if(!point&&vehicle)point=scenePosition(city,null,vehicle,scenePoint);
  if(!point&&['construction','demolition'].includes(kind))point=scenePosition(city,null,buildingCenter(building)??building?.door,scenePoint);
  if(!point)return null;
  const options=building&&['construction','demolition'].includes(kind)?buildingDimensions(building):{};
  const direction=directionFor(data.direction)??(vehicle&&Number.isFinite(vehicle.angle)?{x:Math.sin(vehicle.angle),y:Math.cos(vehicle.angle)}:undefined);
  if(direction)options.direction=direction;
  if(Number.isFinite(data.intensity))options.intensity=Math.max(.2,Math.min(2,data.intensity));
  if(typeof data.motorized==='boolean')options.motorized=data.motorized;
  if(typeof data.showProp==='boolean')options.showProp=data.showProp;
  if(Number.isFinite(data.sourceHeight))options.sourceHeight=Math.max(0,Math.min(8,data.sourceHeight));
  if(Number.isFinite(data.footprint))options.footprint=Math.max(.4,Math.min(3,data.footprint));
  if(data.wet===true)options.wet=true;
  for(const property of ['width','depth','roofHeight'])if(positive(data[property]))options[property]=Math.min(100,data[property]);
  return cue(kind,point,data.vehicleId!=null?`vehicle:${data.vehicleId}`:id!=null?`person:${id}`:buildingId!=null?`building:${buildingId}`:`point:${point.x}:${point.y}`,event,options);
}

/** null means unrelated; [] means recognized but without a safe visible source. */
export function dynamicEventCues(city,event,scenePoint){
  const data=event.data||event,action=data.action||data.kind||event.kind;
  if(action==='project-completed'){
    const building=buildingFor(city,data.buildingId??event.buildingIds?.[0]);
    if(!building||building.entity?.destroyed)return [];
    const point=buildingCenter(building);
    return [cue('construction',point,`building:${building.id}`,event,buildingDimensions(building))].filter(Boolean);
  }
  if(action==='service-completed'&&data.service==='demolition'){
    const project=city.development?.projects?.find(project=>project.id===data.projectId&&project.service==='demolition'&&project.status==='completed');
    if(!project)return [];
    const building=buildingFor(city,project.buildingId);
    return [cue('demolition',buildingCenter(building)??project.door,`building:${project.buildingId}`,event,buildingDimensions(building))].filter(Boolean);
  }
  if(action==='graffiti-fall'){
    const person=personFor(city,data.citizenId??event.citizenIds?.[0]);
    if(!person||person.entity?.destroyed||!positive(data.damage))return [];
    // The recorded height is the fall's origin, not the landing height.
    const point=person.indoorLocation?scenePosition(city,person.indoorLocation,person.indoorLocation.position,scenePoint):
      finitePoint(person.entity)?{x:person.entity.x,y:person.entity.y,height:0}:null;
    const cues=[cue('slip',point,`fall:${event.id}`,event)];
    if(alive(person))cues.push(cue('dizzy',point,`person:${person.id}`,event));
    return cues.filter(Boolean);
  }
  if(action==='combat-flee-started'||action==='combat-surrender'){
    const record=city.justice?.cases?.find(record=>record.id===data.caseId),person=personFor(city,data.targetId??record?.victimId??event.citizenIds?.[1]);
    return [cue('fright',personPosition(city,person,scenePoint),`person:${person?.id}`,event)].filter(Boolean);
  }
  if(action==='insult'||action==='humiliation'){
    const pair=pairPosition(city,event,data,scenePoint);
    return pair?[cue('argument',pair.point,pair.key,event,{direction:pair.direction})]:[];
  }
  if(['art-damaged','art-destroyed','art-destroyed-with-support'].includes(action)){
    if(action!=='art-destroyed-with-support'&&!positive(data.damage))return [];
    const piece=city.justice?.art?.find(piece=>piece.id===data.artId);
    if(!piece)return [];
    const at=finitePoint(piece.support?.position)?piece.support.position:piece.entity??piece;
    const scene=piece.support?.kind==='roof-terrace'?{...piece.scene,roomType:'roof_terrace'}:piece.scene;
    const point=scenePosition(city,scene,at,scenePoint);
    return [cue('breakage',point,`art:${piece.id}`,event)].filter(Boolean);
  }
  if(action==='production'&&event.kind==='production'&&data.good==='marmita'){
    if(!positive(data.quantity))return [];
    const building=buildingFor(city,data.toBuildingId??data.buildingId);
    if(!building||building.entity?.destroyed||building.type!=='kitchen')return [];
    // Anchor the brief cooker representation to an existing, exposed stove.
    for(const unit of building.units||[]){
      if(!['workspace','dining'].includes(unit.roomType))continue;
      const stove=roomFurniture(building,unit).find(item=>item.type==='stove');
      if(!stove)continue;
      const point=scenePosition(city,{buildingId:building.id,unitId:unit.id,floor:unit.z,roomType:unit.roomType},
        {x:building.entity.x+stove.x,y:building.entity.y+stove.y,z:unit.z*CITY_FLOOR_HEIGHT+.55},scenePoint);
      if(point)return [cue('pressure-cooker',point,`stove:${stove.id}`,event)];
    }
    return [];
  }
  const kind=Object.hasOwn(ACTIONS,action)?ACTIONS[action]:null;
  return kind?[explicitCue(city,event,data,kind,scenePoint)].filter(Boolean):null;
}

const MAX_SCAN=128,MAX_PEOPLE=4096,MAX_VEHICLES=2048;
/** Bounded renderer-side transition sampling; observation never writes into citizens. */
export class CityEventDynamicObserver {
  constructor(){this.reset();}
  reset(){this.city=null;this.world=null;this.minute=null;this.time=0;this.sequence=0;this.people=new Map();this.vehicles=new Map();this.personCursor=0;this.vehicleMap=null;this.vehicleIterator=null;}
  collect(city,dt=0,inView=()=>true,scenePoint,budget=2){
    if(!city)return [];
    if(this.city!==city||this.world!==city.world||Number.isFinite(this.minute)&&city.minute<this.minute){
      this.reset();this.city=city;this.world=city.world;
    }
    this.minute=city.minute;
    const running=Number.isFinite(dt)&&dt>0;
    if(running)this.time+=Math.min(.1,dt);
    const cues=[],limit=Math.max(0,Math.min(8,Math.floor(Number.isFinite(budget)?budget:0))),world=city.world;
    const add=(kind,point,key,previous,options,cooldown)=>{
      const nextAt=previous?.nextAt||{};
      if(!running||(nextAt[kind]||0)>this.time)return nextAt;
      const updated={...nextAt,[kind]:this.time+cooldown};
      const effect=cue(kind,point,key,{id:`dynamic:${this.sequence++}:${city.minute}`},options);
      // Consume offscreen and over-budget transitions; never queue a later replay.
      if(effect&&cues.length<limit&&inView(effect.x,effect.y))cues.push(effect);
      return updated;
    };
    const remember=(map,id,state,capacity)=>{map.delete(id);map.set(id,state);if(map.size>capacity)map.delete(map.keys().next().value);};
    const units=city.vehicles?.units,vehicleCount=units?.size?Math.min(64,units.size):0;
    if(units!==this.vehicleMap){this.vehicleMap=units;this.vehicleIterator=units?.values?.()??null;}
    for(let n=0;n<vehicleCount;n++){
      let item=this.vehicleIterator.next();
      if(item.done){this.vehicleIterator=units.values();item=this.vehicleIterator.next();}
      const vehicle=item.value;if(!vehicle)break;
      const old=this.vehicles.get(vehicle.id),person=personFor(city,vehicle.driverId),next=person?.path?.[0];
      const valid=vehicle.active&&!vehicle.scrapped&&!vehicle.entity?.destroyed&&!vehicle.boatClass&&finitePoint(vehicle);
      const point=valid?{x:vehicle.x,y:vehicle.y,height:0}:null;
      let nextAt=old?.nextAt||{};
      if(valid&&old?.valid){
        const dx=vehicle.x-old.x,dy=vehicle.y-old.y,moved=Math.hypot(dx,dy),direction=directionFor({x:dx,y:dy})??(Number.isFinite(vehicle.angle)?{x:Math.sin(vehicle.angle),y:Math.cos(vehicle.angle)}:undefined);
        if(old.condition>15&&Number.isFinite(vehicle.condition)&&vehicle.condition<=15)nextAt=add('breakdown',point,`vehicle:${vehicle.id}`,{nextAt},{motorized:false,direction},6);
        const tx=Math.floor(vehicle.x),ty=Math.floor(vehicle.y),tile=world?.getTile?.(tx,ty),condition=world?.roadCondition?.get?.(`${tx},${ty}`);
        if(moved>.05&&moved<=4&&`${tx},${ty}`!==old.cell&&ROAD_TILES.has(tile)&&Number.isFinite(condition)&&condition<=20)
          nextAt=add('pothole',point,`vehicle:${vehicle.id}`,{nextAt},{direction},1.4);
        // A stopped trip alone is ambiguous. Only a demonstrably invalid next
        // route cell proves a blocked stop; ordinary arrival produces no skid.
        if(old.driverId!=null&&vehicle.driverId==null&&vehicle.condition>15&&old.next&&world?.getTile&&city.walkable&&moved<=2){
          const driver=personFor(city,old.driverId),nx=Math.floor(old.next.x),ny=Math.floor(old.next.y);
          const blocked=!city.walkable(nx,ny)||!canStep(world,Math.floor(old.x),Math.floor(old.y),nx,ny);
          if(alive(driver)&&!driver.ridingVehicleId&&!driver.path?.length&&blocked)
            nextAt=add('braking',point,`vehicle:${vehicle.id}`,{nextAt},{direction},2);
        }
      }
      remember(this.vehicles,vehicle.id,{valid,x:vehicle.x,y:vehicle.y,cell:`${Math.floor(vehicle.x)},${Math.floor(vehicle.y)}`,condition:vehicle.condition,
        driverId:vehicle.driverId,next:finitePoint(next)?{x:next.x,y:next.y}:null,nextAt},MAX_VEHICLES);
    }
    const people=city.citizens||[],count=Math.min(MAX_SCAN-vehicleCount,people.length);
    for(let n=0;n<count;n++){
      const person=people[this.personCursor++%people.length];if(!person)continue;
      const old=this.people.get(person.id),outdoor=alive(person)&&!person.indoorLocation&&!person.skybridgeTransit&&!(person.skybridgeZ>0)&&!person.boatClass&&!person.ridingVehicleId&&finitePoint(person.entity);
      const point=outdoor?{x:person.entity.x,y:person.entity.y,height:0}:null;
      let nextAt=old?.nextAt||{};
      if(outdoor&&old?.outdoor&&old.swimming&&!person.swimming&&world?.getTile){
        const dx=point.x-old.x,dy=point.y-old.y,moved=Math.hypot(dx,dy),tx=Math.floor(point.x),ty=Math.floor(point.y);
        if(moved>.02&&moved<=3&&old.tile===TILE_WATER&&world.getTile(tx,ty)!==TILE_WATER&&terrainWalkable(world,tx,ty))
          nextAt=add('water-exit',point,`person:${person.id}`,{nextAt},{direction:directionFor({x:dx,y:dy})},4);
      }
      remember(this.people,person.id,{outdoor,x:person.entity?.x,y:person.entity?.y,swimming:!!person.swimming,
        tile:outdoor?world?.getTile?.(Math.floor(point.x),Math.floor(point.y)):null,nextAt},MAX_PEOPLE);
    }
    return cues;
  }
}
