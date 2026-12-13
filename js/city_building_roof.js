import {surfaceBoxGeometry} from './cc0_surface_textures.js';

const minus=(a,b)=>a.map((value,i)=>value-b[i]);
const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0);
const unit=a=>{const length=Math.hypot(...a);return a.map(value=>value/length);};

function roofSurface(THREE,faces,repeatSize){
  const position=[],uv=[];
  for(const [a,b,c,d] of faces){
    // Follow the eave and the slope of each plane so tile courses have a
    // consistent size on the four sides and on roofs of different widths.
    const along=unit(minus(b,a)),toTop=minus(c,a),across=dot(toTop,along);
    const slope=unit(toTop.map((value,i)=>value-across*along[i]));
    for(const point of d?[a,b,c,a,c,d]:[a,b,c]){
      position.push(...point);
      const offset=minus(point,a);uv.push(dot(offset,along)/repeatSize,dot(offset,slope)/repeatSize);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  return geometry;
}

export function addBuildingRoof(THREE,facade,b,material,kind,baseY,{ends=null,repeatSize=2.5,rise=.75,overhang=.1}={}){
  const add=(geometry,surface)=>{
    const mesh=new THREE.Mesh(geometry,surface);mesh.position.y=baseY;
    mesh.castShadow=true;mesh.receiveShadow=true;facade.add(mesh);return mesh;
  };
  if(kind==='shed'){
    const roof=add(surfaceBoxGeometry(THREE,b.width+overhang*2,.16,b.depth+overhang*2.8,repeatSize),material);
    roof.rotation.x=.18;roof.position.set(b.width/2,baseY+.34,b.depth/2);return roof;
  }
  if(!['gable','hip','mansard'].includes(kind))return;
  const x=b.width/2,z=b.depth/2,w=x+overhang,h=z+overhang;
  const ring=(scale,y)=>[[x-w*scale,y,z-h*scale],[x-w*scale,y,z+h*scale],[x+w*scale,y,z+h*scale],[x+w*scale,y,z-h*scale]];
  const corners=ring(1,0);
  if(kind==='gable'){
    const [a,b,c,d]=corners,near=[x,rise,z-h],far=[x,rise,z+h];
    add(roofSurface(THREE,[[b,c,far],[d,a,near]],1),ends||material);
    return add(roofSurface(THREE,[[a,b,far,near],[c,d,near,far]],repeatSize),material);
  }
  const faces=[];
  if(kind==='mansard'){
    const upper=ring(.62,rise*.56),top=[x,rise*1.12,z];
    for(let i=0;i<4;i++){const j=(i+1)%4;faces.push([corners[i],corners[j],upper[j],upper[i]],[upper[i],upper[j],top]);}
  }else{
    const top=[x,rise,z];
    for(let i=0;i<4;i++)faces.push([corners[i],corners[(i+1)%4],top]);
  }
  return add(roofSurface(THREE,faces,repeatSize),material);
}
