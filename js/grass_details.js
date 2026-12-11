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
export function grassDetailSurface(){
  const positions=[];
  // Stem and two angular leaves, topped by a shallow five-petal cup.
  const triangle=(...points)=>positions.push(...points.flat());
  triangle([-.08,0,0],[.08,0,0],[0,.90,0]);
  triangle([0,.35,0],[-.7,.60,.10],[0,.56,0]);
  triangle([0,.48,0],[.65,.68,-.08],[0,.65,0]);
  for(let p=0;p<5;p++){
    const a=p*Math.PI*2/5,b=a+Math.PI/5,c=a+Math.PI*2/5;
    triangle([0,.86,0],[Math.cos(a)*.4,.94,Math.sin(a)*.4],[Math.cos(b),1,Math.sin(b)]);
    triangle([0,.86,0],[Math.cos(b),1,Math.sin(b)],[Math.cos(c)*.4,.94,Math.sin(c)*.4]);
  }
  return positions;
}
export function createGrassDetailsMesh(THREE,grass,material,prepared=null){
  const data=prepared??grassDetailInstances(grass.geometry.getAttribute('grassRoot').array,grass.geometry.getAttribute('grassShade').array);
  if(!data.roots.length)return null;
  const geometry=new THREE.InstancedBufferGeometry(),positions=grassDetailSurface();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(positions.map((_,i)=>i%3===1?1:0),3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  for(const [name,array,size]of [['grassRoot',data.roots,3],['grassShape',data.shapes,4],['grassShade',data.shades,1],['detailColor',data.colors,3]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(array,size));
  geometry.instanceCount=data.roots.length/3;
  geometry.boundingBox=grass.geometry.boundingBox.clone();
  geometry.boundingBox.min.x-=.7;geometry.boundingBox.min.z-=.7;
  geometry.boundingBox.max.x+=.7;geometry.boundingBox.max.y+=1.0;geometry.boundingBox.max.z+=.7;
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.userData.terrainMaterialKey='grassDetails';return mesh;
}
export function tallMeadowDetailInstances(roots,shades,{densityBoost=1}={}){
  const positions=[],shapes=[],colors=[],lighting=[];
  const palette=[[.97,.74,.14],[.95,.42,.68],[.97,.94,.88],[.64,.44,.90],[.94,.52,.16],[.88,.77,.42]];
  for(let i=0;i<roots.length;i+=3){
    const x=roots[i],z=roots[i+2],patch=random(Math.floor(x/2),Math.floor(z/2),13);
    const seed=random(x,z,11);
    const threshold=(.0012+patch*patch*.0032)*densityBoost;
    if(seed>threshold)continue;
    const col=palette[Math.floor(random(x,z,17)*palette.length)];
    const plume=random(x,z,19)<.26;
    positions.push(x,roots[i+1],z);
    shapes.push(random(x,z,23)*Math.PI*2,.92+random(x,z,29)*.42,plume?.066:.074+random(x,z,31)*.024,random(x,z,37)*Math.PI*2);
    colors.push(...(plume?[.89,.79,.43]:col));lighting.push(shades[i/3]);
  }
  return {roots:new Float32Array(positions),shapes:new Float32Array(shapes),colors:new Float32Array(colors),shades:new Float32Array(lighting)};
}
export function tallMeadowDetailSurface(){
  const positions=[];
  const triangle=(...points)=>positions.push(...points.flat());
  // Tall tapering stem + three arching leaves.
  triangle([-.09,0,0],[.09,0,0],[0,.92,0]);
  triangle([0,.28,0],[-.85,.54,.14],[0,.48,0]);
  triangle([0,.42,0],[.82,.66,-.12],[0,.60,0]);
  triangle([0,.58,0],[.18,.78,.72],[0,.74,0]);
  // Six-petal broad blossom crown near the top.
  for(let p=0;p<6;p++){
    const a=p*Math.PI/3,b=a+Math.PI/6,c=a+Math.PI/3;
    triangle([0,.90,0],[Math.cos(a)*.36,.95,Math.sin(a)*.36],[Math.cos(b)*.90,1.0,Math.sin(b)*.90]);
    triangle([0,.90,0],[Math.cos(b)*.90,1.0,Math.sin(b)*.90],[Math.cos(c)*.36,.95,Math.sin(c)*.36]);
  }
  return positions;
}
export function createTallMeadowDetailsMesh(THREE,grass,material,prepared=null){
  const data=prepared??tallMeadowDetailInstances(grass.geometry.getAttribute('grassRoot').array,grass.geometry.getAttribute('grassShade').array);
  if(!data.roots.length)return null;
  const geometry=new THREE.InstancedBufferGeometry(),positions=tallMeadowDetailSurface();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(positions.map((_,i)=>i%3===1?1:0),3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  for(const [name,array,size]of [['grassRoot',data.roots,3],['grassShape',data.shapes,4],['grassShade',data.shades,1],['detailColor',data.colors,3]])geometry.setAttribute(name,new THREE.InstancedBufferAttribute(array,size));
  geometry.instanceCount=data.roots.length/3;
  geometry.boundingBox=grass.geometry.boundingBox.clone();
  geometry.boundingBox.min.x-=.9;geometry.boundingBox.min.z-=.9;
  geometry.boundingBox.max.x+=.9;geometry.boundingBox.max.y+=1.8;geometry.boundingBox.max.z+=.9;
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.userData.terrainMaterialKey='tallGrassDetails';return mesh;
}
