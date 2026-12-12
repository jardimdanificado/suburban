import {mercantilePlanFor, mercantilePlanIdFor} from './city_mercantile_architecture.js';

/**
 * Compact, save-safe architectural plans for styles whose defining feature is
 * the arrangement of built space rather than an applied facade motif.
 * Coordinates are local footprint cells; world footprint/site dimensions stay
 * owned by the city planner.
 */
function worldEntrySide(building) {
  const door=building?.door,entity=building?.entity;
  if(!door||!entity)return 'front';
  const width=(building.rotation||0)%2?building.depth:building.width,depth=(building.rotation||0)%2?building.width:building.depth;
  const distances=[
    ['left',Math.abs(door.x-entity.x)],
    ['right',Math.abs(door.x-(entity.x+width))],
    ['back',Math.abs(door.y-entity.y)],
    ['front',Math.abs(door.y-(entity.y+depth))],
  ];
  distances.sort((a,b)=>a[1]-b[1]);
  return distances[0][0];
}

function localEntrySide(building){
  const world=worldEntrySide(building),worldIndex={front:0,right:1,back:2,left:3}[world];
  return ['front','right','back','left'][(worldIndex-(building.rotation||0)+8)%4];
}

function cell(x,y,z,kind='room') { return {x,y,z,kind}; }

export function architecturePlanFor(building) {
  if(!building||!(building.width>0&&building.depth>0))return null;
  const id=String(building.architecturePlan||'');
  if(id==='mercantile_sobrado')return mercantilePlanFor(building);
  const min=Math.min(building.width,building.depth);
  if(id==='courtyard'&&min>=3){
    const entry=localEntrySide(building),courtyardSize=Math.max(1,Math.min(4,Math.floor(min/3))),x0=Math.floor((building.width-courtyardSize)/2),y0=Math.floor((building.depth-courtyardSize)/2),x1=x0+courtyardSize-1,y1=y0+courtyardSize-1;
    const rooms=[],openGround=[],walkway=(entry==='front'?{x:Math.floor(building.width/2),y:y1+1}:
      entry==='back'?{x:Math.floor(building.width/2),y:y0-1}:
      entry==='left'?{x:x0-1,y:Math.floor(building.depth/2)}:{x:x1+1,y:Math.floor(building.depth/2)});
    const stair=(entry==='front'?{x:Math.floor(building.width/2),y:0}:
      entry==='back'?{x:Math.floor(building.width/2),y:building.depth-1}:
      entry==='left'?{x:building.width-1,y:Math.floor(building.depth/2)}:{x:0,y:Math.floor(building.depth/2)});
    const courtyardDoor=walkway.x<x0?{x:walkway.x,y:walkway.y,bit:8}:
      walkway.x>x1?{x:walkway.x,y:walkway.y,bit:4}:
      walkway.y<y0?{x:walkway.x,y:walkway.y,bit:2}:{x:walkway.x,y:walkway.y,bit:1};
    for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++){
      const court=x>=x0&&x<=x1&&y>=y0&&y<=y1;
      if(court)openGround.push({x,y});
      else if((x===stair.x&&y===stair.y)||(x===walkway.x&&y===walkway.y))continue;
      else rooms.push({x,y});
    }
    const roofSections=[
      {x:0,y:0,width:building.width,depth:y0,kind:'flat'},
      {x:0,y:y1+1,width:building.width,depth:building.depth-y1-1,kind:'flat'},
      {x:0,y:y0,width:x0,depth:courtyardSize,kind:'flat'},
      {x:x1+1,y:y0,width:building.width-x1-1,depth:courtyardSize,kind:'flat'},
    ].filter(section=>section.width>0&&section.depth>0);
    return {
      kind:'courtyard',
      cellsForFloor(z){return rooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [cell(stair.x,stair.y,z,'stair'),cell(walkway.x,walkway.y,z,'gallery')];},
      stairCell:stair,
      courtyard:{x:x0,y:y0,width:courtyardSize,depth:courtyardSize},
      roofSections,
      walkCellsForFloor(z){return [...rooms.map(({x,y})=>({x,y})),...(z===0?openGround:[]),stair,walkway];},
    };
  }
  if(id==='shotgun'&&min>=3){
    // A single-cell-wide sequence runs from the actual entrance wall. The
    // unused lot area remains open yard; it is never enclosed as house.
    const entry=localEntrySide(building),alongX=entry==='left'||entry==='right';
    const row=alongX?Math.floor(building.depth/2):Math.floor(building.width/2);
    const length=alongX?building.width:building.depth;
    const ordered=Array.from({length},(_,index)=>{
      const fromEntry=(entry==='back'||entry==='left')?index:length-1-index;
      return alongX?{x:fromEntry,y:row}:{x:row,y:fromEntry};
    });
    const rooms=ordered;
    const stair=rooms[Math.floor(rooms.length/2)];
    return {
      kind:'shotgun',alongX,row,rooms,stairCell:stair,entrySide:entry,
      cellsForFloor(z){return rooms.filter(({x,y})=>x!==stair.x||y!==stair.y).map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [cell(stair.x,stair.y,z,'stair')];},
      walkCellsForFloor(){return rooms;},
      roofSections:[alongX
        ?{x:0,y:row,width:building.width,depth:1,kind:'gable',axis:'x'}
        :{x:row,y:0,width:1,depth:building.depth,kind:'gable',axis:'z'}],
    };
  }
  if(id==='meia_morada'&&min>=3){
    const entry=localEntrySide(building),alongX=entry==='left'||entry==='right';
    const row=alongX?Math.floor(building.depth/2):Math.floor(building.width/2),length=alongX?building.width:building.depth;
    const rooms=Array.from({length},(_,index)=>{
      const fromEntry=(entry==='back'||entry==='left')?index:length-1-index;
      return alongX?{x:fromEntry,y:row}:{x:row,y:fromEntry};
    });
    const stair=rooms[Math.floor(rooms.length/2)];
    return {
      kind:'meia_morada',alongX,row,rooms,stairCell:stair,
      cellsForFloor(z){return rooms.filter(({x,y})=>x!==stair.x||y!==stair.y).map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [cell(stair.x,stair.y,z,'stair')];},
      walkCellsForFloor(){return rooms;},
      roofSections:[alongX
        ?{x:0,y:row,width:building.width,depth:1,kind:'gable',axis:'x'}
        :{x:row,y:0,width:1,depth:building.depth,kind:'gable',axis:'z'}],
    };
  }
  if(id==='stilt'&&min>=2){
    // The dwelling sits on a raised deck; the ground plane remains an open
    // undercroft. The renderer adds posts and the exterior stair while the
    // deck cells retain ordinary housing/route semantics.
    const entry=localEntrySide(building),stair={
      x:entry==='left'?0:entry==='right'?building.width-1:Math.floor(building.width/2),
      y:entry==='back'?0:entry==='front'?building.depth-1:Math.floor(building.depth/2),
    };
    const rooms=[];for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++)if(x!==stair.x||y!==stair.y)rooms.push({x,y});
    return {
      kind:'stilt',elevation:1.25,stairCell:stair,entrySide:entry,
      cellsForFloor(z){return rooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [cell(stair.x,stair.y,z,'stair')];},
      walkCellsForFloor(){return [...rooms,stair];},
      roofSections:[{x:0,y:0,width:building.width,depth:building.depth,kind:'hip',axis:'x'}],
    };
  }
  if(id==='rural'&&min>=4){
    // Casa-grande: one-storey body set behind a deep, structural alpendre.
    // The porch is a circulation strip inside the lot; it is not a painted
    // canopy added to a regular urban room grid.
    const entry=localEntrySide(building),front=entry==='front',back=entry==='back',left=entry==='left',right=entry==='right';
    const porchDepth=Math.max(1,Math.min(2,Math.floor(min/4)));
    const bodyStart=front?0:back?porchDepth:0,bodyEnd=front?building.depth-porchDepth-1:back?building.depth-1:building.depth-1;
    const bodyLeft=left?porchDepth:0,bodyRight=left?building.width-1:right?building.width-porchDepth-1:building.width-1;
    const rooms=[],porch=[];
    for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++){
      const inPorch=front?y>=building.depth-porchDepth:back?y<porchDepth:left?x<porchDepth:x>=building.width-porchDepth;
      if(inPorch)porch.push({x,y});
      else if(x>=bodyLeft&&x<=bodyRight&&y>=bodyStart&&y<=bodyEnd)rooms.push({x,y});
    }
    const stair={x:Math.max(bodyLeft,Math.min(bodyRight,Math.floor((bodyLeft+bodyRight)/2))),y:Math.max(bodyStart,Math.min(bodyEnd,Math.floor((bodyStart+bodyEnd)/2)))};
    const bodyRooms=rooms.filter(({x,y})=>x!==stair.x||y!==stair.y);
    const main={x:bodyLeft,y:bodyStart,width:Math.max(1,bodyRight-bodyLeft+1),depth:Math.max(1,bodyEnd-bodyStart+1),kind:'hip'};
    const porchSection=front?{x:bodyLeft,y:building.depth-porchDepth,width:main.width,depth:porchDepth,kind:'shed',axis:'z',pitch:.28,baseY:-.1}:back?{x:bodyLeft,y:0,width:main.width,depth:porchDepth,kind:'shed',axis:'z',pitch:.28,baseY:-.1}:left?{x:0,y:bodyStart,width:porchDepth,depth:main.depth,kind:'shed',axis:'x',pitch:.28,baseY:-.1}:{x:building.width-porchDepth,y:bodyStart,width:porchDepth,depth:main.depth,kind:'shed',axis:'x',pitch:.28,baseY:-.1};
    return {kind:'rural',preferredFloors:1,entrySide:entry,porch:{depth:porchDepth,cells:porch},stairCell:stair,roofSections:[main,porchSection],
      cellsForFloor(z){return bodyRooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return porch.map(({x,y})=>cell(x,y,z,'alpendre')).concat([cell(stair.x,stair.y,z,'stair')]);},
      walkCellsForFloor(z){return [...bodyRooms,...porch,stair];}};
  }
  if(id==='quinta'&&min>=4){
    // A quinta is a residence plus service wings around an open working court.
    const entry=localEntrySide(building),courtSize=Math.max(1,Math.min(3,Math.floor(min/3))),x0=Math.floor((building.width-courtSize)/2),y0=Math.floor((building.depth-courtSize)/2),x1=x0+courtSize-1,y1=y0+courtSize-1;
    const rooms=[],court=[],gallery=[];
    for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++){
      const inCourt=x>=x0&&x<=x1&&y>=y0&&y<=y1;
      if(inCourt){court.push({x,y});continue;}
      // Open the court toward the entrance, leaving a gate/gallery rather than a fourth wall.
      const gate=entry==='front'?y===y1+1&&x>=x0&&x<=x1:entry==='back'?y===y0-1&&x>=x0&&x<=x1:entry==='left'?x===x0-1&&y>=y0&&y<=y1:x===x1+1&&y>=y0&&y<=y1;
      if(gate){gallery.push({x,y});continue;} rooms.push({x,y});
    }
    const stair={x:entry==='left'?building.width-1:entry==='right'?0:Math.floor(building.width/2),y:entry==='front'?0:entry==='back'?building.depth-1:Math.floor(building.depth/2)};
    const bodyRooms=rooms.filter(({x,y})=>x!==stair.x||y!==stair.y);
    const sections=[
      {x:0,y:0,width:building.width,depth:y0,kind:'hip'},
      {x:0,y:y1+1,width:building.width,depth:building.depth-y1-1,kind:'hip'},
      {x:0,y:y0,width:x0,depth:courtSize,kind:'hip'},
      {x:x1+1,y:y0,width:building.width-x1-1,depth:courtSize,kind:'hip'},
    ].filter(section=>section.width>0&&section.depth>0);
    return {kind:'quinta',preferredFloors:2,entrySide:entry,courtyard:{x:x0,y:y0,width:courtSize,depth:courtSize},stairCell:stair,roofSections:sections,
      cellsForFloor(z){return bodyRooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [...gallery.map(({x,y})=>cell(x,y,z,'gallery')),cell(stair.x,stair.y,z,'stair')];},
      walkCellsForFloor(z){return [...bodyRooms,...gallery,...(z===0?court:[]),stair];}};
  }
  if(id==='terrea'&&min>=2){
    // The defining constraint is a single habitable level. The simulator may
    // still load an old multi-floor save, so upper levels intentionally have
    // no rooms and no circulation until a migration chooses to trim the shell.
    const entry=localEntrySide(building),rooms=[];
    for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++)rooms.push({x,y});
    const stair={x:Math.floor(building.width/2),y:Math.floor(building.depth/2)};
    const terreaRooms=rooms.filter(({x,y})=>x!==stair.x||y!==stair.y);
    return {kind:'terrea',entrySide:entry,singleStorey:true,floorCount:1,stairCell:stair,roofSections:[{x:0,y:0,width:building.width,depth:building.depth,kind:'hip'}],
      cellsForFloor(z){return z===0?terreaRooms.map(({x,y})=>cell(x,y,z)):[];},
      circulationForFloor(z){return z===0?[cell(stair.x,stair.y,z,'stair')]:[];},
      walkCellsForFloor(z){return z===0?[...terreaRooms,stair]:[];}};
  }
  if(id==='acores'&&min>=3){
    // A compact gable-ended house with a lower service annex at the rear.
    const entry=localEntrySide(building),annexDepth=Math.max(1,Math.min(2,Math.floor(building.depth/4))),mainDepth=Math.max(1,building.depth-annexDepth),rooms=[],annex=[];
    for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++){
      if((entry==='front'&&y<annexDepth)||(entry==='back'&&y>=mainDepth)||(entry==='left'&&x<annexDepth)||(entry==='right'&&x>=building.width-annexDepth))annex.push({x,y});
      else rooms.push({x,y});
    }
    const stair={x:Math.floor(building.width/2),y:Math.floor(mainDepth/2)};
    const bodyRooms=rooms.filter(({x,y})=>x!==stair.x||y!==stair.y);
    const sections=(entry==='front'||entry==='back')?[
      {x:0,y:entry==='front'?annexDepth:0,width:building.width,depth:mainDepth,kind:'gable',axis:'x',pitch:.58},
      {x:0,y:entry==='front'?0:mainDepth,width:building.width,depth:annexDepth,kind:'gable',axis:'x',pitch:.35,baseY:-.12},
    ]:[
      {x:entry==='left'?annexDepth:0,y:0,width:building.width-annexDepth,depth:building.depth,kind:'gable',axis:'z',pitch:.58},
      {x:entry==='left'?0:building.width-annexDepth,y:0,width:annexDepth,depth:building.depth,kind:'gable',axis:'z',pitch:.35,baseY:-.12},
    ];
    return {kind:'acores',preferredFloors:1,entrySide:entry,annex:{depth:annexDepth,cells:annex},stairCell:stair,roofSections:sections,
      cellsForFloor(z){return [...bodyRooms,...annex].map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [cell(stair.x,stair.y,z,'stair')];},
      walkCellsForFloor(z){return [...bodyRooms,...annex,stair];}};
  }
  return null;
}

export function architecturePlanIdFor(architecture,type=null){
  const id=String(architecture||'');
  const residencePlanBuilding=['residential','luxury_housing','farm'].includes(type);
  const mercantileBuilding=['residential','luxury_housing','popular_luxury_housing','bank','townhall','council_chamber'].includes(type);
  if(!residencePlanBuilding&&!(mercantileBuilding&&mercantilePlanIdFor(id)))return null;
  if(id==='courtyard_house'||id==='courtyard'||id.startsWith('caribe_courtyard_'))return 'courtyard';
  if(id==='shotgun'||id==='shotgun_house'||id.startsWith('caribe_shotgun_'))return 'shotgun';
  if(id==='stilt'||id==='stilt_house'||id.startsWith('caribe_stilt_'))return 'stilt';
  if(id.startsWith('portuguese_colonial_meia_morada_'))return 'meia_morada';
  for(const form of ['rural','quinta','terrea','acores'])if(id.startsWith(`portuguese_colonial_${form}_`))return form;
  if(mercantilePlanIdFor(id))return 'mercantile_sobrado';
  return null;
}
