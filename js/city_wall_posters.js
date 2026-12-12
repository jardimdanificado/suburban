const MAX_TILT=Math.PI/6;

/** Keep a pasted sheet inside its solid wall band, including tilted corners. */
export function wallPosterSupport(support,seed=1,angle=null,aspectRatio=null){
  if(!support?.position||!(support.kind==='facade-banner'||['wall','retaining'].includes(support.surface)))return support;
  let state=(Math.trunc(seed)^0x9e3779b9)>>>0;
  const random=()=>{state=(state+0x6d2b79f5)>>>0;let n=Math.imul(state^(state>>>15),state|1);n^=n+Math.imul(n^(n>>>7),n|61);return ((n^(n>>>14))>>>0)/4294967296;};
  const randomTilt=(random()*2-1)*MAX_TILT,
    tilt=Number.isFinite(angle)?Math.max(-MAX_TILT,Math.min(MAX_TILT,angle)):randomTilt,
    size=.75+random()*.5,height=Math.min(.68*size,support.height||.86),
    width=Number.isFinite(aspectRatio)&&aspectRatio>0?height*aspectRatio:Math.min(1.05*size,support.width||.86),
    cos=Math.abs(Math.cos(tilt)),sin=Math.abs(Math.sin(tilt)),
    scale=Math.min(1,(support.width||.86)*.94/(width*cos+height*sin),(support.height||.86)*.94/(height*cos+width*sin)),
    offsetX=(random()*2-1)*Math.max(0,((support.width||.86)-(width*cos+height*sin)*scale)/2)*.94,
    offsetZ=(random()*2-1)*Math.max(0,((support.height||.86)-(height*cos+width*sin)*scale)/2)*.94;
  // Keep the structural anchor and access point stable; only the paper moves.
  return {...support,position:{...support.position},paper:{angle:tilt,width:width*scale,height:height*scale,offsetX,offsetZ}};
}

/** Later installations cover earlier paper independently of the camera. */
export function wallPosterRenderOrder(minute=0,id=0){
  const time=Number.isFinite(minute)?Math.max(0,minute):0,key=Number.isFinite(id)?Math.max(0,id):0;
  return 31+time+key/(key+1);
}

/** Tilt in the wall plane; yaw still follows the supporting wall. */
export function wallPosterVertices(support){
  const {position:p,paper}=support,yaw=support.rotation||0,cos=Math.cos(paper.angle),sin=Math.sin(paper.angle),
    rightX=Math.cos(yaw),rightY=-Math.sin(yaw),normalX=Math.sin(yaw),normalY=Math.cos(yaw);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([x,y])=>{
    const u=x*paper.width/2,v=y*paper.height/2,horizontal=u*cos-v*sin+(paper.offsetX||0),vertical=u*sin+v*cos+(paper.offsetZ||0);
    return [p.x+rightX*horizontal+normalX*.012,p.z+vertical,p.y+rightY*horizontal+normalY*.012];
  });
}

/** Paper sits above wall paint and receives the same scene lighting. */
export function createWallPosterMesh(THREE,texture,support){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(wallPosterVertices(support),3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide,transparent:true,alphaTest:.08,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  mesh.renderOrder=31;mesh.frustumCulled=false;return mesh;
}
