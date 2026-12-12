// Select existing rooted grass samples: slopes, lot exclusions and chunk borders
// therefore follow exactly the same coverage as the lawn, without another scan.
function random(x,z,salt){const n=Math.sin(x*127.1+z*311.7+salt*74.7)*43758.5453;return n-Math.floor(n);}
export function grassDetailInstances(roots,shades,options){
  const steps=grassDetailInstanceSteps(roots,shades,options);let step=steps.next();
  while(!step.done)step=steps.next();return step.value;
}
export function* grassDetailInstanceSteps(roots,shades,{densityBoost=1}={}){
  const positions=[],shapes=[],colors=[],lighting=[];
  const palette=[[.96,.84,.33],[.90,.89,.77],[.63,.42,.73],[.86,.51,.55]];
  const boosted=densityBoost>1;
  for(let i=0;i<roots.length;i+=3){
    if(i%6144===0)yield;
    const x=roots[i],z=roots[i+2],patch=random(Math.floor(x/3),Math.floor(z/3),8);
    const seed=random(x,z,1);
    const threshold=boosted?(.00008+patch*patch*.00062)*densityBoost:.00015+patch*.00045;
    if(seed>threshold)continue;
    const dry=random(x,z,2)<(boosted?.14:.32),color=dry?[.57,.46,.24]:palette[Math.floor(random(x,z,3)*palette.length)];
    positions.push(x,roots[i+1],z);
    shapes.push(random(x,z,4)*Math.PI*2,.30+random(x,z,5)*.14,dry?.025:.055,random(x,z,6)*Math.PI*2);
    colors.push(...color);lighting.push(shades[i/3]);
  }
  return {roots:new Float32Array(positions),shapes:new Float32Array(shapes),colors:new Float32Array(colors),shades:new Float32Array(lighting)};
}
function herbSurface({tall=false}={}){
  const positions=[],parts=[];
  const triangle=(a,b,c,part=0)=>{positions.push(...a,...b,...c);parts.push(part,part,part);};
  const blade=(a,b,width)=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz)||1;
    const side=[-dz/length*width,0,dx/length*width],mid=[(a[0]+b[0])*.52,(a[1]+b[1])*.55,(a[2]+b[2])*.52];
    triangle(a,[mid[0]+side[0],mid[1],mid[2]+side[2]],b);
    triangle(a,b,[mid[0]-side[0],mid[1]+.025,mid[2]-side[2]]);
  };
  const stem=(a,b,width=.025)=>{
    const side=[width,0,width*.35],aL=[a[0]-side[0],a[1],a[2]-side[2]],aR=[a[0]+side[0],a[1],a[2]+side[2]],bL=[b[0]-side[0]*.38,b[1],b[2]-side[2]*.38],bR=[b[0]+side[0]*.38,b[1],b[2]+side[2]*.38];
    triangle(aL,aR,bR);triangle(aL,bR,bL);
  };
  const capitulum=(center,radius,floretCount=14)=>{
    const [x,y,z]=center,baseY=y-.075;
    // A shared receptacle carries many florets instead of one oversized flower.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=a+Math.PI/4;
      triangle([x,baseY,z],[x+Math.cos(a)*radius*.72,baseY+.03,z+Math.sin(a)*radius*.72],[x+Math.cos(b)*radius*.72,baseY+.03,z+Math.sin(b)*radius*.72],3);
    }
    // Bracts form a collar beneath the head, separate from its tubular florets.
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,radial=[Math.cos(a),0,Math.sin(a)],side=[-radial[2],0,radial[0]];
      const root=[x+radial[0]*radius*.55,baseY,z+radial[2]*radius*.55];
      const edge=[x+radial[0]*radius*1.04,baseY+.015,z+radial[2]*radius*1.04];
      const tip=[x+radial[0]*radius*.84,y+.085,z+radial[2]*radius*.84],half=radius*.13;
      triangle([root[0]+side[0]*half,root[1],root[2]+side[2]*half],edge,tip,2);
      triangle([root[0]-side[0]*half,root[1],root[2]-side[2]*half],tip,edge,2);
    }
    // Individual florets rise closely together from the receptacle in a low dome.
    for(let i=0;i<floretCount;i++){
      const a=i*2.399963229728653,ring=radius*(.14+.68*Math.sqrt((i+.5)/floretCount));
      const root=[x+Math.cos(a)*ring,baseY+.045+(1-ring/radius)*.018,z+Math.sin(a)*ring];
      const side=[-Math.sin(a)*radius*.055,0,Math.cos(a)*radius*.055];
      const tip=[root[0]+Math.cos(a)*radius*.065,root[1]+.09*(1-ring/radius),root[2]+Math.sin(a)*radius*.065];
      triangle([root[0]-side[0],root[1],root[2]-side[2]],[root[0]+side[0],root[1],root[2]+side[2]],tip,1);
    }
  };
  if(!tall){
    stem([0,0,0],[0,.86,0],.022);
    blade([0,.29,0],[-.30,.52,.09],.055);
    blade([0,.42,0],[.28,.62,-.07],.05);
    capitulum([0,.91,0],.17,16);
  }else{
    stem([0,0,0],[0,1.05,0],.024);
    blade([0,.25,0],[-.56,.43,.13],.07);
    blade([0,.38,0],[.52,.57,-.10],.065);
    blade([0,.52,0],[.16,.72,.48],.06);
    const centers=[[-.20,1.06,.02],[.18,1.12,-.07],[.01,1.22,.16],[-.04,1.10,-.20]];
    for(const center of centers){stem([0,.83,0],center,.014);capitulum(center,.12,12);}
  }
  return {positions,parts};
}
export function grassDetailSurfaceData(){return herbSurface();}
export function grassDetailSurface(){return grassDetailSurfaceData().positions;}
export function createGrassDetailsMesh(THREE,grass,material,prepared=null){
  const data=prepared??grassDetailInstances(grass.geometry.getAttribute('grassRoot').array,grass.geometry.getAttribute('grassShade').array);
  if(!data.roots.length)return null;
  const geometry=new THREE.InstancedBufferGeometry(),surface=grassDetailSurfaceData(),positions=surface.positions;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(positions.map((_,i)=>i%3===1?1:0),3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  geometry.setAttribute('detailPart',new THREE.Float32BufferAttribute(surface.parts,1));
  for(const [name,array,size]of [['grassRoot',data.roots,3],['grassShape',data.shapes,4],['grassShade',data.shades,1],['detailColor',data.colors,3]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(array,size));
  geometry.instanceCount=data.roots.length/3;
  geometry.boundingBox=grass.geometry.boundingBox.clone();
  geometry.boundingBox.min.x-=.35;geometry.boundingBox.min.z-=.35;
  geometry.boundingBox.max.x+=.35;geometry.boundingBox.max.y+=1.25;geometry.boundingBox.max.z+=.35;
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.userData.terrainMaterialKey='grassDetails';return mesh;
}
export function tallMeadowDetailInstances(roots,shades,{densityBoost=1}={}){
  const positions=[],shapes=[],colors=[],lighting=[];
  const palette=[[.91,.66,.16],[.84,.34,.51],[.92,.87,.73],[.55,.39,.73],[.86,.43,.18],[.76,.66,.39]];
  for(let i=0;i<roots.length;i+=3){
    const x=roots[i],z=roots[i+2],patch=random(Math.floor(x/2),Math.floor(z/2),13);
    const seed=random(x,z,11);
    const threshold=(.0012+patch*patch*.0032)*densityBoost;
    if(seed>threshold)continue;
    const col=palette[Math.floor(random(x,z,17)*palette.length)];
    positions.push(x,roots[i+1],z);
    shapes.push(random(x,z,23)*Math.PI*2,.92+random(x,z,29)*.42,.074+random(x,z,31)*.024,random(x,z,37)*Math.PI*2);
    colors.push(...col);lighting.push(shades[i/3]);
  }
  return {roots:new Float32Array(positions),shapes:new Float32Array(shapes),colors:new Float32Array(colors),shades:new Float32Array(lighting)};
}
export function tallMeadowDetailSurfaceData(){return herbSurface({tall:true});}
export function tallMeadowDetailSurface(){return tallMeadowDetailSurfaceData().positions;}
export function createTallMeadowDetailsMesh(THREE,grass,material,prepared=null){
  const data=prepared??tallMeadowDetailInstances(grass.geometry.getAttribute('grassRoot').array,grass.geometry.getAttribute('grassShade').array);
  if(!data.roots.length)return null;
  const geometry=new THREE.InstancedBufferGeometry(),surface=tallMeadowDetailSurfaceData(),positions=surface.positions;
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(positions.map((_,i)=>i%3===1?1:0),3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  geometry.setAttribute('detailPart',new THREE.Float32BufferAttribute(surface.parts,1));
  for(const [name,array,size]of [['grassRoot',data.roots,3],['grassShape',data.shapes,4],['grassShade',data.shades,1],['detailColor',data.colors,3]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(array,size));
  geometry.instanceCount=data.roots.length/3;
  geometry.boundingBox=grass.geometry.boundingBox.clone();
  geometry.boundingBox.min.x-=.9;geometry.boundingBox.min.z-=.9;
  geometry.boundingBox.max.x+=.9;geometry.boundingBox.max.y+=1.8;geometry.boundingBox.max.z+=.9;
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.userData.terrainMaterialKey='tallGrassDetails';return mesh;
}
