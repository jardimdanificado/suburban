// Local, coarse motion for mishaps and physical reactions. This module never changes city state.
const TAU=Math.PI*2;
export const CITY_EVENT_DYNAMIC_KINDS=new Set([
  'breakdown','braking','pothole','pipe-burst','electrical-fault','construction','demolition','machine-jam',
  'burnt-food','pressure-cooker','sneeze','fright','slip','dizzy','water-exit','breakage','argument','goal',
]);
const clamp=(value,min,max,fallback=min)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;

// Keep physical fragments visible through the same finite bounces used by their poses.
function fallLife(height,up,gravity,restitution,hops,minimum=0){
  const impact=Math.sqrt(up*up+2*gravity*height);
  let duration=(up+impact)/gravity,speed=impact*restitution;
  for(let i=0;i<hops;i++){duration+=2*speed/gravity;speed*=restitution;}
  return Math.max(minimum,duration+.25);
}

function flatShape(THREE,points,depth=.025){
  const shape=new THREE.Shape();shape.moveTo(...points[0]);
  for(const point of points.slice(1))shape.lineTo(...point);
  shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1});
  geometry.translate(0,0,-depth/2);return geometry;
}

export function createCityEventDynamicGeometries(THREE,combine){
  const white=0xffffff,star=[];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=i%2?.055:.15;star.push([Math.cos(a)*r,Math.sin(a)*r]);
  }
  return {
    droplet:new THREE.OctahedronGeometry(.065,0).scale(.75,1.6,.75),
    scuff:new THREE.BoxGeometry(.24,.018,.045),
    jag:flatShape(THREE,[[-.17,-.12],[-.025,.035],[-.085,.035],[.16,.18],[.055,.005],[.12,.005],[-.075,-.13]]),
    'fright-mark':flatShape(THREE,[[-.035,-.12],[-.065,.14],[.065,.14],[.035,-.12]]),
    'orbit-star':flatShape(THREE,star,.04),
    'jam-plate':new THREE.BoxGeometry(.32,.055,.23),
    'pot-body':combine(THREE,[
      [new THREE.CylinderGeometry(.19,.16,.23,6),white],
      ...[-1,1].map(side=>[new THREE.BoxGeometry(.15,.05,.07),white,[side*.22,.045,0]]),
    ]),
    'pot-lid':new THREE.CylinderGeometry(.205,.19,.035,6),
    'pot-valve':combine(THREE,[
      [new THREE.BoxGeometry(.035,.07,.035),white],
      [new THREE.BoxGeometry(.09,.03,.045),white,[0,.045,0]],
    ]),
    'net-patch':combine(THREE,[
      ...[-.24,-.12,0,.12,.24].map(x=>[new THREE.BoxGeometry(.018,.4,.018),white,[x,0,0]]),
      ...[-.2,-.1,0,.1,.2].map(y=>[new THREE.BoxGeometry(.5,.018,.018),white,[0,y,0]]),
    ]),
  };
}

export function emitCityEventDynamicRows(cue,add,base,random){
  if(!CITY_EVENT_DYNAMIC_KINDS.has(cue?.kind))return false;
  const prop=(bucket,i,role,overrides={})=>add(base(bucket,i,{i,role:`dynamic-${role}`,life:1.6,size:1,color:0xffffff,...overrides}));
  const dust=(i,role,overrides={})=>prop(['cooker-steam','sneeze-air','argument-steam'].includes(role)?'steam':'puff',i,role,{life:1.05,color:0xb4a184,...overrides});
  const water=(i,role,overrides={})=>prop('droplet',i,role,{life:1.3,color:0x83adb0,...overrides});
  const intensity=clamp(cue.intensity,.4,2,1),footprint=clamp(cue.footprint,.4,3,.8);
  const halfWidth=Number.isFinite(cue.width)?clamp(cue.width/2,.4,8):footprint;
  const halfDepth=Number.isFinite(cue.depth)?clamp(cue.depth/2,.4,8):footprint;
  const sourceHeight=clamp(cue.sourceHeight,0,8,0);
  switch(cue.kind){
    case 'breakdown':
      if(cue.motorized===false){
        prop('nut',0,'loose-nut',{life:1.65,color:0x89958a,size:.65});
        for(let i=0;i<3;i++)dust(i,'axle-dust',{delay:[0,.12,.65][i],life:.65,size:.55});
      }else for(let i=0;i<6;i++)dust(i,'exhaust',{delay:[0,.1,.26,.75,.86,1.65][i],life:i===5?1.2:.85,size:i===5?1.7:1,y0:.22,side:(random()-.5)*.16,color:i%2?0x827e74:0xa7a18e});
      break;
    case 'braking':
      for(let i=0;i<8;i++)dust(i,'brake-dust',{side:(i-3.5)*.1,speed:.8+random()*.7,life:.8+random()*.4});
      for(let i=0;i<4;i++)prop('stone',i,'rolling-gravel',{delay:.08,life:1.65,size:.2+random()*.15,color:0x8c8778,speed:.5+random()*.5,side:(random()-.5)*.7});
      break;
    case 'pothole':
      for(let i=0;i<12;i++){
        const side=i%2?1:-1;
        if(cue.wet)water(i,'pothole-splash',{delay:(i%3)*.045,side,speed:.6+random()*.6,up:.8+random()*.65,size:.7+random()*.5});
        else dust(i,'pothole-dust',{delay:(i%3)*.045,side,speed:.4+random()*.45,size:.6+random()*.45,life:.8});
      }
      if(cue.wet)prop('droplet',0,'splash-tongue',{life:.65,color:0x7f9e9f});
      break;
    case 'pipe-burst':
      for(let i=0;i<18;i++){
        const up=i<4?1.1+random()*.4:2.3+random()*.6;
        water(i,'pipe-water',{delay:i<4?i*.055:.48+(i-4)*.055,life:fallLife(.16+sourceHeight,up,5.8,.25,1,1.25),up,speed:i<4?.55:.85+random()*.35,side:(random()-.5)*.2,size:i<4?.8:1.1});
      }
      for(let i=0;i<5;i++)prop('foam',i,'water-ring',{delay:.5+i*.16,life:.7,size:.5,color:0xb0c6be});
      break;
    case 'electrical-fault':
      prop('jag',0,'wire-travel',{life:.6,color:0xd9bd68,size:.8});
      for(let i=0;i<5;i++)prop('jag',i,'wire-fall',{delay:.5+i*.035,life:fallLife(sourceHeight+.8,.25,6,.22,1,.85),color:i%2?0xc98e4f:0xe0c979,size:.5+random()*.35,speed:(random()-.5)*.7,side:(random()-.5)*.65});
      break;
    case 'construction':
      for(let i=0;i<12;i++)dust(i,'construction-dust',{delay:i*.055,life:.95,edge:i%4,along:(Math.floor(i/4)-1)*.65,halfWidth,halfDepth});
      for(let i=0;i<4;i++){
        const roof=clamp(cue.roofHeight,.4,12,1.5);
        prop('chip',i,'roof-crumb',{delay:1.15+i*.09,life:fallLife(roof,0,6,.26,2,1.5),size:.35+random()*.2,color:0xaf9773,side:(random()-.5)*halfWidth*1.5,front:halfDepth+.1,roof});
      }
      break;
    case 'demolition':
      for(let i=0;i<10;i++){
        const spread=.5+random()*.4,roof=.35+random()*clamp(cue.roofHeight,.4,12,1.7);
        prop(i%3?'chip':'dirt',i,'demolition-debris',{delay:i*.035,life:fallLife(roof,-.3,5.7,.22,1,1.9),angle:i*TAU/10,roof,radius:footprint*spread,radiusX:halfWidth*spread,radiusZ:halfDepth*spread,size:.7+random()*.6,color:i%2?0xb2936b:0xa19c8d});
      }
      for(let i=0;i<10;i++)dust(i,'demolition-dust',{delay:.25+i*.045,life:1.2,angle:i*TAU/10,speed:.7+random()*.45,size:1.4});
      break;
    case 'machine-jam':
      for(let i=0;i<2;i++)prop('jam-plate',i,'jam-plate',{life:1.3,color:i?0x687d78:0xa5afa0});
      prop('nut',0,'jam-nut',{delay:.75,life:fallLife(sourceHeight+.42,1.3,6,.35,2,1.9),color:0x9da69a});
      for(let i=0;i<3;i++)dust(i,'jam-dust',{delay:.68+i*.07,life:.7,size:.6});
      break;
    case 'burnt-food':
      for(let i=0;i<8;i++)dust(i,'burnt-smoke',{delay:[0,.13,.28,.48,.62,.9,1.1,1.75][i],life:1.35,size:i===7?1.9:1.1,color:i%2?0x69685e:0x8d8875,side:(random()-.5)*.12});
      break;
    case 'pressure-cooker':
      if(cue.showProp!==false){
        prop('pot-body',0,'cooker-body',{life:2.8,color:0x87988f});
        prop('pot-lid',0,'cooker-lid',{life:2.8,color:0xb9c2af});
        prop('pot-valve',0,'cooker-valve',{life:2.8,color:0x536862});
      }
      for(let i=0;i<7;i++)dust(i,'cooker-steam',{delay:[.12,.28,.46,.9,1.08,1.65,2.2][i],life:.55,color:0xd6ddc9,size:i===6?1.5:.8,side:i%2?1:-1});
      break;
    case 'sneeze':
      for(let i=0;i<11;i++)water(i,'sneeze-drop',{delay:i%3*.025,life:.65+random()*.4,size:.35+random()*.45,speed:1+random()*.8,side:(random()-.5)*.6,up:(random()-.5)*.55,color:0xb2c7ac});
      for(let i=0;i<3;i++)dust(i,'sneeze-air',{life:.35,delay:i*.035,size:.7,color:0xcdd0b6,side:i-1});
      break;
    case 'fright':
      for(let i=0;i<5;i++)prop('fright-mark',i,'fright',{delay:i===4?.28:0,life:.7,angle:Math.PI*(.1+i*.2),color:0xddc383});
      break;
    case 'slip':
      for(let i=0;i<6;i++)prop('scuff',i,'slip-scuff',{delay:i*.055,life:.7,side:i%2?.1:-.1,color:0x9a8668});
      for(let i=0;i<6;i++)dust(i,'slip-impact',{delay:.35,life:.7,angle:i*TAU/6,size:1.1});
      break;
    case 'dizzy':
      for(let i=0;i<3;i++)prop('orbit-star',i,'dizzy',{delay:i*.06,life:2.4+i*.18,angle:i*TAU/3,color:[0xc4ab65,0xb4bb86,0xb18c67][i],size:.85});
      break;
    case 'water-exit':
      for(let i=0;i<6;i++)water(i,'water-trail',{delay:i*.09,life:1.15,side:(i%2?1:-1)*(.1+random()*.1),up:.2+random()*.25,size:.7+random()*.4});
      for(let i=0;i<9;i++){
        const up=.8+random()*.6;
        water(i,'water-shake',{delay:.7+i%3*.035,life:fallLife(.65,up,6,.22,1,1.05),angle:-Math.PI/2+i*Math.PI/8,speed:.7+random()*.5,up,size:.65+random()*.4});
      }
      break;
    case 'breakage':
      for(let i=0;i<9;i++)prop('chip',i,'broken-shard',{life:i===8?2.55:1.75,size:.6+random()*.65,color:i%3?0xb6aa8d:0xb68365,speed:.45+random()*.75,side:(random()-.5)*.9,up:i===8?2.1:1+random()*.65,late:i===8});
      for(let i=0;i<4;i++)dust(i,'break-dust',{life:.6,angle:i*Math.PI/2,size:.6});
      break;
    case 'argument':
      for(let i=0;i<Math.round(4+intensity*2);i++)dust(i,'argument-steam',{delay:i*.16,life:.65,size:.65+intensity*.25,color:i%2?0xb8ac8d:0xc1b69b,side:i%2?1:-1,intensity});
      break;
    case 'goal':
      for(let i=0;i<9;i++)dust(i,'goal-dust',{delay:i*.025,life:.75,angle:-Math.PI/2+i*Math.PI/8,size:.75});
      if(cue.showProp!==false)prop('net-patch',0,'goal-net',{delay:.18,life:1.2,color:0xd5cbb0});
      for(let i=0;i<3;i++)prop('scuff',i,'goal-streak',{delay:i*.035,life:.35,color:0xcbba8e});
      break;
  }
  return true;
}

// One fall followed by a small, fixed number of bounces; never a persistent physics body.
function bounce(t,height,up,gravity=6,restitution=.35,hops=2){
  const impact=Math.sqrt(up*up+2*gravity*height),first=(up+impact)/gravity;
  if(t<first)return {h:Math.max(0,height+up*t-gravity*t*t/2),travel:t,landed:false};
  let local=t-first,elapsed=first,speed=impact*restitution;
  for(let i=0;i<hops;i++){
    const duration=2*speed/gravity;
    if(local<duration)return {h:Math.max(0,speed*local-gravity*local*local/2),travel:elapsed+local*.4**(i+1),landed:false};
    local-=duration;elapsed+=duration*.4**(i+1);speed*=restitution;
  }
  return {h:0,travel:elapsed+Math.min(local,.35)*.08,landed:true};
}

export function sampleCityEventDynamicRow(effect,row,t){
  if(!CITY_EVENT_DYNAMIC_KINDS.has(effect?.kind)||!Number.isFinite(t))return null;
  t=Math.max(0,t);
  const i=row.i??0,q=clamp(t/row.life,0,1),phase=row.phase??0,sourceHeight=clamp(effect.sourceHeight,0,8,0);
  let x=0,y=.08,z=0,rx=0,ry=0,rz=0,s=1,sx=1,sy=1,sz=1,billboard=false;
  switch(row.role){
    case 'dynamic-loose-nut':{
      const hop=bounce(t,.18,.55,6,.3,2);x=-.15-hop.travel*.32;y=.11+hop.h;rz=-t*8;ry=Math.PI/2;break;}
    case 'dynamic-axle-dust':
      x=-.15-t*.18;z=(i-1)*(.04+t*.1);y=.06;sy=.4;s=q>.65?.5:1;break;
    case 'dynamic-exhaust':
      x=-.2-t*.48;z=row.side+Math.sin(t*5+phase)*.06;y=row.y0+t*.25;
      s=q<.25?.75:q<.65?1.25:.65;rx=Math.floor(t*5)*.5;sy=.8;break;
    case 'dynamic-brake-dust':
      x=-.1-row.speed*(t-t*t*.23);z=row.side*(1+t*2.2);y=.06+t*.06;
      sx=1.5+t*1.2;sy=.35;sz=1.2;s=q>.7?.6:1;break;
    case 'dynamic-rolling-gravel':{
      const hop=bounce(t,.04,.65,7,.3,2);x=-row.speed*hop.travel;z=row.side*(.3+hop.travel);y=.075+hop.h;
      rx=phase;rz=-t*11;ry=t*3;break;}
    case 'dynamic-pothole-dust':
      x=t*.3;z=row.side*(.08+row.speed*t);y=.06+Math.max(0,t*.35-.45*t*t);
      sx=1.5;sy=.45;s=q<.55?1:1.4;break;
    case 'dynamic-pothole-splash':{
      const hop=bounce(t,.035,row.up,6,.25,1);x=.2*hop.travel;z=row.side*(.05+row.speed*hop.travel);y=.04+hop.h;
      rz=row.side*t*4;sy=hop.landed?.45:1;break;}
    case 'dynamic-splash-tongue':
      x=t*.35;z=.13+t*.45;y=.07+Math.sin(Math.min(t/.55,1)*Math.PI)*.2;
      sx=.75+q*1.5;sy=.35;sz=1+q*3;rz=.2;break;
    case 'dynamic-pipe-water':{
      const hop=bounce(t,.16+sourceHeight,row.up,5.8,.25,1);x=row.speed*hop.travel;z=row.side+Math.sin(i)*.12*hop.travel;y=.035+hop.h;
      rz=-Math.atan2(row.up-5.8*t,row.speed)+Math.PI/2;sy=hop.landed?.45:1;break;}
    case 'dynamic-water-ring':{
      const a=i*TAU/5; x=.8+Math.cos(a)*t*.55;z=Math.sin(a)*t*.55;y=.025;
      sx=1+t*3;sy=1+t*3;sz=.4;s=q>.65?.5:1;rx=-Math.PI/2;rz=-a;break;}
    case 'dynamic-wire-travel':
      x=-.65+t*1.8;y=sourceHeight+.8+Math.round(Math.sin(t*20))*.045;rz=Math.round(t*12)*Math.PI/2;s=.75;break;
    case 'dynamic-wire-fall':{
      const hop=bounce(t,sourceHeight+.8,.25,6,.22,1);x=.4+row.speed*hop.travel;z=row.side*hop.travel;y=.035+hop.h;
      rz=t*8+phase;s=q>.7?.5:1;break;}
    case 'dynamic-construction-dust':{
      const a=row.edge*Math.PI/2,away=.1+t*.4,perpendicular=row.edge%2?row.halfDepth:row.halfWidth,along=row.along*(row.edge%2?row.halfWidth:row.halfDepth);
      x=Math.cos(a)*(perpendicular+away)-Math.sin(a)*along;z=Math.sin(a)*(perpendicular+away)+Math.cos(a)*along;
      y=.055+t*.08;sx=1.6;sy=.35;sz=1.2;s=q<.6?1.2:.6;break;}
    case 'dynamic-roof-crumb':{
      const hop=bounce(t,row.roof,0,6,.26,2);x=row.side+hop.travel*.12;z=row.front+hop.travel*.09;y=.085+hop.h;
      rx=t*3;rz=t*6;break;}
    case 'dynamic-demolition-debris':{
      const hop=bounce(t,row.roof,-.3,5.7,.22,1),inwardX=Math.max(.08,row.radiusX-hop.travel*.7),inwardZ=Math.max(.08,row.radiusZ-hop.travel*.7);
      x=Math.cos(row.angle)*inwardX;z=Math.sin(row.angle)*inwardZ;y=.16+hop.h;
      rx=phase+t*3;rz=t*4;break;}
    case 'dynamic-demolition-dust':
      x=Math.cos(row.angle)*t*row.speed;z=Math.sin(row.angle)*t*row.speed;
      y=.06+(t<.45?0:(t-.45)*.45);sx=1.4+t*.7;sy=t<.45?.35:.7;sz=1.4+t*.7;s=q>.75?.7:1;break;
    case 'dynamic-jam-plate':{
      const knock=t<.18?.035:t<.5?0:t<.67?.08:t<.9?-.06:0;
      x=(i?1:-1)*(.16+knock);y=sourceHeight+.2+i*.08;rz=(i?1:-1)*(t<.18?.18:t<.5?0:t<.9?.35:0);break;}
    case 'dynamic-jam-nut':{
      const hop=bounce(t,sourceHeight+.42,1.3,6,.35,2);x=hop.travel*.65;y=.14+hop.h;rz=-t*11;ry=Math.PI/2;break;}
    case 'dynamic-jam-dust':
      x=(i-1)*(.12+t*.4);y=sourceHeight+.16+t*.2;z=Math.sin(phase)*t*.15;s=q>.6?.5:1;sy=.7;break;
    case 'dynamic-burnt-smoke':
      x=row.side+(t<.45?t*.06:.027+(t-.45)*.34);y=.25+t*.7;z=Math.floor(t*5)%2?.06:-.035;
      rx=Math.floor(t*5)*Math.PI/4;rz=Math.floor(t*4)*Math.PI/6;s=q<.3?.75:q<.7?1.2:1.6;sy=1.2;break;
    case 'dynamic-cooker-body':
      y=.17;rz=t>.7&&t<.9?.06:t>1.6&&t<1.8?-.06:0;break;
    case 'dynamic-cooker-lid':
      y=.31+(Math.floor(t*12)%4===0?.025:0);rz=Math.floor(t*12)%5===0?.1:0;break;
    case 'dynamic-cooker-valve':
      y=.38+(Math.floor(t*12)%3===0?.025:0);rz=Math.floor(t*12)%2?.3:-.3;break;
    case 'dynamic-cooker-steam':
      x=row.side*(.06+t*1.05);y=.4+t*.15;z=Math.floor(t*10)%2?.025:-.025;
      sx=1.5;sy=.5;sz=.7;s=q<.65?1:.5;break;
    case 'dynamic-sneeze-drop':
      x=.15+row.speed*t;z=row.side*t;y=Math.max(.04,.9+row.up*t-(row.size>.65?1.2:.4)*t*t);
      rz=-.6;sy=row.size>.65?1.3:.65;s=q>.75?.6:1;break;
    case 'dynamic-sneeze-air':
      x=.2+t*1.8;z=row.side*t*.35;y=.9;sy=.45;s=q>.65?.4:1;break;
    case 'dynamic-fright':{
      const outward=.17+Math.min(t,.22)*1.7;
      x=Math.cos(row.angle)*outward;y=.95+Math.sin(row.angle)*outward-Math.max(0,t-.22)**2*2.7;
      z=.08;rz=row.angle-Math.PI/2;billboard=true;break;}
    case 'dynamic-slip-scuff':
      x=-.35+i*.1;z=row.side+Math.sin(i*.35)*.18;y=.025;ry=-i*.2;s=q>.7?.5:1;break;
    case 'dynamic-slip-impact':
      x=.3+Math.cos(row.angle)*t*.65;z=Math.sin(row.angle)*t*.65;y=.05;
      sx=1.3+t;sy=.3;sz=1.3+t;s=q>.7?.55:1;break;
    case 'dynamic-dizzy':{
      const dropAt=1.5+i*.2,orbit=Math.min(t,dropAt),a=row.angle+orbit*5-orbit*orbit*.9;
      x=Math.cos(a)*(.31+i*.035);z=Math.sin(a)*(.2+i*.025);
      y=1.2+i*.08+Math.sin(a*2)*.045-Math.max(0,t-dropAt)**2*2.3; y=Math.max(.15,y);
      rz=phase+t*2;billboard=true;break;}
    case 'dynamic-water-trail':{
      const hop=bounce(t,.3,.1+row.up,6,.22,1);x=-i*.09;z=row.side;y=.025+hop.h;sy=hop.landed?.45:1;break;}
    case 'dynamic-water-shake':{
      const hop=bounce(t,.65,row.up,6,.22,1);x=Math.cos(row.angle)*row.speed*hop.travel;z=Math.sin(row.angle)*row.speed*hop.travel;y=.025+hop.h;
      rz=row.angle+t*3;sy=hop.landed?.5:1;break;}
    case 'dynamic-broken-shard':{
      const hop=bounce(t,.08,row.up,6,row.late?.5:.32,3);x=row.speed*hop.travel;z=row.side*hop.travel;y=.16+hop.h;
      rx=phase+hop.travel*7;ry=hop.travel*5;rz=hop.travel*9;break;}
    case 'dynamic-break-dust':
      x=Math.cos(row.angle)*t*.4;z=Math.sin(row.angle)*t*.4;y=.045+t*.06;
      sx=1.4;sy=.4;s=q>.6?.6:1;break;
    case 'dynamic-argument-steam':
      x=row.side*(.16+t*.32*row.intensity);z=Math.floor(t*8)%2?.05:-.05;
      y=1.05+Math.min(t,.2)*.65+Math.max(0,t-.2)*.1;s=q>.6?.5:1;sy=.7;rx=Math.floor(t*8)*.5;break;
    case 'dynamic-goal-dust':
      x=.12+Math.cos(row.angle)*(.12+t*.65);z=Math.sin(row.angle)*(.12+t*.65);y=.04+t*.045;
      sx=1.3;sy=.3;sz=.9;ry=-row.angle;s=q>.65?.55:1;break;
    case 'dynamic-goal-net':{
      const recoil=t<.18?Math.sin(t*Math.PI/.18)*.13:t<.34?-.035*Math.sin((t-.18)*Math.PI/.16):t<.55?.065*Math.sin((t-.34)*Math.PI/.21):0;
      x=.85+recoil;y=.45;ry=Math.PI/2;rz=recoil*.3;sx=1+Math.abs(recoil);break;}
    case 'dynamic-goal-streak':
      x=.1+t*1.4;z=(i-1)*.08;y=.09+i*.04;sx=1.4;sy=.6;s=q>.65?.5:1;break;
    default:return null;
  }
  const direction=effect.direction,dx=Number.isFinite(direction?.x)?direction.x:1,dz=Number.isFinite(direction?.y)?direction.y:0;
  const length=Math.hypot(dx,dz),fx=length>1e-6?dx/length:1,fz=length>1e-6?dz/length:0;
  if(effect.kind==='burnt-food'||effect.kind==='pressure-cooker')y+=sourceHeight;
  // A circular ripple already lies in the ground plane; Euler yaw would tip it upright.
  return {x:fx*x-fz*z,y,z:fz*x+fx*z,rx,ry:billboard||row.role==='dynamic-water-ring'?ry:ry-Math.atan2(fz,fx),rz,s,sx,sy,sz,billboard};
}
