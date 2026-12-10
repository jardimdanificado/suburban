// A search owns this index. Missions and jobs can change between searches, so
// no mutable city state is cached across calls or included in saves.
export function surfaceOccupancyIndex(city,target=null){
  const cells=new Map(),identities=new Map(),size=4;
  const bounds=(support,padding=0)=>{
    const p=support?.position;if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return null;
    const x=(support.width||1.68)/2+padding,y=(support.surface==='ground'?(support.height||.86)/2:(support.width||1.68)/2)+padding;
    return [Math.floor((p.x-x)/size),Math.floor((p.y-y)/size),Math.floor((p.x+x)/size),Math.floor((p.y+y)/size)];
  };
  const each=(box,visit)=>{if(box)for(let y=box[1];y<=box[3];y++)for(let x=box[0];x<=box[2];x++)visit(`${x},${y}`);};
  // A single validation needs only its local candidates. Scan current state
  // without allocating buckets for every other surface in the city.
  const targetBox=target&&bounds(target,1.1),matches=target?new Set():null;
  const intersects=box=>box&&targetBox&&box[0]<=targetBox[2]&&box[2]>=targetBox[0]&&box[1]<=targetBox[3]&&box[3]>=targetBox[1];
  const add=(kind,value,support,entity=null)=>{
    const record={kind,value,support};
    if(target){
      if(target.key&&target.key===support?.key||target.surface==='bench'&&support?.surface==='bench'&&target.benchId===support.benchId||intersects(bounds(support))||entity&&intersects(bounds({position:entity,width:.01},1.1)))matches.add(record);
      return;
    }
    for(const key of [support?.key&&`key:${support.key}`,support?.surface==='bench'&&`bench:${support.benchId}`])if(key){
      let list=identities.get(key);if(!list)identities.set(key,list=[]);list.push(record);
    }
    const insert=box=>each(box,key=>{let list=cells.get(key);if(!list)cells.set(key,list=[]);list.push(record);});
    insert(bounds(support));
    if(entity)insert(bounds({position:entity,width:.01},1.1));
  };
  for(const piece of city.justice?.art||[])if(!piece.entity?.destroyed)add('art',piece,piece.support,piece.entity);
  for(const person of city.citizens||[])if(person.graffitiMission?.surface)add('graffiti',person.graffitiMission,person.graffitiMission.surface);
  for(const mission of city.politics?.campaigns?.materials?.missions||[])if(mission.kind==='poster'&&['assigned','active'].includes(mission.status))add('campaign',mission,mission.destination?.support);
  for(const job of city.gigs?.jobs||[])if(['open','working'].includes(job.status))add('job',job,job.artworkFacadeSupport||job.artworkSupport);
  if(target)return()=>matches;
  const lookup=support=>{
    const found=new Set();
    for(const key of [support?.key&&`key:${support.key}`,support?.surface==='bench'&&`bench:${support.benchId}`])for(const record of identities.get(key)||[])found.add(record);
    each(bounds(support,1.1),key=>{for(const record of cells.get(key)||[])found.add(record);});
    return found;
  };
  lookup.add=(kind,value,support,entity=null)=>add(kind,value,support,entity);
  return lookup;
}
