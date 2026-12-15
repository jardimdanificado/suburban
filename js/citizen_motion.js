import {packBenchSeats} from './bench_seat_motion.js';
import {packFishing} from './fishing_motion.js';
import {packBoatRiders,packBoatTows} from './boat_rider_motion.js?v=shared-crossings-1';

// Shared wire order for compact needs in graph snapshots and motion packets.
export const CITY_NEED_FIELDS=['food','water','energy','hygiene','toilet','social','leisure','health','shelter','safety'];
// The fourth position value carries route and short-lived action flags.
export const CITIZEN_PATH_ACTIVE=1,CITIZEN_EMERGENCY_RELIEF=2;

export function applyCitizenNeeds(c,data,at){
  const n=c.needs;
  n.food=data[at];n.water=data[at+1];n.energy=data[at+2];n.hygiene=data[at+3];n.toilet=data[at+4];
  n.social=data[at+5];n.leisure=data[at+6];n.health=data[at+7];n.shelter=data[at+8];n.safety=data[at+9];
  c.happiness=data[at+10];c.mood=data[at+11];
}

// Motion packets need all three buffers; graph snapshots already pack needs.
// Keep each buffer's layout unchanged while reading each citizen in one pass.
export function packCitizenMotion(citizens,includeNeeds=true,poses=null){
  const count=citizens.length,stride=CITY_NEED_FIELDS.length+2;
  const positions=new Float64Array(count*4),inside=new Float64Array(count*4),needs=includeNeeds?new Float64Array(count*stride):null;
  for(let i=0;i<count;i++){
    const c=citizens[i],entity=c.entity,location=c.indoorLocation,climb=!location&&c.climbing?.z>0,bridge=!location&&c.skybridgeZ>0,at=i*4;
    positions[at]=c.id;positions[at+1]=entity.x;positions[at+2]=entity.y;
    positions[at+3]=(c.path?.length||location?.path?.length?CITIZEN_PATH_ACTIVE:0)|(c.emergencyRelief?CITIZEN_EMERGENCY_RELIEF:0);
    inside[at]=c.id;inside[at+1]=climb?c.climbing.x:bridge?entity.x:location?.position?.x??NaN;
    inside[at+2]=climb?c.climbing.y:bridge?entity.y:location?.position?.y??NaN;
    inside[at+3]=climb?c.climbing.z:bridge?c.skybridgeZ:location?.position?.z??NaN;
    if(poses){
      if(c.boatVehicleId||c.boatClass)poses.riders=true;
      if(c.localBoatTrip)poses.tows.push(c);
      if(c.fishingPose)poses.fishing.push(c);
      if(c.seatId&&c.seated)poses.seats.push(c);
    }
    if(needs){
      const n=c.needs,p=i*stride;
      // Fixed fields avoid dynamic key lookups in this frequent packing loop.
      // The wire-order regression test guards additions or reordering above.
      needs[p]=n.food;needs[p+1]=n.water;needs[p+2]=n.energy;needs[p+3]=n.hygiene;needs[p+4]=n.toilet;
      needs[p+5]=n.social;needs[p+6]=n.leisure;needs[p+7]=n.health;needs[p+8]=n.shelter;needs[p+9]=n.safety;
      needs[p+10]=c.happiness;needs[p+11]=c.mood;
    }
  }
  return {positions,inside,needs};
}

// Graphs establish all poses. Between graphs an omitted stream keeps its
// previous value, so send the empty transition once when the last user stops.
export function packCitizenFrame(citizens,previous,graph=false){
  const active={riders:false,tows:[],fishing:[],seats:[]};
  const frame=packCitizenMotion(citizens,!graph,active);
  if(graph||previous.riders||active.riders)frame.boatRiders=packBoatRiders(citizens);
  if(graph||previous.tows||active.tows.length)frame.boatTows=packBoatTows(active.tows);
  if(graph||previous.fishing||active.fishing.length)frame.fishing=packFishing(active.fishing);
  if(graph||previous.seats||active.seats.length)frame.benchSeats=packBenchSeats(active.seats);
  previous.riders=active.riders;previous.tows=active.tows.length;
  previous.fishing=active.fishing.length;previous.seats=active.seats.length;
  return frame;
}
