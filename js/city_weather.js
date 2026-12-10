import {rainExposed,rainSurfaceHeight} from './city_weather_exposure.js';
import {clearDirtLoads,syncDirtTints} from './city_dirt.js';
import {wornGarment,wornHeadwear,wornFootwear,wornHandwear,wornLowerGarment} from './city_clothing.js';
import {surfaceElevation} from './city_terrain.js?v=entrance-retaining-clearance-1';
import {TILE_WATER} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';

const DAY=1440;
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const hash=(seed,day,salt)=>{
  let value=(seed>>>0)^Math.imul(day+1,0x9e3779b1)^salt;
  value=Math.imul(value^(value>>>16),0x7feb352d);
  value=Math.imul(value^(value>>>15),0x846ca68b);
  return (value^(value>>>16))>>>0;
};
const unit=(seed,day,salt)=>hash(seed,day,salt)/0x100000000;

function frontForDay(seed,day){
  const choice=hash(seed,day,0x27d4eb2d)%6;
  const rainy=day===0||choice>=4;
  const cloudyOnly=choice===2||choice===3;
  const onset=day===0?550+hash(seed,day,0x165667b1)%120:540+hash(seed,day,0x165667b1)%240;
  return {
    rainy,cloudyOnly,onset,
    cloudStart:onset-90,
    drizzleDuration:30+hash(seed,day,0xd3a2646c)%26,
    rainDuration:50+hash(seed,day,0xfd7046c5)%71,
    clearingDuration:60+hash(seed,day,0xb55a4f09)%91,
    drizzleStrength:.22+unit(seed,day,0x94d049bb)*.16,
    rainStrength:.58+unit(seed,day,0x369dea0f)*.24,
    windDirection:unit(seed,day,0x2c1b3c6d)*Math.PI*2,
    eventId:`rain:${day+1}`,
  };
}

/** Deterministic daily weather; day one's first front arrives before noon. */
export function weatherAtMinute(seed,minute){
  const safeMinute=Math.max(0,Math.floor(Number.isFinite(minute)?minute:0));
  const day=Math.floor(safeMinute/DAY),withinDay=safeMinute%DAY,front=frontForDay(seed,day);
  const t=withinDay,baseWind=.13+unit(seed,day,0x1b873593)*.1;
  let condition='clear',clouds=.12,rain=0,wetness=0,windStrength=baseWind;
  if(t>=front.cloudStart&&t<front.onset){
    condition='cloudy';clouds=.5+.38*clamp((t-front.cloudStart)/(front.onset-front.cloudStart));windStrength=.34;
  }
  if(front.rainy){
    const drizzleEnd=front.onset+front.drizzleDuration,rainEnd=drizzleEnd+front.rainDuration,frontEnd=rainEnd+front.clearingDuration;
    if(t>=front.onset&&t<drizzleEnd){
      condition='drizzle';rain=front.drizzleStrength;clouds=.88;
      wetness=clamp((t-front.onset)*rain*.025,0,.62);windStrength=.52;
    }else if(t>=drizzleEnd&&t<rainEnd){
      condition='rain';rain=front.rainStrength;clouds=.97;
      const soaked=Math.min(.62,front.drizzleDuration*front.drizzleStrength*.025);
      wetness=clamp(soaked+(t-drizzleEnd)*rain*.025);windStrength=.8;
    }else if(t>=rainEnd&&t<frontEnd){
      condition='clearing';rain=.1;clouds=.75*Math.exp(-(t-rainEnd)/55);
      wetness=Math.exp(-(t-rainEnd)/230);windStrength=.56;
    }else if(t>=frontEnd&&t<frontEnd+600){
      wetness=Math.exp(-(t-rainEnd)/230);
      clouds=.12+.42*Math.exp(-(t-frontEnd)/70);
    }
  }else if(front.cloudyOnly&&t>=front.cloudStart&&t<front.onset+100){
    condition='cloudy';clouds=t<front.onset?.5+.34*clamp((t-front.cloudStart)/(front.onset-front.cloudStart)):.75*Math.exp(-(t-front.onset)/70);windStrength=.34;
  }
  const wave=safeMinute*.006+front.windDirection;
  const gust=Math.sin(wave)*.22+Math.sin(wave*.37+1.4)*.11;
  const windX=clamp(Math.cos(front.windDirection)*windStrength+gust,-1,1);
  const windY=clamp(Math.sin(front.windDirection)*windStrength+Math.sin(wave+1.2)*.18,-1,1);
  return {condition,clouds:clamp(clouds),rain:clamp(rain),wetness:clamp(wetness),windX,windY,eventId:front.rainy?front.eventId:null,day:day+1};
}

export function weatherLabel(weather){
  return ({clear:'Céu aberto',cloudy:'Nublado',drizzle:'Garoa',rain:'Chuva',clearing:'A chuva está passando'})[weather?.condition]||'Céu aberto';
}

const DIRT_WASH_RATE=Object.freeze({terra:.035,barro:.045,areia:.04,sangue:.004,tinta:.002,bosta:.0015});
const VEHICLE_DIRT_WASH_RATE=Object.freeze({terra:.06,barro:.07,areia:.065,sangue:.006,tinta:.003,bosta:.002});
const STAIN_WASH_RATE=Object.freeze({mud:.025,blood:.004,paint:.002});
const tileAt=(world,x,y)=>!world||x<0||y<0||x>=world.width||y>=world.height?null:world.getTile?world.getTile(x,y):world.map?.[y*world.width+x];

function washExposedSubject(subject,rates,rain){
  const sources=subject.dirtSources;
  if(!sources)return 0;
  let total=0,removed=0;
  for(const [kind,value]of Object.entries(sources)){
    const old=Math.max(0,Number(value)||0),rate=rates[kind]||0;
    total+=old;
    if(!rate||!old)continue;
    let next=Number((old*Math.max(0,1-rate*rain*5)).toFixed(2));
    if(next===old&&old>0&&rate*rain*5>=.01)next=Math.max(0,Number((old-.01).toFixed(2)));
    if(next<.02&&rate*rain*5>=.01)next=0;
    sources[kind]=next;removed+=old-next;
  }
  if(total>0&&removed>0){
    const keep=clamp(1-removed/total);
    if(subject.dirtZones)for(const zone of Object.keys(subject.dirtZones))subject.dirtZones[zone]=Number(((subject.dirtZones[zone]||0)*keep).toFixed(2));
    syncDirtTints(subject,sources.tinta);
    if(Number.isFinite(subject.cleanliness))subject.cleanliness=Math.min(100,subject.cleanliness+removed);
  }
  return removed;
}

function washExposedCitizen(city,c,weather){
  if(!c||c.dead||c.entity?.destroyed||c.indoorLocation||c.climbing?.z>.12)return false;
  const x=c.entity?.x,y=c.entity?.y;
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  const height=surfaceElevation(city.world,x,y)+(c.skybridgeZ||0);
  if(!rainExposed(city,x,y,height))return false;
  washExposedSubject(c,DIRT_WASH_RATE,weather.rain);
  if(c.needs&&Number.isFinite(c.needs.hygiene))c.needs.hygiene=Math.min(100,c.needs.hygiene+.15*weather.rain*5);
  const garments=new Set([wornGarment(c),wornLowerGarment(c),wornHeadwear(c),wornFootwear(c),wornHandwear(c)].filter(Boolean));
  for(const garment of garments){
    if(garment.lastRainCleanedEventId===weather.eventId)continue;
    const dirt=Math.max(0,Number(garment.dirt)||0),cleaned=Math.min(20,dirt);
    garment.dirt=Number((dirt-cleaned).toFixed(2));
    garment.lastRainCleanedEventId=weather.eventId;
  }
  return true;
}

function washExposedLooseSubject(city,subject,weather,{animal=false}={}){
  if(!subject||subject.dead||subject.destroyed||subject.entity?.destroyed||subject.indoorLocation||subject.skybridgeZ>0||subject.climbing?.z>.12)return false;
  if(animal&&subject.altitude>.12)return false;
  const x=subject.entity?.x??subject.x,y=subject.entity?.y??subject.y;
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  const ground=surfaceElevation(city.world,x,y),height=animal?ground+(subject.altitude||0):Number.isFinite(subject.altitude)?subject.altitude:ground;
  if(!rainExposed(city,x,y,height))return false;
  washExposedSubject(subject,DIRT_WASH_RATE,weather.rain);
  return true;
}

function washExposedBuilding(city,building,weather){
  if(!building||building.entity?.destroyed||building.constructionKind==='open-air')return false;
  const x=(building.entity?.x??building.x)+(building.width||1)/2,y=(building.entity?.y??building.y)+(building.depth||1)/2;
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  const roof=rainSurfaceHeight(city,x,y);
  if(!rainExposed(city,x,y,roof))return false;
  const interiorCleanliness=building.cleanliness;
  washExposedSubject(building,DIRT_WASH_RATE,weather.rain);
  if(Number.isFinite(interiorCleanliness))building.cleanliness=interiorCleanliness;
  const frontage=Number.isFinite(building.frontageCleanliness)?building.frontageCleanliness:100;
  building.frontageCleanliness=Math.min(100,frontage+(100-frontage)*.015*weather.rain*5);
  return true;
}

function washExposedVehicle(city,v,weather){
  if(!v||v.scrapped||v.entity?.destroyed||Number.isInteger(v.displayFloor))return false;
  const x=v.entity?.x??v.x,y=v.entity?.y??v.y;
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(v.boatClass&&tileAt(city.world,Math.floor(x),Math.floor(y))===TILE_WATER)return false;
  const height=Number.isFinite(v.altitude)?v.altitude:surfaceElevation(city.world,x,y);
  if(!rainExposed(city,x,y,height))return false;
  washExposedSubject(v,VEHICLE_DIRT_WASH_RATE,weather.rain);
  clearDirtLoads(v,Math.min(1,.025*weather.rain*5));
  return true;
}

function washStreetStains(city,weather){
  const sanitation=city.sanitation;if(!sanitation?.stains?.size)return;
  for(const stain of sanitation.stains.values()){
    if(stain.scope!=='street'||stain.jobId||!stain.amount)continue;
    const height=surfaceElevation(city.world,stain.x,stain.y);
    if(!rainExposed(city,stain.x,stain.y,height))continue;
    const rate=STAIN_WASH_RATE[stain.kind]||0;if(!rate)continue;
    const old=stain.amount,next=Math.max(0,old-old*rate*weather.rain*5);
    if(next===old)continue;
    stain.amount=next;sanitation.stainRevision=(sanitation.stainRevision||0)+1;
    if(next<.05){
      sanitation.stains.delete(stain.id);
      if(stain.scope==='street')sanitation.pendingTerrainErases?.push({x:stain.x,y:stain.y,radius:stain.radius,kind:stain.kind});
      sanitation.cleanedStains=(sanitation.cleanedStains||0)+1;
    }
  }
}

function wearExposedGraffiti(city,weather){
  const justice=city.justice;if(!justice?.art?.length)return;
  const activeCleaning=new Set((city.gigs?.jobs||[]).filter(job=>job.kind==='art-cleaning'&&['open','working'].includes(job.status)).map(job=>job.artId));
  let changed=false;
  for(const piece of justice.art){
    if(piece.entity?.destroyed||piece.commercial||piece.support?.kind!=='street-graffiti'||piece.support?.paper||piece.kind==='painting'&&!piece.layers?.length||activeCleaning.has(piece.id))continue;
    const pos=piece.support.position||piece.entity;
    if(!Number.isFinite(pos?.x)||!Number.isFinite(pos?.y))continue;
    const height=Number.isFinite(pos.z)?pos.z:rainSurfaceHeight(city,pos.x,pos.y);
    if(!rainExposed(city,pos.x,pos.y,height))continue;
    const face=piece.layers?.at(-1)||piece,rate=piece.materialUsed==='fezes'?.01:.003;
    face.rainWear=Math.min(1,(face.rainWear||0)+rate*weather.rain*5);
    changed=true;
    if(face.rainWear<1)continue;
    const layer=piece.layers?.at(-1);
    if(layer){
      piece.layers.pop();piece.removedLayers??=[];
      piece.removedLayers.push({...layer,removedAt:city.minute,removalMethod:'rain'});
      piece.seenBy={};
      if(piece.kind==='graffiti'&&!piece.layers.length&&!piece.commercial){piece.entity.destroyed=true;piece.cleanedAt=city.minute;piece.cleanedByRain=true;}
    }
  }
  if(changed)justice.artRevision=(justice.artRevision||0)+1;
}

/** Advance a serialized, deterministic city weather state and apply rainfall exposure. */
export function updateCityWeather(city){
  if(!city)return null;
  const minute=Math.max(0,Math.floor(city.minute||0));
  if(city.weather?.lastMinute===minute)return city.weather;
  const weather=weatherAtMinute(city.initialSeed??city.seed??1337,minute);
  city.weather={...weather,lastMinute:minute};
  if(weather.rain>0&&minute%5===0){
    for(const citizen of city.citizens||[])washExposedCitizen(city,citizen,weather);
    for(const vehicle of city.vehicles?.units?.values?.()||[])washExposedVehicle(city,vehicle,weather);
    for(const animal of city.fauna?.animals?.values?.()||[])washExposedLooseSubject(city,animal,weather,{animal:true});
    for(const bench of city.furniture?.benches||[])washExposedLooseSubject(city,bench,weather);
    for(const item of city.playerGroundItems||[])washExposedLooseSubject(city,item,weather);
    for(const building of city.buildings||[])washExposedBuilding(city,building,weather);
    washStreetStains(city,weather);
    wearExposedGraffiti(city,weather);
  }
  return city.weather;
}

