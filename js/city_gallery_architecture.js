import {CITY_FLOOR_HEIGHT} from './city_building_geometry.js';

const WALL_DIRECTIONS={front:[0,1],back:[0,-1],left:[-1,0],right:[1,0]};

function worldEntrySide(building){
  const door=building?.door,entity=building?.entity;
  if(!door||!entity)return 'front';
  const width=(building.rotation||0)%2?building.depth:building.width;
  const depth=(building.rotation||0)%2?building.width:building.depth;
  return [
    ['left',Math.abs(door.x-entity.x)],['right',Math.abs(door.x-(entity.x+width))],
    ['back',Math.abs(door.y-entity.y)],['front',Math.abs(door.y-(entity.y+depth))],
  ].sort((a,b)=>a[1]-b[1])[0][0];
}

function localEntrySide(building){
  const world=worldEntrySide(building),index={front:0,right:1,back:2,left:3}[world]??0;
  return ['front','right','back','left'][(index-(building.rotation||0)+8)%4];
}

function positiveInteger(value){
  const number=Number(value);
  return Number.isFinite(number)?Math.max(0,Math.floor(number)):0;
}

function planKey(architecture){
  const id=String(architecture||'');
  if(/^dutch_colonial_(?:gallery|shed_gallery)_/.test(id))return 'gallery';
  if(['colonial_veranda','veranda_duplex'].includes(id)||id.startsWith('caribe_colonial_'))return 'gallery';
  if(id==='wraparound_veranda')return 'wraparound_veranda';
  // Breeze blocks are a porous wall treatment, not a breezeway plan. The
  // unqualified legacy name explicitly says breezeway and can opt into it.
  if(id==='breezeway_house')return 'breezeway';
  return null;
}

/** Map styles that name an open gallery to a structural plan ID. */
export function galleryPlanIdFor(architecture){return planKey(architecture);}

function edgeCells(width,depth,side){
  const cells=[];
  if(side==='front'||side==='back'){
    const y=side==='front'?depth-1:0;
    for(let x=0;x<width;x++)cells.push({x,y});
  }else{
    const x=side==='right'?width-1:0;
    for(let y=0;y<depth;y++)cells.push({x,y});
  }
  return cells;
}

function pickStair(rooms,width,depth){
  if(!rooms.length)return null;
  const cx=(width-1)/2,cy=(depth-1)/2;
  return rooms.reduce((best,cell)=>{
    const score=(cell.x-cx)**2+(cell.y-cy)**2;
    return !best||score<best.score?{...cell,score}:best;
  },null);
}

function roomCell(x,y,z){return {x,y,z,kind:'room'};}
function circulationCell(x,y,z,kind='gallery'){return {x,y,z,kind};}

function makeGalleryPlan(building,width,depth){
  const side=localEntrySide(building),porch=edgeCells(width,depth,side),porchKeys=new Set(porch.map(c=>`${c.x},${c.y}`));
  const rooms=[];
  for(let y=0;y<depth;y++)for(let x=0;x<width;x++)if(!porchKeys.has(`${x},${y}`))rooms.push({x,y});
  const stair=pickStair(rooms,width,depth);
  if(!stair)return null;
  const body=side==='front'?{x:0,y:0,width,depth:depth-1,kind:'hip'}:
    side==='back'?{x:0,y:1,width,depth:depth-1,kind:'hip'}:
    side==='left'?{x:1,y:0,width:width-1,depth,kind:'hip'}:
      {x:0,y:0,width:width-1,depth,kind:'hip'};
  const galleryRoof=side==='front'?{x:0,y:depth-1,width,depth:1,kind:'flat',baseY:-.24}:
    side==='back'?{x:0,y:0,width,depth:1,kind:'flat',baseY:-.24}:
    side==='left'?{x:0,y:0,width:1,depth,kind:'flat',baseY:-.24}:
      {x:width-1,y:0,width:1,depth,kind:'flat',baseY:-.24};
  return {
    kind:'gallery',entrySide:side,stairCell:stair,porch:{side,cells:porch},roofSections:[body,galleryRoof],
    cellsForFloor(z){return rooms.filter(c=>c.x!==stair.x||c.y!==stair.y).map(c=>roomCell(c.x,c.y,z));},
    circulationForFloor(z){return [...porch.map(c=>circulationCell(c.x,c.y,z)),circulationCell(stair.x,stair.y,z,'stair')];},
    walkCellsForFloor(){return [...rooms,...porch];},
  };
}

function makeWraparoundPlan(building,width,depth){
  const side=localEntrySide(building),ring=[],inner=[];
  for(let y=0;y<depth;y++)for(let x=0;x<width;x++){
    if(x===0||y===0||x===width-1||y===depth-1)ring.push({x,y});
    else inner.push({x,y});
  }
  const stair=pickStair(inner,width,depth);
  if(!stair)return null;
  const roofSections=[
    {x:0,y:0,width,depth:1,kind:'flat',baseY:-.24},
    {x:0,y:depth-1,width,depth:1,kind:'flat',baseY:-.24},
    {x:0,y:1,width:1,depth:depth-2,kind:'flat',baseY:-.24},
    {x:width-1,y:1,width:1,depth:depth-2,kind:'flat',baseY:-.24},
    {x:1,y:1,width:width-2,depth:depth-2,kind:'hip'},
  ].filter(section=>section.width>0&&section.depth>0);
  return {
    kind:'wraparound_veranda',entrySide:side,stairCell:stair,porch:{side:'all',cells:ring},roofSections,
    // A 3×3 footprint has only one enclosed tile; let the stair share it with
    // a usable room instead of silently producing a house with no rooms.
    cellsForFloor(z){return (inner.length===1?inner:inner.filter(c=>c.x!==stair.x||c.y!==stair.y)).map(c=>roomCell(c.x,c.y,z));},
    circulationForFloor(z){return [...ring.map(c=>circulationCell(c.x,c.y,z)),circulationCell(stair.x,stair.y,z,'stair')];},
    walkCellsForFloor(){return [...inner,...ring];},
  };
}

function makeBreezewayPlan(building,width,depth){
  const side=localEntrySide(building),alongX=side==='left'||side==='right';
  const row=alongX?Math.floor(depth/2):null,column=alongX?null:Math.floor(width/2),passage=[],rooms=[];
  for(let y=0;y<depth;y++)for(let x=0;x<width;x++){
    if(alongX?y===row:x===column)passage.push({x,y});
    else rooms.push({x,y});
  }
  const stair=passage[Math.floor(passage.length/2)];
  if(!stair||!rooms.length)return null;
  const roofSections=alongX?[
    {x:0,y:0,width,depth:row,kind:'hip'},
    {x:0,y:row+1,width,depth:depth-row-1,kind:'hip'},
    {x:0,y:row,width,depth:1,kind:'flat',baseY:-.24},
  ]:[
    {x:0,y:0,width:column,depth,kind:'hip'},
    {x:column+1,y:0,width:width-column-1,depth,kind:'hip'},
    {x:column,y:0,width:1,depth,kind:'flat',baseY:-.24},
  ].filter(section=>section.width>0&&section.depth>0);
  return {
    kind:'breezeway',entrySide:side,alongX,row,column,stairCell:stair,breezeway:{cells:passage},roofSections,
    cellsForFloor(z){return rooms.map(c=>roomCell(c.x,c.y,z));},
    circulationForFloor(z){return passage.map(c=>circulationCell(c.x,c.y,z,c.x===stair.x&&c.y===stair.y?'stair':'gallery'));},
    walkCellsForFloor(){return [...rooms,...passage];},
  };
}

/** Resolve an opt-in gallery recipe for a newly constructed dwelling. */
export function galleryPlanFor(building){
  if(!building||!(building.width>0&&building.depth>0))return null;
  const kind=String(building.architecturePlan||''),width=positiveInteger(building.width),depth=positiveInteger(building.depth);
  if(width<3||depth<3)return null;
  if(kind==='gallery')return makeGalleryPlan(building,width,depth);
  if(kind==='wraparound_veranda')return makeWraparoundPlan(building,width,depth);
  if(kind==='breezeway')return makeBreezewayPlan(building,width,depth);
  return null;
}

function box(THREE,parent,width,height,depth,x,y,z,material){
  const item=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);
  item.position.set(x,y,z);item.castShadow=true;item.receiveShadow=true;parent.add(item);return item;
}

function sideFrame(THREE,parent,side,span,fixed,baseY,height,material,postMaterial,doorAlong,openDoor){
  const horizontal=side==='front'||side==='back',sign=side==='front'?1:side==='back'?-1:side==='right'?1:-1;
  const center=horizontal?{x:span/2,z:fixed+sign*.48}:{x:fixed+sign*.48,z:span/2};
  const length=span,postSpacing=1.5,count=Math.max(2,Math.ceil(length/postSpacing)+1);
  for(let i=0;i<count;i++){
    const along=.15+(length-.3)*i/(count-1);
    if(openDoor&&Math.abs(along-doorAlong)<.62)continue;
    const x=horizontal?along:center.x,z=horizontal?center.z:along;
    box(THREE,parent,.11,height,.11,x,baseY+height/2,z,postMaterial);
  }
  const railY=baseY+.88,railHeight=.065,segments=[];
  if(!(openDoor&&doorAlong>=.6&&doorAlong<=length-.6))segments.push([0,length]);
  else segments.push([0,doorAlong-.62],[doorAlong+.62,length]);
  for(const [from,to]of segments){
    if(to-from<=.12)continue;
    if(horizontal){
      box(THREE,parent,to-from,railHeight,.07,(from+to)/2,railY,center.z,material);
      box(THREE,parent,to-from,railHeight,.07,(from+to)/2,baseY+.38,center.z,material);
    }else{
      box(THREE,parent,.07,railHeight,to-from,center.x,railY,(from+to)/2,material);
      box(THREE,parent,.07,railHeight,to-from,center.x,baseY+.38,(from+to)/2,material);
    }
  }
}

function addGalleryDetails(THREE,parent,b,style,plan){
  const side=plan.porch?.side,width=b.width,depth=b.depth,totalHeight=CITY_FLOOR_HEIGHT-.12;
  const postMaterial=new THREE.MeshLambertMaterial({color:style.trim??0xe1d4bd});
  const railMaterial=new THREE.MeshLambertMaterial({color:style.accent??0x77553d});
  const woodMaterial=new THREE.MeshLambertMaterial({color:style.wall??0xe6d3b3});
  if(side==='all'){
    const step=1.5;
    for(let level=0;level<(b.floors||1);level++){
      const floorY=level*CITY_FLOOR_HEIGHT;
      for(let x=.1;x<width-.05;x+=step){
        const isEntry=plan.entrySide==='front'&&Math.abs(x-width/2)<.62;
        if(!isEntry)box(THREE,parent,.11,totalHeight,.11,x,floorY+totalHeight/2,depth-.48,postMaterial);
        const isOtherEntry=plan.entrySide==='back'&&Math.abs(x-width/2)<.62;
        if(!isOtherEntry)box(THREE,parent,.11,totalHeight,.11,x,floorY+totalHeight/2,.48,postMaterial);
      }
      for(let z=.1;z<depth-.05;z+=step){
        const isEntry=plan.entrySide==='left'&&Math.abs(z-depth/2)<.62;
        if(!isEntry)box(THREE,parent,.11,totalHeight,.11,width-.48,floorY+totalHeight/2,z,postMaterial);
        const isOtherEntry=plan.entrySide==='right'&&Math.abs(z-depth/2)<.62;
        if(!isOtherEntry)box(THREE,parent,.11,totalHeight,.11,.48,floorY+totalHeight/2,z,postMaterial);
      }
      sideFrame(THREE,parent,'front',width,depth-1,floorY,totalHeight,railMaterial,postMaterial,width/2,plan.entrySide==='front'&&level===0);
      sideFrame(THREE,parent,'back',width,0,floorY,totalHeight,railMaterial,postMaterial,width/2,plan.entrySide==='back'&&level===0);
      sideFrame(THREE,parent,'left',depth,0,floorY,totalHeight,railMaterial,postMaterial,depth/2,plan.entrySide==='left'&&level===0);
      sideFrame(THREE,parent,'right',depth,width-1,floorY,totalHeight,railMaterial,postMaterial,depth/2,plan.entrySide==='right'&&level===0);
    }
    return;
  }
  const horizontal=side==='front'||side==='back',span=horizontal?width:depth,fixed=side==='front'?depth-1:side==='back'?0:side==='right'?width-1:0;
  for(let level=0;level<(b.floors||1);level++){
    const floorY=level*CITY_FLOOR_HEIGHT;
    sideFrame(THREE,parent,side,span,fixed,floorY,totalHeight,railMaterial,postMaterial,span/2,true);
    if(horizontal){
      const z=fixed+(side==='front'?.48:-.48);
      box(THREE,parent,span+.12,.12,.14,span/2,floorY+totalHeight-.16,z,woodMaterial);
    }else{
      const x=fixed+(side==='right'?.48:-.48);
      box(THREE,parent,.14,.12,span+.12,x,floorY+totalHeight-.16,span/2,woodMaterial);
    }
  }
}

function addBreezewayDetails(THREE,parent,b,style,plan){
  const height=Math.max(1,b.floors||1)*CITY_FLOOR_HEIGHT-.12,trim=new THREE.MeshLambertMaterial({color:style.trim??0xe1d4bd}),wood=new THREE.MeshLambertMaterial({color:style.accent??0x77553d});
  if(plan.alongX){
    const y0=plan.row-.48,y1=plan.row+.48;
    for(const y of [y0,y1])for(let x=.3;x<b.width-.1;x+=1.7)box(THREE,parent,.11,height,.11,x,height/2,y,trim);
    for(const y of [y0,y1])box(THREE,parent,b.width,.13,.14,b.width/2,height-.12,y,wood);
  }else{
    const x0=plan.column-.48,x1=plan.column+.48;
    for(const x of [x0,x1])for(let y=.3;y<b.depth-.1;y+=1.7)box(THREE,parent,.11,height,.11,x,height/2,y,trim);
    for(const x of [x0,x1])box(THREE,parent,.14,.13,b.depth,x,height-.12,b.depth/2,wood);
  }
}

/** Draw posts and open rails around gallery circulation without closing it in. */
export function addGalleryStructuralDetails(THREE,parent,b,style,plan){
  if(!THREE||!parent||!b||!style||!plan)return;
  if(plan.kind==='gallery'||plan.kind==='wraparound_veranda')addGalleryDetails(THREE,parent,b,style,plan);
  else if(plan.kind==='breezeway')addBreezewayDetails(THREE,parent,b,style,plan);
}
