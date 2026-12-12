import {mercantilePlanFor, mercantilePlanIdFor} from './city_mercantile_architecture.js';
import {galleryPlanFor, galleryPlanIdFor} from './city_gallery_architecture.js';
import {programPlanFor, programPlanIdFor} from './city_program_architecture.js';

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
  if(['gallery','wraparound_veranda','breezeway'].includes(id))return galleryPlanFor(building);
  if(['courthouse','townhall','council_chamber','bank','market_hall','workshop','warehouse','industrial_shed','vertical_farm'].includes(id))return programPlanFor({...building,programPlan:id});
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
  if(id==='pombalino'&&min>=4){
    // Urban frontage with a narrow rear lightwell. The void remains open on
    // every floor; this makes the regular parcel and the stair legible as a
    // plan instead of a gable pasted on a full rectangle.
    const entry=localEntrySide(building),alongX=entry==='left'||entry==='right',wellWidth=1,wellDepth=1;
    const toLocal=(u,v)=>entry==='front'?{x:u,y:building.depth-1-v}:entry==='back'?{x:u,y:v}:entry==='left'?{x:v,y:u}:{x:building.width-1-v,y:u};
    const along=alongX?building.depth:building.width,inward=alongX?building.width:building.depth,wellAlong=Math.floor(along/2),wellInward=inward-2;
    const wellCell=toLocal(wellAlong,wellInward),wellX=wellCell.x,wellY=wellCell.y;
    const well=[];
    well.push(wellCell);
    const stair=toLocal(wellAlong,wellInward-1),hall=[];
    for(let v=0;v<wellInward;v++)hall.push(toLocal(wellAlong,v));
    const excluded=new Set(well.map(({x,y})=>`${x},${y}`));for(const {x,y}of hall)excluded.add(`${x},${y}`);
    const rooms=[];for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++)if(!excluded.has(`${x},${y}`))rooms.push({x,y});
    const rect=(u,v,w,d)=>{const points=[toLocal(u,v),toLocal(u+w-1,v),toLocal(u,v+d-1),toLocal(u+w-1,v+d-1)];const xs=points.map(p=>p.x),ys=points.map(p=>p.y);return {x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs)+1,depth:Math.max(...ys)-Math.min(...ys)+1};};
    const sections=[rect(0,0,along,wellInward),rect(0,wellInward,wellAlong,1),rect(wellAlong+1,wellInward,along-wellAlong-1,1),rect(0,wellInward+1,along,inward-wellInward-1)].filter(section=>section.width>0&&section.depth>0).map(section=>({...section,kind:'gable',axis:alongX?'z':'x',pitch:.5}));
    return {kind:'pombalino',entrySide:entry,stairCell:stair,lightwell:{x:wellX,y:wellY,width:wellWidth,depth:wellDepth,cells:well},roofSections:sections,
      cellsForFloor(z){return rooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [...new Map(hall.map(({x,y})=>[`${x},${y}`,cell(x,y,z,x===stair.x&&y===stair.y?'stair':'gallery')])).values()];},
      walkCellsForFloor(z){return [...rooms,...hall,...(z===0?well:[])];}};
  }
  if(id==='barroco'&&min>=3){
    // A ceremonial axis runs from the entrance to a central stair hall; side
    // rooms remain separated from that route while the volume keeps one roof.
    const entry=localEntrySide(building),alongX=entry==='left'||entry==='right',axis=alongX?'y':'x',line=alongX?Math.floor(building.width/2):Math.floor(building.depth/2),length=alongX?building.depth:building.width;
    const stairIndex=Math.max(1,Math.min(length-2,Math.floor(length*.58)));
    const hall=[];for(let i=0;i<length;i++){const fromEntry=(entry==='back'||entry==='left')?i:length-1-i;hall.push(alongX?{x:line,y:fromEntry}:{x:fromEntry,y:line});}
    const stair=hall[Math.max(0,Math.min(length-1,(entry==='back'||entry==='left')?stairIndex:length-1-stairIndex))];
    const hallKeys=new Set(hall.map(({x,y})=>`${x},${y}`));const rooms=[];for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++)if(!hallKeys.has(`${x},${y}`))rooms.push({x,y});
    const orderedHall=hall.filter(({x,y})=>x!==stair.x||y!==stair.y);
    return {kind:'barroco',entrySide:entry,stairCell:stair,axis,processionalAxis:hall,
      cellsForFloor(z){return rooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return [...orderedHall.map(({x,y})=>cell(x,y,z,'gallery')),cell(stair.x,stair.y,z,'stair')];},
      walkCellsForFloor(z){return [...rooms,...hall];},
      roofSections:[{x:0,y:0,width:building.width,depth:building.depth,kind:'gable',axis:alongX?'x':'z',pitch:.54}],};
  }
  if(id==='azulejo'&&min>=3){
    // A shallow entrance bay and a sequence of rear rooms establish the
    // narrow urban parcel; the azulejo finish remains a facade treatment.
    const entry=localEntrySide(building),alongX=entry==='left'||entry==='right';
    const bay=entry==='front'?Array.from({length:building.width},(_,x)=>({x,y:building.depth-1})):
      entry==='back'?Array.from({length:building.width},(_,x)=>({x,y:0})):
      entry==='left'?Array.from({length:building.depth},(_,y)=>({x:0,y})):Array.from({length:building.depth},(_,y)=>({x:building.width-1,y}));
    const stair={x:Math.floor(building.width/2),y:Math.floor(building.depth/2)},hall=[];
    if(alongX)for(let x=entry==='left'?0:building.width-1;entry==='left'?x<=stair.x:x>=stair.x;entry==='left'?x++:x--)hall.push({x,y:stair.y});
    else for(let y=entry==='back'?0:building.depth-1;entry==='back'?y<=stair.y:y>=stair.y;entry==='back'?y++:y--)hall.push({x:stair.x,y});
    const hallKeys=new Set(hall.map(({x,y})=>`${x},${y}`)),rooms=[];for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++)if(!hallKeys.has(`${x},${y}`))rooms.push({x,y});
    return {kind:'azulejo',entrySide:entry,facadeBand:bay,stairCell:stair,roofSections:[{x:0,y:0,width:building.width,depth:building.depth,kind:'gable',axis:alongX?'x':'z',pitch:.52}],
      cellsForFloor(z){return rooms.map(({x,y})=>cell(x,y,z));},
      circulationForFloor(z){return hall.map(({x,y})=>cell(x,y,z,x===stair.x&&y===stair.y?'stair':'gallery'));},
      walkCellsForFloor(z){return [...rooms,...hall];}};
  }
  if(id==='sertanejo'&&min>=4){
    // A compact rural body, deep alpendre and open terreiro. The terreiro is
    // traversable ground, never a room or a roofed cell.
    const entry=localEntrySide(building),porchDepth=1,front=entry==='front',back=entry==='back',left=entry==='left';
    const porch=front?Array.from({length:building.width},(_,x)=>({x,y:building.depth-1})):back?Array.from({length:building.width},(_,x)=>({x,y:0})):left?Array.from({length:building.depth},(_,y)=>({x:0,y})):Array.from({length:building.depth},(_,y)=>({x:building.width-1,y}));
    const body=[];for(let y=0;y<building.depth;y++)for(let x=0;x<building.width;x++)if(!porch.some(p=>p.x===x&&p.y===y))body.push({x,y});
    const stair={x:Math.floor(building.width/2),y:Math.floor(building.depth/2)},rooms=body.filter(({x,y})=>x!==stair.x||y!==stair.y);
    const axisX=front||back;
    const main=front?{x:0,y:0,width:building.width,depth:building.depth-porchDepth,kind:'gable',axis:'x',pitch:.48}:
      back?{x:0,y:porchDepth,width:building.width,depth:building.depth-porchDepth,kind:'gable',axis:'x',pitch:.48}:
      left?{x:porchDepth,y:0,width:building.width-porchDepth,depth:building.depth,kind:'gable',axis:'z',pitch:.48}:
      {x:0,y:0,width:building.width-porchDepth,depth:building.depth,kind:'gable',axis:'z',pitch:.48};
    const shed=front?{x:0,y:building.depth-porchDepth,width:building.width,depth:porchDepth,kind:'shed',axis:'x',pitch:.25,baseY:-.08}:back?{x:0,y:0,width:building.width,depth:porchDepth,kind:'shed',axis:'x',pitch:.25,baseY:-.08}:left?{x:0,y:0,width:porchDepth,depth:building.depth,kind:'shed',axis:'z',pitch:.25,baseY:-.08}:{x:building.width-porchDepth,y:0,width:porchDepth,depth:building.depth,kind:'shed',axis:'z',pitch:.25,baseY:-.08};
    return {kind:'sertanejo',preferredFloors:1,singleStorey:true,entrySide:entry,porch:{depth:porchDepth,cells:porch},terreiro:{cells:[],open:true},stairCell:stair,roofSections:[main,shed],
      cellsForFloor(z){return z===0?rooms.map(({x,y})=>cell(x,y,z)):[];},
      circulationForFloor(z){return z===0?[...porch.map(({x,y})=>cell(x,y,z,'alpendre')),cell(stair.x,stair.y,z,'stair')]:[];},
      walkCellsForFloor(z){return z===0?[...rooms,...porch,stair]:[];}};
  }
  return null;
}

export function architecturePlanIdFor(architecture,type=null){
  const id=String(architecture||'');
  const residencePlanBuilding=['residential','popular_housing','super_popular_housing','popular_luxury_housing','luxury_housing'].includes(type);
  const mercantileBuilding=['residential','luxury_housing','popular_luxury_housing','bank','townhall','council_chamber'].includes(type);
  if(!residencePlanBuilding&&!(mercantileBuilding&&mercantilePlanIdFor(id))){
    const program=programPlanIdFor(id,type);
    return program||null;
  }
  const gallery=galleryPlanIdFor(id);
  if(gallery)return gallery;
  if(id==='courtyard_house'||id==='courtyard'||id.startsWith('caribe_courtyard_'))return 'courtyard';
  if(id==='shotgun'||id==='shotgun_house'||id.startsWith('caribe_shotgun_'))return 'shotgun';
  if(id==='stilt'||id==='stilt_house'||id.startsWith('caribe_stilt_'))return 'stilt';
  if(id.startsWith('portuguese_colonial_meia_morada_'))return 'meia_morada';
  for(const form of ['rural','quinta','terrea','acores','pombalino','barroco','azulejo'])if(id.startsWith(`portuguese_colonial_${form}_`))return form;
  if(id.startsWith('sertanejo_'))return 'sertanejo';
  if(mercantilePlanIdFor(id))return 'mercantile_sobrado';
  return null;
}
