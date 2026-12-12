const DEFAULT_ROOF_PITCH=.58;
const DEFAULT_ROOF_OVERHANG=.12;
const EPSILON=1e-6;

function finiteOr(value,fallback){return Number.isFinite(value)?value:fallback;}

function roofAxis(axis,width,depth){
  if(axis==='x'||axis==='z')return axis;
  return width>depth?'x':'z';
}

function upwardPolygon(points,offsetX=0,offsetZ=0,positions,uvs){
  if(points.length<3)return;
  const vertex=(point)=>[point[0]+offsetX,point[1],point[2]+offsetZ];
  for(let i=1;i<points.length-1;i++){
    let a=vertex(points[0]),b=vertex(points[i]),c=vertex(points[i+1]);
    const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    const area=Math.hypot(...cross);
    if(area<EPSILON)continue;
    if(cross[1]<0)[b,c]=[c,b];
    for(const p of [a,b,c]){positions.push(p[0],p[1],p[2]);uvs.push(p[0],p[2]);}
  }
}

function verticalPolygon(points,offsetX=0,offsetZ=0,positions,uvs){
  if(points.length<3)return;
  for(let i=1;i<points.length-1;i++){
    const triangle=[points[0],points[i],points[i+1]];
    // Vertical surfaces map across x/y; mapping x/z would collapse a gable
    // texture to one horizontal row because each end has constant z.
    for(const point of triangle){positions.push(point[0]+offsetX,point[1],point[2]+offsetZ);uvs.push(point[0]+offsetX,point[1]);}
  }
}

function gableSurfaces(section,baseY,pitch,overhang,axis,positions,uvs,wallPositions,wallUvs){
  const x0=-overhang,x1=section.width+overhang,z0=-overhang,z1=section.depth+overhang,eaveY=baseY-pitch*overhang;
  if(axis==='x'){
    const ridgeZ=section.depth/2,ridgeY=baseY+pitch*section.depth/2;
    upwardPolygon([[x0,eaveY,z0],[x1,eaveY,z0],[x1,ridgeY,ridgeZ],[x0,ridgeY,ridgeZ]],section.x,section.y,positions,uvs);
    upwardPolygon([[x0,ridgeY,ridgeZ],[x1,ridgeY,ridgeZ],[x1,eaveY,z1],[x0,eaveY,z1]],section.x,section.y,positions,uvs);
    // Close only the triangular gable ends; these receive facade material.
    verticalPolygon([[x0,eaveY,z0],[(x0+x1)/2,ridgeY,z0],[x1,eaveY,z0]],section.x,section.y,wallPositions,wallUvs);
    verticalPolygon([[x0,eaveY,z1],[x1,eaveY,z1],[(x0+x1)/2,ridgeY,z1]],section.x,section.y,wallPositions,wallUvs);
  }else{
    const ridgeX=section.width/2,ridgeY=baseY+pitch*section.width/2;
    upwardPolygon([[x0,eaveY,z0],[ridgeX,ridgeY,z0],[ridgeX,ridgeY,z1],[x0,eaveY,z1]],section.x,section.y,positions,uvs);
    upwardPolygon([[ridgeX,ridgeY,z0],[x1,eaveY,z0],[x1,eaveY,z1],[ridgeX,ridgeY,z1]],section.x,section.y,positions,uvs);
    // A z-running ridge ends at the two z facades. Close those gable ends;
    // closing x would put a triangle on the long eave walls instead.
    verticalPolygon([[x0,eaveY,z0],[ridgeX,ridgeY,z0],[x1,eaveY,z0]],section.x,section.y,wallPositions,wallUvs);
    verticalPolygon([[x0,eaveY,z1],[x1,eaveY,z1],[ridgeX,ridgeY,z1]],section.x,section.y,wallPositions,wallUvs);
  }
}

function hipSurfaces(section,baseY,pitch,overhang,requestedAxis,positions,uvs){
  let axis=roofAxis(requestedAxis,section.width,section.depth);
  // A rectangular hip roof's ridge follows its longer side. If an explicit
  // axis would make the ridge impossible, preserve a closed hip instead.
  if(axis==='x'&&section.width<section.depth)axis='z';
  if(axis==='z'&&section.depth<section.width)axis='x';
  const x0=-overhang,x1=section.width+overhang,z0=-overhang,z1=section.depth+overhang,eaveY=baseY-pitch*overhang;
  if(axis==='x'){
    const inset=(section.depth+2*overhang)/2,ridgeY=baseY+pitch*section.depth/2,ridgeX0=x0+inset,ridgeX1=x1-inset,ridgeZ=(z0+z1)/2;
    if(ridgeX1-ridgeX0>EPSILON){
      upwardPolygon([[x0,eaveY,z0],[x1,eaveY,z0],[ridgeX1,ridgeY,ridgeZ],[ridgeX0,ridgeY,ridgeZ]],section.x,section.y,positions,uvs);
      upwardPolygon([[x0,eaveY,z1],[ridgeX0,ridgeY,ridgeZ],[ridgeX1,ridgeY,ridgeZ],[x1,eaveY,z1]],section.x,section.y,positions,uvs);
    }
    upwardPolygon([[x0,eaveY,z0],[ridgeX0,ridgeY,ridgeZ],[x0,eaveY,z1]],section.x,section.y,positions,uvs);
    upwardPolygon([[x1,eaveY,z0],[x1,eaveY,z1],[ridgeX1,ridgeY,ridgeZ]],section.x,section.y,positions,uvs);
    if(ridgeX1-ridgeX0<=EPSILON){
      upwardPolygon([[x0,eaveY,z0],[x1,eaveY,z0],[ridgeX0,ridgeY,ridgeZ]],section.x,section.y,positions,uvs);
      upwardPolygon([[x0,eaveY,z1],[ridgeX0,ridgeY,ridgeZ],[x1,eaveY,z1]],section.x,section.y,positions,uvs);
    }
  }else{
    const inset=(section.width+2*overhang)/2,ridgeY=baseY+pitch*section.width/2,ridgeZ0=z0+inset,ridgeZ1=z1-inset,ridgeX=(x0+x1)/2;
    if(ridgeZ1-ridgeZ0>EPSILON){
      upwardPolygon([[x0,eaveY,z0],[ridgeX,ridgeY,ridgeZ0],[ridgeX,ridgeY,ridgeZ1],[x0,eaveY,z1]],section.x,section.y,positions,uvs);
      upwardPolygon([[x1,eaveY,z0],[x1,eaveY,z1],[ridgeX,ridgeY,ridgeZ1],[ridgeX,ridgeY,ridgeZ0]],section.x,section.y,positions,uvs);
    }
    upwardPolygon([[x0,eaveY,z0],[x1,eaveY,z0],[ridgeX,ridgeY,ridgeZ0]],section.x,section.y,positions,uvs);
    upwardPolygon([[x0,eaveY,z1],[ridgeX,ridgeY,ridgeZ1],[x1,eaveY,z1]],section.x,section.y,positions,uvs);
    if(ridgeZ1-ridgeZ0<=EPSILON){
      upwardPolygon([[x0,eaveY,z0],[x0,eaveY,z1],[ridgeX,ridgeY,ridgeZ0]],section.x,section.y,positions,uvs);
      upwardPolygon([[x1,eaveY,z0],[ridgeX,ridgeY,ridgeZ0],[x1,eaveY,z1]],section.x,section.y,positions,uvs);
    }
  }
}

function mansardSurfaces(section,baseY,pitch,overhang,axis,upperPitch,positions,uvs){
  const x0=-overhang,x1=section.width+overhang,z0=-overhang,z1=section.depth+overhang;
  const shortSpan=Math.min(section.width,section.depth)+2*overhang;
  const band=Math.min(.45,shortSpan*.22),eaveY=baseY-pitch*overhang,breakY=baseY+pitch*band;
  const ix0=x0+band,ix1=x1-band,iz0=z0+band,iz1=z1-band;
  if(ix1-ix0<EPSILON||iz1-iz0<EPSILON)return;
  upwardPolygon([[x0,eaveY,z0],[x1,eaveY,z0],[ix1,breakY,iz0],[ix0,breakY,iz0]],section.x,section.y,positions,uvs);
  upwardPolygon([[x1,eaveY,z0],[x1,eaveY,z1],[ix1,breakY,iz1],[ix1,breakY,iz0]],section.x,section.y,positions,uvs);
  upwardPolygon([[x1,eaveY,z1],[x0,eaveY,z1],[ix0,breakY,iz1],[ix1,breakY,iz1]],section.x,section.y,positions,uvs);
  upwardPolygon([[x0,eaveY,z1],[x0,eaveY,z0],[ix0,breakY,iz0],[ix0,breakY,iz1]],section.x,section.y,positions,uvs);
  hipSurfaces({x:section.x+band,y:section.y+band,width:ix1-ix0,depth:iz1-iz0},breakY,upperPitch,0,axis,positions,uvs);
}

function shedSurfaces(section,baseY,pitch,overhang,axis,positions,uvs){
  const x0=-overhang,x1=section.width+overhang,z0=-overhang,z1=section.depth+overhang;
  if(axis==='x'){
    upwardPolygon([[x0,baseY+pitch*z0,z0],[x1,baseY+pitch*z0,z0],[x1,baseY+pitch*z1,z1],[x0,baseY+pitch*z1,z1]],section.x,section.y,positions,uvs);
  }else{
    upwardPolygon([[x0,baseY+pitch*x0,z0],[x0,baseY+pitch*x0,z1],[x1,baseY+pitch*x1,z1],[x1,baseY+pitch*x1,z0]],section.x,section.y,positions,uvs);
  }
}

function flatSurface(section,baseY,positions,uvs){
  upwardPolygon([[0,baseY,0],[section.width,baseY,0],[section.width,baseY,section.depth],[0,baseY,section.depth]],section.x,section.y,positions,uvs);
}

function appendRoofSection(section,baseY,defaults,positions,uvs,wallPositions,wallUvs){
  const width=Number(section.width),depth=Number(section.depth),x=finiteOr(Number(section.x),0),z=finiteOr(Number(section.y),0);
  if(!(width>0&&depth>0&&Number.isFinite(width)&&Number.isFinite(depth)))return;
  const normalized={x,y:z,width,depth},kind=section.kind||defaults.kind,axis=roofAxis(section.axis||defaults.axis,width,depth);
  const pitch=Math.max(.01,finiteOr(Number(section.pitch??section.roofPitch),defaults.pitch));
  const overhang=Math.max(0,finiteOr(Number(section.overhang??section.roofOverhang),defaults.overhang));
  const localBase=baseY+finiteOr(Number(section.baseY),0);
  if(kind==='gable')gableSurfaces(normalized,localBase,pitch,overhang,axis,positions,uvs,wallPositions,wallUvs);
  else if(kind==='hip')hipSurfaces(normalized,localBase,pitch,overhang,axis,positions,uvs);
  else if(kind==='mansard')mansardSurfaces(normalized,localBase,pitch,overhang,axis,Math.max(.01,finiteOr(Number(section.upperPitch),pitch*.35)),positions,uvs);
  else if(kind==='shed')shedSurfaces(normalized,localBase,pitch,overhang,axis,positions,uvs);
  else if(kind==='flat')flatSurface(normalized,localBase+.015,positions,uvs);
}

/**
 * Add roof planes in the building's local x/z coordinate system.
 * `roofPitch` is a rise/run ratio, not degrees. `roofAxis` is the ridge axis
 * (`x` or `z`); absent axes follow the longer footprint dimension. For shed
 * roofs it denotes the high edge. `roofSections[].x/y` are local plan offsets,
 * with y mapped to Three.js z; section.baseY is an optional vertical offset.
 *
 * Flat roofs intentionally add no geometry: the renderer owns their slab and
 * any terrace. A nonempty `roofSections` array replaces the whole-footprint
 * roof and can leave courtyard voids by describing only covered bodies.
 */
export function addBuildingRoof(THREE,facade,b,material,kind,baseY,opts={}){
  const roofSections=Array.isArray(opts.roofSections)?opts.roofSections:b.roofSections;
  const hasSections=Array.isArray(roofSections)&&roofSections.length>0;
  if(!hasSections&&kind==='flat')return null;
  const pitch=Math.max(.01,finiteOr(Number(opts.roofPitch??b.roofPitch),DEFAULT_ROOF_PITCH));
  const overhang=Math.max(0,finiteOr(Number(opts.roofOverhang??b.roofOverhang),DEFAULT_ROOF_OVERHANG));
  const axis=roofAxis(opts.roofAxis??b.roofAxis,Number(b.width),Number(b.depth));
  const positions=[],uvs=[],wallPositions=[],wallUvs=[];
  if(hasSections){
    for(const section of roofSections)if(section&&typeof section==='object')appendRoofSection(section,baseY,{kind,axis,pitch,overhang},positions,uvs,wallPositions,wallUvs);
  }else{
    appendRoofSection({x:0,y:0,width:b.width,depth:b.depth,kind,axis,pitch,overhang},baseY,{kind,axis,pitch,overhang},positions,uvs,wallPositions,wallUvs);
  }
  if(!positions.length&&!wallPositions.length)return null;
  const makeMesh=(verts,texcoords,surfaceMaterial)=>{
    if(!verts.length)return null;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(texcoords,2));
    geometry.computeVertexNormals();geometry.computeBoundingBox?.();geometry.computeBoundingSphere?.();
    const mesh=new THREE.Mesh(geometry,surfaceMaterial);mesh.castShadow=true;mesh.receiveShadow=true;facade.add(mesh);return mesh;
  };
  const roof=makeMesh(positions,uvs,material);
  const wall=makeMesh(wallPositions,wallUvs,opts.wallMaterial||material);
  return roof||wall;
}
