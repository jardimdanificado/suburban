// Short, local celebrations. Geometry and animation live outside simulation state.
const CAPACITY=512,MAX_EFFECTS=8,TAU=Math.PI*2,ANIMATION_FPS=12,GRID=32,TURN=Math.PI/6;
const PALETTE=[0xe2b34f,0xc7665b,0x649f84,0x668eaf,0xab7898,0xd68a4c];
const KINDS=new Set(['fireworks','coins','confetti','streamers','feast','music']);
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
  const luminous=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false});
  const geometries={
    coin:combine(THREE,[
      [new THREE.CylinderGeometry(.145,.145,.035,6),0xd4a23e,[0,0,0],[Math.PI/2,0,0]],
      [new THREE.BoxGeometry(.035,.14,.048),0xf3d47b],
    ]),
    paper:new THREE.PlaneGeometry(.095,.145),
    ribbon:ribbonGeometry(THREE),
    plate:combine(THREE,[
      [new THREE.CylinderGeometry(.24,.21,.045,6),0xe9dcb9],
      [new THREE.OctahedronGeometry(.15,0),0xe4c67e,[0,.065,0],[0,0,0],[1,.46,1]],
      [new THREE.BoxGeometry(.16,.08,.1),0xb87942,[-.09,.1,.075],[0,0,.2]],
      [new THREE.OctahedronGeometry(.075,0),0xc35d47,[.1,.07,-.07],[0,0,0],[1,.65,1]],
      [new THREE.BoxGeometry(.11,.025,.07),0x5ca857,[.095,.06,.075],[0,.4,0]],
    ]),
    note:noteGeometry(THREE),
    spark:starGeometry(THREE),
    rocket:new THREE.ConeGeometry(.075,.28,4),
  };
  const batches={};
  for(const [name,geometry]of Object.entries(geometries)){
    const material=name==='spark'||name==='rocket'?luminous:name==='coin'||name==='plate'?detailed:lit;
    const mesh=new THREE.InstancedMesh(geometry,material,CAPACITY);mesh.name=`event-${name}`;mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=material!==luminous;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);batches[name]=mesh;
  }
  decorate?.(group);
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(),rotation=new THREE.Euler(),color=new THREE.Color();
  const effects=[];let disposed=false,particles=0;

  function emit(cue){
    if(disposed||!cue||!KINDS.has(cue.kind)||![cue.x,cue.y,cue.z].every(Number.isFinite)||effects.length>=MAX_EFFECTS)return false;
    // Routine commerce and leisure leave room for less frequent celebrations.
    if(cue.kind==='coins'&&effects.filter(effect=>effect.kind==='coins').length>=3||cue.kind==='music'&&effects.filter(effect=>effect.kind==='music').length>=2)return false;
    const counts={fireworks:38,coins:5,confetti:24,streamers:8,feast:5,music:6},count=counts[cue.kind];
    if(particles+count>CAPACITY)return false;
    const random=randomFor(cue.seed),rows=[],effect={...cue,age:0,life:0,rows};
    const add=row=>{rows.push(row);effect.life=Math.max(effect.life,row.delay+row.life);};
    const base=(bucket,index,overrides={})=>({bucket,delay:0,life:3,color:PALETTE[index%PALETTE.length],phase:random()*TAU,size:.75+Math.floor(random()*3)*.25,spin:(random()-.5)*8,...overrides});
    if(cue.kind==='fireworks'){
      const launch=1.05,height=.16+5.8*launch-1.4*launch*launch;
      add(base('rocket',0,{role:'rocket',life:launch,color:0xe9c35e}));
      for(let i=0;i<5;i++)add(base('spark',i,{role:'trail',delay:i*.17,life:.38,size:.75,color:i%2?0xd68a4c:0xf0d58d}));
      const shellColor=Math.floor(random()*PALETTE.length);
      for(let i=0;i<32;i++){
        const a=random()*TAU,vertical=random()*2-1,r=Math.sqrt(1-vertical*vertical),speed=1.4+random()*1.45;
        add(base('spark',shellColor+(i%3===0?1:0),{delay:launch,life:1.7+random()*1.3,h:height,vx:Math.cos(a)*r*speed,vy:vertical*speed,vz:Math.sin(a)*r*speed,size:1+Math.floor(random()*3)*.25,role:'burst'}));
      }
    }else{
      const bucket={coins:'coin',confetti:'paper',streamers:'ribbon',feast:'plate',music:'note'}[cue.kind];
      for(let i=0;i<count;i++){
        const a=i*TAU/count+random()*.6,speed=cue.kind==='confetti'?.6+random()*1.35:cue.kind==='streamers'?.7+random()*.8:cue.kind==='feast'?.35+random()*.45:.25+random()*.55;
        add(base(bucket,i,{delay:cue.kind==='music'?i*.16:cue.kind==='coins'?i*.065:random()*.12,life:cue.kind==='music'?2.7:cue.kind==='streamers'?3.7:cue.kind==='confetti'?3.9:3.1,vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:cue.kind==='confetti'?3+random()*1.8:cue.kind==='streamers'?3+random()*1.1:cue.kind==='feast'?2.3+random()*.7:2.6+random()*.8,color:bucket==='coin'||bucket==='plate'?0xffffff:PALETTE[i%PALETTE.length]}));
      }
    }
    effects.push(effect);particles+=rows.length;return true;
  }

  function draw(effect,row){
    // Sample this effect at twelve poses per second; the scene keeps its own frame rate.
    const t=Math.floor((effect.age+1e-8)*ANIMATION_FPS)/ANIMATION_FPS-row.delay;if(t<0||t>=row.life)return;
    const stage=t<1/ANIMATION_FPS||row.life-t<.25?.5:1,phase=row.phase;
    let x=effect.x,y=effect.y+.18,z=effect.z,s=row.size*stage,rx=phase,ry=phase,rz=phase;
    if(row.role==='rocket'||row.role==='trail'){
      const time=row.role==='trail'?row.delay:Math.min(t,1.05);
      y+=5.8*time-1.4*time*time;x+=Math.sin(time*5)*.06;
      if(row.role==='trail'){y-=t*.6;s*=t>row.life*.5?.5:1;}else{rx=0;ry=0;rz=.08*Math.cos(t*5);}
    }else if(row.role==='burst'){
      x+=row.vx*t;y+=row.h+row.vy*t-.72*t*t;z+=row.vz*t;
      rx+=t*row.spin;ry+=t*row.spin*.5;rz+=t;
    }else if(effect.kind==='music'){
      x+=row.vx*t+Math.sin(t*4+phase)*.19;y+=.4+t*.9;z+=row.vz*t;
      rx=.12*Math.sin(t*3+phase);ry=phase*.25+Math.sin(t*2)*.3;rz=Math.sin(t*4+phase)*.45;
    }else if(effect.kind==='confetti'||effect.kind==='streamers'){
      const drift=1-Math.exp(-t*.85);x+=row.vx*drift;y+=row.vy*.64*(1-Math.exp(-t*1.65))-.42*t*t;z+=row.vz*drift;
      y=Math.max(effect.y+.035,y);x+=Math.sin(t*5+phase)*.08;
      rx+=t*row.spin;ry+=t*2;rz+=t*row.spin*.7;
    }else{
      // Two diminishing ballistic hops make coins and plates visibly land.
      const gravity=5.5,first=2*row.vy/gravity,second=first*.35;
      let h;
      if(t<first)h=row.vy*t-gravity*t*t*.5;
      else if(t<first+second){const bounce=t-first;h=row.vy*.35*bounce-gravity*bounce*bounce*.5;}
      else h=0;
      const travel=Math.min(t,first+second);x+=row.vx*travel;z+=row.vz*travel;y=effect.y+.08+h;
      if(effect.kind==='coins'){rx=Math.sin(t*5+phase)*.25;ry=phase+t*9;rz=t*1.6;}
      else{rx=Math.sin(t*5+phase)*.36;ry=phase+t*.7;rz=Math.sin(t*4+phase)*.36;}
    }
    const mesh=batches[row.bucket],index=mesh.count++;position.set(effect.x+snap(x-effect.x),effect.y+snap(y-effect.y),effect.z+snap(z-effect.z));rotation.set(turn(rx),turn(ry),turn(rz));quaternion.setFromEuler(rotation);scale.setScalar(s);matrix.compose(position,quaternion,scale);mesh.setMatrixAt(index,matrix);color.setHex(row.color);mesh.setColorAt(index,color);
  }

  function update(dtSeconds){
    if(disposed)return;
    if(!effects.length&&!group.visible)return;
    const dt=Number.isFinite(dtSeconds)?Math.max(0,Math.min(.1,dtSeconds)):0;
    for(const mesh of Object.values(batches))mesh.count=0;
    for(let i=effects.length-1;i>=0;i--){
      const effect=effects[i];effect.age+=dt;
      if(effect.age>=effect.life){particles-=effect.rows.length;effects.splice(i,1);continue;}
      for(const row of effect.rows)draw(effect,row);
    }
    for(const mesh of Object.values(batches)){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.visible=mesh.count>0;}
    group.visible=effects.length>0;
  }

  function clear(){effects.length=0;particles=0;for(const mesh of Object.values(batches)){mesh.count=0;mesh.visible=false;}group.visible=false;}
  function dispose(){if(disposed)return;clear();disposed=true;group.removeFromParent();for(const mesh of Object.values(batches)){mesh.dispose();mesh.geometry.dispose();}lit.dispose();detailed.dispose();luminous.dispose();}
  clear();
  return {emit,update,clear,dispose,get activeCount(){return effects.length;},get particleCount(){return particles;}};
}
