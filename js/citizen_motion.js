// Shared wire order for compact needs in graph snapshots and motion packets.
export const CITY_NEED_FIELDS=['food','water','energy','hygiene','toilet','social','leisure','health','shelter','safety'];
// The fourth position value carries route and short-lived action flags.
export const CITIZEN_PATH_ACTIVE=1,CITIZEN_EMERGENCY_RELIEF=2;

// Motion packets need all three buffers; graph snapshots already pack needs.
// Keep each buffer's layout unchanged while reading each citizen in one pass.
export function packCitizenMotion(citizens,includeNeeds=true){
  const count=citizens.length,stride=CITY_NEED_FIELDS.length+2;
  const positions=new Float64Array(count*4),inside=new Float64Array(count*4),needs=includeNeeds?new Float64Array(count*stride):null;
  for(let i=0;i<count;i++){
    const c=citizens[i],entity=c.entity,location=c.indoorLocation,climb=!location&&c.climbing?.z>0,bridge=!location&&c.skybridgeZ>0,at=i*4;
    positions[at]=c.id;positions[at+1]=entity.x;positions[at+2]=entity.y;
    positions[at+3]=(c.path?.length||location?.path?.length?CITIZEN_PATH_ACTIVE:0)|(c.emergencyRelief?CITIZEN_EMERGENCY_RELIEF:0);
    inside[at]=c.id;inside[at+1]=climb?c.climbing.x:bridge?entity.x:location?.position?.x??NaN;
    inside[at+2]=climb?c.climbing.y:bridge?entity.y:location?.position?.y??NaN;
    inside[at+3]=climb?c.climbing.z:bridge?c.skybridgeZ:location?.position?.z??NaN;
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
