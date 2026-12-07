const MAX_TILT=Math.PI/9;

/** Keep a pasted sheet inside its solid wall band, including tilted corners. */
export function wallPosterSupport(support,seed=1,angle=null){
  if(!support?.position||!(support.kind==='facade-banner'||['wall','retaining'].includes(support.surface)))return support;
  let hash=(Math.trunc(seed)^0x9e3779b9)>>>0;hash=Math.imul(hash^(hash>>>16),0x45d9f3b)>>>0;
  const tilt=Number.isFinite(angle)?Math.max(-MAX_TILT,Math.min(MAX_TILT,angle)):((hash&1)?1:-1)*(4+(hash>>>1)%11)*Math.PI/180;
  const width=Math.min(1.05,support.width||.86),height=Math.min(.68,support.height||.86),
    cos=Math.abs(Math.cos(tilt)),sin=Math.abs(Math.sin(tilt)),
    scale=Math.min(1,(support.width||.86)*.94/(width*cos+height*sin),(support.height||.86)*.94/(height*cos+width*sin));
  return {...support,position:{...support.position},paper:{angle:tilt,width:width*scale,height:height*scale}};
}

/** Tilt in the wall plane; yaw still follows the supporting wall. */
export function wallPosterVertices(support){
  const {position:p,paper}=support,yaw=support.rotation||0,cos=Math.cos(paper.angle),sin=Math.sin(paper.angle),
    rightX=Math.cos(yaw),rightY=-Math.sin(yaw),normalX=Math.sin(yaw),normalY=Math.cos(yaw);
  return [[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([x,y])=>{
    const u=x*paper.width/2,v=y*paper.height/2,horizontal=u*cos-v*sin,vertical=u*sin+v*cos;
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
