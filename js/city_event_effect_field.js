// Short, local celebrations. Geometry and animation live outside simulation state.
import {createCityEventPolishGeometries,cityEventTextLayout} from './city_event_effect_geometry.js?v=event-scene-2';
import {CITY_EVENT_DYNAMIC_KINDS,createCityEventDynamicGeometries,emitCityEventDynamicRows,sampleCityEventDynamicRow} from './city_event_effect_dynamics.js?v=event-scene-2';

const CAPACITY=512,MAX_EFFECTS=24,TAU=Math.PI*2,ANIMATION_FPS=12,GRID=32,TURN=Math.PI/6;
const PALETTE=[0xe2b34f,0xc7665b,0x649f84,0x668eaf,0xab7898,0xd68a4c];
const POLISH_KINDS=new Set(['harvest','baking','delivery','repair','gardening','laundry','cleaning','recycling','art','research','combat','damage','friendship','love','poop','sleep']);
const KINDS=new Set(['fireworks','coins','confetti','streamers','feast','music',...POLISH_KINDS,...CITY_EVENT_DYNAMIC_KINDS]);
const ROUTINE_KINDS=new Set(['coins','music','baking','delivery','gardening','laundry','cleaning','recycling','sleep','pressure-cooker']);
const CROPS={
  maca:['produce',0xba5e4c],goiaba:['produce',0xa6b75b],laranja:['produce',0xd28b43],tomate:['produce',0xc66751],
  cebola:['produce',0xd8bb83],mandioca:['root',0x9e7651],batata:['root',0xb59164],banana:['root',0xdbb94d],
  milho:['grain',0xe0b954],trigo:['grain',0xc8ad65],arroz:['grain',0xe2d9bb],cevada:['grain',0xc8ad65],cana:['grain',0x91a265],
  feijao:['beans',0x9b6d51],coentro:['greens',0x699456],couve:['greens',0x699456],alface:['greens',0x7fa25c],
};
const snap=value=>Math.round(value*GRID)/GRID,turn=value=>Math.round(value/TURN)*TURN;

function randomFor(seed){
  let value=2166136261;
  for(const char of String(seed??0))value=Math.imul(value^char.charCodeAt(0),16777619);
  return ()=>{value+=0x6d2b79f5;let n=value;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61);return ((n^n>>>14)>>>0)/4294967296;};
}

function combine(THREE,parts){
  const positions=[],normals=[],colors=[],color=new THREE.Color();
  for(const [source,tint,position=[0,0,0],rotation=[0,0,0],scale=[1,1,1]] of parts){
    const geometry=source.index?source.toNonIndexed():source;
    if(geometry!==source)source.dispose();
    geometry.scale(...scale);geometry.rotateX(rotation[0]);geometry.rotateY(rotation[1]);geometry.rotateZ(rotation[2]);geometry.translate(...position);
    const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal');color.setHex(tint);
    for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(color.r,color.g,color.b);}
    geometry.dispose();
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  result.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return result;
}

function ribbonGeometry(THREE){
  const positions=[],indices=[],segments=12;
  for(let i=0;i<=segments;i++){
    const t=i/segments,a=t*TAU*2;
    for(const side of [-1,1]){const r=.065+side*.018;positions.push(Math.cos(a)*r,t*.56-.28,Math.sin(a)*r);}
    if(i<segments){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function noteGeometry(THREE){
  const shape=new THREE.Shape();
  shape.moveTo(.025,.045);shape.lineTo(.025,.53);shape.lineTo(.095,.53);
  shape.lineTo(.095,.46);shape.lineTo(.26,.4);shape.lineTo(.26,.3);shape.lineTo(.095,.37);shape.lineTo(.095,-.04);
  shape.lineTo(.015,-.12);shape.lineTo(-.12,-.12);shape.lineTo(-.17,-.065);shape.lineTo(-.17,.025);shape.lineTo(-.11,.085);shape.lineTo(-.025,.085);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false,curveSegments:1});geometry.translate(-.03,-.2,-.0175);return geometry;
}

function starGeometry(THREE){
  return combine(THREE,[
    [new THREE.BoxGeometry(.055,.18,.035),0xffffff],
    [new THREE.BoxGeometry(.18,.055,.035),0xffffff],
  ]);
}

export function createCityEventEffectField(THREE,parent,decorate){
  const group=new THREE.Group();group.name='city-event-effects';parent.add(group);
  const lit=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,flatShading:true});
  const detailed=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:true});
  const atmosphere=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:true,transparent:true,opacity:.58,depthWrite:false,side:THREE.DoubleSide});
  const luminous=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false});
  const lettering=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false,vertexColors:true});
  const geometries={
    coin:combine(THREE,[
      [new THREE.CylinderGeometry(.145,.145,.035,6),0xd4a23e,[0,0,0],[Math.PI/2,0,0]],
      [new THREE.BoxGeometry(.035,.14,.048),0xf3d47b],
    ]),
    paper:new THREE.PlaneGeometry(.095,.145),
    ribbon:ribbonGeometry(THREE),
    note:noteGeometry(THREE),
    spark:starGeometry(THREE),
    rocket:new THREE.ConeGeometry(.075,.28,4),
    ...createCityEventPolishGeometries(THREE,combine),
    ...createCityEventDynamicGeometries(THREE,combine),
  };
  const batches={};
  for(const [name,geometry]of Object.entries(geometries)){
    const material=name==='puff'||name==='steam'?atmosphere:name.startsWith('glyph-')?lettering:name==='spark'||name==='rocket'||name==='slash'?luminous:geometry.getAttribute('color')?detailed:lit;
    const mesh=new THREE.InstancedMesh(geometry,material,CAPACITY);mesh.name=`event-${name}`;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=material!==luminous&&material!==lettering;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);batches[name]=mesh;
  }
  decorate?.(group);
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),localRotation=new THREE.Quaternion(),scale=new THREE.Vector3(),rotation=new THREE.Euler(),color=new THREE.Color(),billboardOffset=new THREE.Vector3();
  const effects=[];let disposed=false,particles=0,lastCamera=null;

  function emit(cue){
    if(disposed||!cue||!KINDS.has(cue.kind)||![cue.x,cue.y,cue.z].every(Number.isFinite))return false;
    if(cue.kind==='coins'||cue.kind==='delivery')return false;
    if(cue.kind==='damage'&&(!Number.isFinite(cue.amount)||cue.amount<=0))return false;
    // Routine commerce and leisure leave room for less frequent celebrations.
    if(cue.kind==='coins'&&effects.filter(effect=>effect.kind==='coins').length>=3||cue.kind==='music'&&effects.filter(effect=>effect.kind==='music').length>=2)return false;
    if(ROUTINE_KINDS.has(cue.kind)&&!cue.milestone&&effects.filter(effect=>ROUTINE_KINDS.has(effect.kind)).length>=16)return false;
    if(cue.kind==='sleep'&&effects.filter(effect=>effect.kind==='sleep').length>=4)return false;
    const counts={fireworks:38,coins:5,confetti:24,streamers:8,music:6},count=counts[cue.kind];
    const random=randomFor(cue.seed),rows=[],effect={...cue,age:0,life:0,rows};
    const add=row=>{rows.push(row);effect.life=Math.max(effect.life,row.delay+row.life);};
    const base=(bucket,index,overrides={})=>({bucket,delay:0,life:3,color:PALETTE[index%PALETTE.length],phase:random()*TAU,size:.75+Math.floor(random()*3)*.25,spin:(random()-.5)*8,...overrides});
    if(cue.kind==='feast'){
      // A small row of cloth tabs opens over the actual counter; no airborne meals.
      for(let i=0;i<5;i++)add(base('paper',i,{role:'market-opening',i,delay:i*.07,life:1.2,size:1.25,color:PALETTE[i%PALETTE.length]}));
    }else if(cue.kind==='fireworks'){
      const launch=1.05,height=.16+5.8*launch-1.4*launch*launch;
      const partyColor=Number.isInteger(cue.color)&&cue.color>=0&&cue.color<=0xffffff?cue.color:null;
      add(base('rocket',0,{role:'rocket',life:launch,color:partyColor??0xe9c35e}));
      for(let i=0;i<5;i++)add(base('spark',i,{role:'trail',delay:i*.17,life:.38,size:.75,color:partyColor??(i%2?0xd68a4c:0xf0d58d)}));
      const shellColor=Math.floor(random()*PALETTE.length);
      for(let i=0;i<32;i++){
        const a=random()*TAU,vertical=random()*2-1,r=Math.sqrt(1-vertical*vertical),speed=1.4+random()*1.45;
        add(base('spark',shellColor+(i%3===0?1:0),{delay:launch,life:1.7+random()*1.3,h:height,vx:Math.cos(a)*r*speed,vy:vertical*speed,vz:Math.sin(a)*r*speed,size:1+Math.floor(random()*3)*.25,role:'burst',color:partyColor??PALETTE[(shellColor+(i%3===0?1:0))%PALETTE.length]}));
      }
    }else if(CITY_EVENT_DYNAMIC_KINDS.has(cue.kind)){
      emitCityEventDynamicRows(cue,add,base,random);
    }else if(POLISH_KINDS.has(cue.kind)){
      const prop=(bucket,i,overrides={})=>base(bucket,i,{i,life:2.4,size:1,color:0xffffff,...overrides});
      const puff=(i,overrides={})=>add(prop('puff',i,{role:'puff',life:.7,delay:i*.08,color:0xb6aa91,...overrides}));
      if(cue.kind==='harvest'){
        add(prop('basket',0,{role:'basket',life:2.8}));
        const [bucket,cropColor]=CROPS[cue.crop]??['produce',0xd2a25b];
        for(let i=0;i<(cue.milestone?6:4);i++)add(prop(bucket,i,{role:'harvest',delay:i===3?.8:i*.13,life:2,color:cropColor}));
      }else if(cue.kind==='baking'){
        add(prop('bread',0,{role:'bread',life:2.7}));
        for(let i=0;i<6;i++)add(prop('steam',i,{role:'vapor',delay:[0,.14,.28,.7,.85,1.5][i],size:i===5?1.35:1,color:0xe5e5cf,life:.95}));
      }else if(cue.kind==='delivery'){
        for(let i=0;i<3;i++)add(prop('crate',i,{role:'delivery',delay:i*.1,life:2.3}));
        for(let i=0;i<4;i++)puff(i,{delay:.55+i*.07});
      }else if(cue.kind==='repair'){
        add(prop('nut',0,{role:'repair',color:0x8c9690,life:2}));
        for(let i=0;i<3;i++)add(prop('spark',i,{role:'impact',delay:1.05+i*.04,life:.35,color:0xe6c775,size:1.3}));
      }else if(cue.kind==='gardening'){
        for(let i=0;i<8;i++)add(prop('leaf',i,{role:'gardening',delay:i*.06,color:i%2?0x699756:0x91ab68,life:i===7?2.8:1.8}));
        for(let i=0;i<3;i++)puff(i,{delay:.2,color:0xa38a64});
      }else if(cue.kind==='laundry'){
        for(let i=0;i<6;i++)add(prop('foam',i,{role:'laundry',delay:i*.17,life:i===5?1.5:.85,color:i%2?0xb8d5cf:0xe7e4cb,billboard:true}));
      }else if(cue.kind==='cleaning'){
        for(let i=0;i<6;i++)add(prop('chip',i,{role:'cleaning',delay:i*.035,life:.85,size:.4+i%3*.1,color:i%2?0x8c7655:0xb19a75}));
        for(let i=0;i<3;i++)puff(i,{delay:.5+i*.06,life:.45,size:.6,color:0xb5a587});
      }else if(cue.kind==='recycling'){
        for(let i=0;i<3;i++)add(prop('dirt',i,{role:'press',life:.95,color:[0x8b9871,0xa58c69,0x998e82][i]}));
        add(prop('stone',0,{role:'recycled',delay:.95,life:1.5,color:0xa5a493}));
        for(let i=0;i<3;i++)puff(i,{delay:.95+i*.07,color:0xaaa58c});
      }else if(cue.kind==='art'){
        for(let i=0;i<7;i++)add(prop(cue.variant==='sculpture'?'chip':'paint',i,{role:cue.variant==='sculpture'?'art-chip':'art-paint',delay:i===6?.75:i*.06,color:cue.variant==='sculpture'?0xc39b76:PALETTE[i%PALETTE.length],life:1.7}));
      }else if(cue.kind==='research'){
        for(let i=0;i<5;i++)add(prop('report',i,{role:'research',delay:i===4?.65:i*.07,life:2.2}));
      }else if(cue.kind==='combat'){
        add(prop('slash',0,{role:'slash',life:.35,color:0xe5ce9a,size:1.5}));
        for(let i=0;i<5;i++)add(prop('spark',i,{role:'impact',life:.45,color:i%2?0xd79b5d:0xe4c976,size:1.1}));
        for(let i=0;i<3;i++)puff(i,{delay:0,life:.4,color:0xb4a287});
      }else if(cue.kind==='damage'){
        const text=`-${Math.round(cue.amount*10)/10}`;
        for(const [i,{char,offset}]of cityEventTextLayout(text,1.45).entries())if(geometries[`glyph-${char}`])add(prop(`glyph-${char}`,i,{role:'damage',life:1.3,offset,billboard:true,color:0xefb079,size:1.45}));
      }else if(cue.kind==='friendship'){
        add(prop('buddy',0,{role:'friendship',life:1.6,billboard:true}));
        for(let i=0;i<3;i++)add(prop('spark',i,{role:'friend-spark',delay:.3+i*.1,life:.8,color:0xd8bc6e}));
      }else if(cue.kind==='love'){
        for(let i=0;i<2;i++)add(prop('heart',i,{role:'love',life:2,color:i?0xcc827c:0xc16c68,billboard:true}));
      }else if(cue.kind==='poop'){
        for(let i=0;i<3;i++)add(prop('stink',i,{role:'stink',delay:i*.22,life:1.7,color:0x8a8e58,billboard:true}));
        for(let i=0;i<3;i++)puff(i,{delay:0,life:.5,color:0x9a8057});
      }else if(cue.kind==='sleep'){
        for(let i=0;i<3;i++)add(prop(i===1?'glyph-z':'glyph-Z',i,{role:'sleep',delay:i*.6,life:1.8,color:0xd2d9c8,size:.8+i*.22,billboard:true}));
      }
      if(cue.milestone&&['harvest','delivery','art'].includes(cue.kind))for(let i=0;i<4;i++)add(prop('spark',i,{role:'milestone',delay:1.6+i*.12,life:.9,color:0xe0bd69}));
    }else{
      const bucket={coins:'coin',confetti:'paper',streamers:'ribbon',music:'note'}[cue.kind];
      for(let i=0;i<count;i++){
        const a=i*TAU/count+random()*.6,speed=cue.kind==='confetti'?.6+random()*1.35:cue.kind==='streamers'?.7+random()*.8:.25+random()*.55;
        add(base(bucket,i,{delay:cue.kind==='music'?i*.16:cue.kind==='coins'?i*.065:random()*.12,life:cue.kind==='music'?2.7:cue.kind==='streamers'?3.7:cue.kind==='confetti'?3.9:3.1,vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:cue.kind==='confetti'?3+random()*1.8:cue.kind==='streamers'?3+random()*1.1:2.6+random()*.8,color:bucket==='coin'?0xffffff:PALETTE[i%PALETTE.length]}));
      }
    }
    if(!rows.length)return false;
    // Impact feedback may replace older decoration when a busy street fills the budget.
    if(cue.kind==='combat'||cue.kind==='damage')while(effects.length>=MAX_EFFECTS||particles+rows.length>CAPACITY){
      let index=effects.findIndex(effect=>ROUTINE_KINDS.has(effect.kind));
      if(index<0)index=effects.findIndex(effect=>effect.kind!=='combat'&&effect.kind!=='damage');
      if(index<0)break;
      particles-=effects[index].rows.length;effects.splice(index,1);
    }
    if(effects.length>=MAX_EFFECTS||particles+rows.length>CAPACITY)return false;
    effects.push(effect);particles+=rows.length;return true;
  }

  function draw(effect,row,camera){
    // Sample this effect at twelve poses per second; the scene keeps its own frame rate.
    const t=Math.floor((effect.age+1e-8)*ANIMATION_FPS)/ANIMATION_FPS-row.delay;if(t<0||t>=row.life)return;
    const stage=t<1/ANIMATION_FPS||row.life-t<.25?.5:1,phase=row.phase;
    let x=effect.x,y=effect.y+.18,z=effect.z,s=row.size*stage,rx=phase,ry=phase,rz=phase,sx=1,sy=1,sz=1,billboardX=0,billboard=row.billboard===true;
    if(row.role==='market-opening'){
      const open=Math.min(1,t/.45),side=row.i-2,settle=Math.max(0,1-(t-.45)/.75);
      billboardX=side*(.055+open*.12);y=effect.y+(Number.isFinite(effect.sourceHeight)?Math.max(0,Math.min(8,effect.sourceHeight)):.85)+.06+Math.sin(open*Math.PI)*.25+settle*.06;
      z+=Math.abs(side)*.025;rx=0;ry=0;rz=-side*.2*open;s*=Math.min(1,Math.max(.15,(row.life-t)*3));billboard=true;
    }else if(row.role==='rocket'||row.role==='trail'){
      const time=row.role==='trail'?row.delay:Math.min(t,1.05);
      y+=5.8*time-1.4*time*time;x+=Math.sin(time*5)*.06;
      if(row.role==='trail'){y-=t*.6;s*=t>row.life*.5?.5:1;}else{rx=0;ry=0;rz=.08*Math.cos(t*5);}
    }else if(row.role==='burst'){
      x+=row.vx*t;y+=row.h+row.vy*t-.72*t*t;z+=row.vz*t;
      rx+=t*row.spin;ry+=t*row.spin*.5;rz+=t;
    }else if(CITY_EVENT_DYNAMIC_KINDS.has(effect.kind)){
      const pose=sampleCityEventDynamicRow(effect,row,t);
      if(!pose)return;
      x=effect.x+(pose.x??0);y=effect.y+(pose.y??0);z=effect.z+(pose.z??0);
      rx=pose.rx??0;ry=pose.ry??0;rz=pose.rz??0;s*=pose.s??1;
      sx=pose.sx??1;sy=pose.sy??1;sz=pose.sz??1;billboard=pose.billboard??billboard;
    }else if(POLISH_KINDS.has(effect.kind)){
      const i=row.i??0,q=t/row.life,angle=phase+i*1.7,sourceHeight=Number.isFinite(effect.sourceHeight)?Math.max(0,Math.min(8,effect.sourceHeight)):0;
      rx=0;ry=0;rz=0;
      if(row.role==='basket'){
        y=effect.y+.16;rz=t<1.4?Math.sin(t*13)*.3:0;
      }else if(row.role==='harvest'){
        const travel=Math.min(1,t/.75),start=-.8+(i%3)*.15;
        x+=start*(1-travel);z+=(i%2?.12:-.12)*(1-travel);
        y=effect.y+.18+Math.sin(travel*Math.PI)*.85;
        if(i===3&&t>=.75&&t<1.2){const rim=(t-.75)/.45;x+=.27*(1-rim);y+=Math.sin(rim*Math.PI)*.28;}
        rx=t*3;rz=t*4;
      }else if(row.role==='bread'){
        y=effect.y+sourceHeight+.15+(t<.5?Math.sin(t*Math.PI*2)*.15:0);rz=t<.7?Math.sin(t*12)*.3:0;
      }else if(row.role==='vapor'){
        x+=Math.sin(phase+t*2)*t*.16;y=effect.y+sourceHeight+.32+t*.65;z+=Math.cos(phase)*t*.1;
        s*=(q<.3?.7:q<.7?1.2:Math.max(.15,(1-q)*3));ry=phase+t*.5;
      }else if(row.role==='delivery'){
        const fall=Math.max(0,1-t/.55),settle=Math.max(0,1-(t-.55)/.65);
        x+=(i-1)*.055+(i===2?.15*settle:0);y=effect.y+.17+i*.33+fall*fall*.6;
        if(t>=.55&&t<.85)y+=Math.abs(Math.sin((t-.55)*Math.PI/.3))*.09;
        rz=(i===2?.65:i===1?-.3:0)*settle;ry=i%2?.2:0;
      }else if(row.role==='repair'){
        const seat=Math.min(1,t/1.05);y=effect.y+.12+(1-seat)*.6;rx=Math.PI/2;
        rz=t<.75?t*10:t<1.05?7.5-(t-.75)*4:0;
      }else if(row.role==='gardening'){
        const radius=.25+.3*Math.sin(q*Math.PI);x+=Math.cos(angle+t*4)*radius;z+=Math.sin(angle+t*4)*radius;
        y=effect.y+.08+Math.sin(q*Math.PI)*.8;rx=phase+t*3;ry=angle+t*2;rz=t*4;
      }else if(row.role==='laundry'){
        x+=Math.cos(angle)*(.15+t*.1);z+=Math.sin(angle)*.15;y=effect.y+sourceHeight+.2+t*.48;
        const growth=i===5?(q<.45?1+q*3:q<.8?2.5:.5):q<.7?1.25:.5;
        s*=growth;rz=Math.sin(phase+t*2)*.15;
      }else if(row.role==='cleaning'){
        const sweep=Math.min(1,t/.65),reach=1-sweep;
        x+=(i%3-1)*.22*reach+sweep*.25;z+=(i<3?-.2:.2)*reach;
        y=effect.y+.045+Math.sin(sweep*Math.PI)*.055;rx=phase;rz=-sweep*2;s*=Math.max(.15,reach);sy=.4;
      }else if(row.role==='press'){
        const jolt=Math.min(2,Math.floor(t/.3));x+=(i-1)*(.24-jolt*.07);y=effect.y+sourceHeight+.09+i*.08;
        sx=1+jolt*.25;sy=1-jolt*.25;rz=(i-1)*.15;
      }else if(row.role==='recycled'){
        const hop=Math.min(t,.9);x+=hop*.35;y=effect.y+.18+Math.max(0,sourceHeight+1.4*t-2.4*t*t);ry=hop*3;rz=t<.9?t*2:0;
      }else if(row.role==='art-chip'){
        x+=Math.cos(angle)*(.12+t*.5);z+=Math.sin(angle)*(.12+t*.5);y=effect.y+.08+Math.max(0,.5+t*.7-t*t);
        rx=phase+t*5;ry=t*3;rz=t*4;
      }else if(row.role==='art-paint'){
        const splash=Math.min(t/.5,1);x+=Math.cos(angle)*splash*.48;z+=Math.sin(angle)*splash*.48;
        y=effect.y+.04+Math.max(0,.35*(1-splash));rx=-Math.PI/2;rz=phase;sx=q<.45?1:1.5;sy=.75;
      }else if(row.role==='research'){
        const open=Math.min(t/.55,1),close=Math.max(0,Math.min((t-1.05)/.65,1)),fan=open*(1-close);
        x+=(i-2)*.16*fan;y=effect.y+sourceHeight+.12+i*.025+Math.sin(Math.min(t/1.7,1)*Math.PI)*.55;
        z+=Math.sin(i)*.1*fan;rx=-Math.PI/2*close;ry=(i-2)*.2*fan;rz=(i-2)*.35*fan+(i===4?Math.sin(t*9)*.25*(1-close):0);
      }else if(row.role==='slash'){
        y=effect.y+.85;x+=-.3+q*.6;rz=-.5+q;billboard=true;
      }else if(row.role==='impact'){
        const radius=.08+t*.85;x+=Math.cos(angle)*radius;z+=Math.sin(angle)*radius;
        y=effect.y+(effect.kind==='combat'?.85:.18)+Math.sin(angle)*radius;rz=angle+t*5;billboard=true;
      }else if(row.role==='damage'){
        y=effect.y+1.2+t*.75;billboardX=row.offset;
      }else if(row.role==='friendship'){
        y=effect.y+1.05+(t<.6?Math.abs(Math.sin(t*Math.PI/.6))*.2:.15*(t-.6));rz=t<.8?Math.sin(t*10)*.3:0;
      }else if(row.role==='friend-spark'){
        x+=Math.cos(angle+t*3)*.35;z+=Math.sin(angle+t*3)*.2;y=effect.y+1.1+t*.3;rz=t*3;billboard=true;
      }else if(row.role==='love'){
        const side=i?1:-1;billboardX=side*(t<.45?.34-t*.55:.095+Math.max(0,t-.7)*.1);
        y=effect.y+1.05+Math.max(0,t-.45)*.5;rz=side*(t<.7?.35*Math.sin(t*9):.15);
      }else if(row.role==='stink'){
        y=effect.y+.28+t*.55;billboardX=Math.sin(t*4+phase)*.1+(i-1)*.12;s*=q<.6?1:1.25;
      }else if(row.role==='sleep'){
        y=effect.y+.45+t*.65;billboardX=Math.sin(t*2+i)*.12;
      }else if(row.role==='milestone'){
        x+=Math.cos(angle)*(.18+t*.4);z+=Math.sin(angle)*(.18+t*.4);y=effect.y+.65+t*.4;rz=t*4;billboard=true;
      }else if(row.role==='puff'){
        x+=Math.cos(angle)*t*.45;z+=Math.sin(angle)*t*.45;y=effect.y+.12+t*.4;
        if(effect.kind==='combat')y+=.55;
        s*=q<.4?1.25:q<.75?1.75:.65;
      }
    }else if(effect.kind==='music'){
      x+=row.vx*t+Math.sin(t*4+phase)*.19;y+=.4+t*.9;z+=row.vz*t;
      rx=.12*Math.sin(t*3+phase);ry=phase*.25+Math.sin(t*2)*.3;rz=Math.sin(t*4+phase)*.45;
    }else if(effect.kind==='confetti'||effect.kind==='streamers'){
      const drift=1-Math.exp(-t*.85);x+=row.vx*drift;y+=row.vy*.64*(1-Math.exp(-t*1.65))-.42*t*t;z+=row.vz*drift;
      y=Math.max(effect.y+.035,y);x+=Math.sin(t*5+phase)*.08;
      rx+=t*row.spin;ry+=t*2;rz+=t*row.spin*.7;
    }else{
      // Two diminishing ballistic hops make coins visibly land.
      const gravity=5.5,first=2*row.vy/gravity,second=first*.35;
      let h;
      if(t<first)h=row.vy*t-gravity*t*t*.5;
      else if(t<first+second){const bounce=t-first;h=row.vy*.35*bounce-gravity*bounce*bounce*.5;}
      else h=0;
      const travel=Math.min(t,first+second);x+=row.vx*travel;z+=row.vz*travel;y=effect.y+.08+h;
      rx=Math.sin(t*5+phase)*.25;ry=phase+t*9;rz=t*1.6;
    }
    if(billboard&&camera?.quaternion){
      billboardOffset.set(billboardX,0,0).applyQuaternion(camera.quaternion);x+=billboardOffset.x;y+=billboardOffset.y;z+=billboardOffset.z;
    }else x+=billboardX;
    const mesh=batches[row.bucket],index=mesh.count++;
    position.set(effect.x+snap(x-effect.x),effect.y+snap(y-effect.y),effect.z+snap(z-effect.z));
    rotation.set(turn(rx),turn(ry),turn(rz));quaternion.setFromEuler(rotation);
    if(billboard&&camera?.quaternion){localRotation.copy(quaternion);quaternion.copy(camera.quaternion).multiply(localRotation);}
    scale.set(s*Math.max(.25,Math.round(sx*4)/4),s*Math.max(.25,Math.round(sy*4)/4),s*Math.max(.25,Math.round(sz*4)/4));
    matrix.compose(position,quaternion,scale);mesh.setMatrixAt(index,matrix);color.setHex(row.color);mesh.setColorAt(index,color);
  }

  function update(dtSeconds,camera=lastCamera){
    if(disposed)return;
    lastCamera=camera;
    if(!effects.length&&!group.visible)return;
    const dt=Number.isFinite(dtSeconds)?Math.max(0,Math.min(.1,dtSeconds)):0;
    for(const mesh of Object.values(batches))mesh.count=0;
    for(let i=effects.length-1;i>=0;i--){
      const effect=effects[i];effect.age+=dt;
      if(effect.age>=effect.life){particles-=effect.rows.length;effects.splice(i,1);continue;}
      for(const row of effect.rows)draw(effect,row,camera);
    }
    for(const mesh of Object.values(batches)){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.visible=mesh.count>0;}
    group.visible=effects.length>0;
  }

  function clearSleepEffects(activeIds){
    if(disposed)return;
    let removed=false;
    for(let i=effects.length-1;i>=0;i--)if(effects[i].kind==='sleep'&&!activeIds?.has(effects[i].citizenId)){
      particles-=effects[i].rows.length;effects.splice(i,1);removed=true;
    }
    if(removed)update(0,lastCamera);
  }

  function clear(){effects.length=0;particles=0;for(const mesh of Object.values(batches)){mesh.count=0;mesh.visible=false;}group.visible=false;}
  function dispose(){if(disposed)return;clear();disposed=true;lastCamera=null;group.removeFromParent();for(const mesh of Object.values(batches)){mesh.dispose();mesh.geometry.dispose();}lit.dispose();detailed.dispose();atmosphere.dispose();luminous.dispose();lettering.dispose();}
  clear();
  return {emit,update,clear,clearSleepEffects,dispose,get activeCount(){return effects.length;},get particleCount(){return particles;}};
}
