const GUTTER=4/256;
const clamp=value=>Math.max(0,Math.min(1,value));
const canonicalUVs=new WeakMap();

function fittedPanelUV(canonical,count,regions){
  const points=canonical.array,stride=canonical.itemSize,panels=new Uint8Array(regions),uv=new Float32Array(count*2);
  const bounds=Array.from({length:3},()=>({left:Infinity,right:-Infinity,bottom:Infinity,top:-Infinity,centerTop:-Infinity,centerBottom:Infinity}));
  for(let i=0;i<regions.length;i++){
    if(regions[i]===3)continue;
    const a=i*3*stride,b=a+stride,c=b+stride;
    const dz=(points[b]-points[a])*(points[c+1]-points[a+1])-(points[b+1]-points[a+1])*(points[c]-points[a]);
    const panel=panels[i]=regions[i]===2?2:dz>=0?0:1,box=bounds[panel];
    for(const [p,q]of [[a,b],[b,c],[c,a]]){
      const x=points[p],y=points[p+1];
      box.left=Math.min(box.left,panel===2?Math.abs(x):x);box.right=Math.max(box.right,panel===2?Math.abs(x):x);
      box.bottom=Math.min(box.bottom,y);box.top=Math.max(box.top,y);
      if((x<=0&&points[q]>0)||(points[q]<=0&&x>0)){
        const t=x/(x-points[q]),cy=y+(points[q+1]-y)*t;
        box.centerTop=Math.max(box.centerTop,cy);box.centerBottom=Math.min(box.centerBottom,cy);
      }
    }
  }
  for(let i=0;i<count;i++){
    const panel=panels[Math.floor(i/3)],at=i*stride;
    if(panel===3){uv[i*2]=GUTTER/6;uv[i*2+1]=.5;continue;}
    const box=bounds[panel],top=panel===2||!Number.isFinite(box.centerTop)?box.top:box.centerTop;
    const bottom=panel===2||!Number.isFinite(box.centerBottom)?box.bottom:box.centerBottom;
    // Keep the width constant across rows. In particular, a slightly uneven
    // hem must not squeeze one vertex of a rectangular print into a corner.
    const width=Math.max(1e-6,box.right-box.left),x=panel===2?(Math.abs(points[at])-box.left)/width:.5+points[at]/(width*.94);
    const y=(points[at+1]-bottom)/Math.max(1e-6,top-bottom);
    uv[i*2]=(panel+GUTTER+clamp(panel===1?1-x:x)*(1-2*GUTTER))/3;
    uv[i*2+1]=GUTTER+clamp(y)*(1-2*GUTTER);
  }
  return uv;
}

/** Front, back and sleeves occupy equal columns of the clothing atlas.
 * Canonical cloth coordinates bind placement to the idle cut, so animation
 * and weight morphing never cause a graphic to slide across the garment. */
export function clothingPanelUV(source){
  const position=source.attributes.position,canonical=source.attributes.citizenBodyPos||position;
  const count=position.array.length/position.itemSize,regions=source.userData?.clothingPrintRegions;
  const fitted=regions?.length===count/3,cacheKey=`${canonical.itemSize}:${count}:${fitted?'fitted':'inferred'}`;
  let cache=canonicalUVs.get(canonical.array);
  if(cache?.has(cacheKey))return cache.get(cacheKey);
  if(fitted){
    const uv=fittedPanelUV(canonical,count,regions);
    if(!cache){cache=new Map();canonicalUVs.set(canonical.array,cache);}
    cache.set(cacheKey,uv);return uv;
  }
  const points=new Float32Array(count*3);
  for(let vertex=0;vertex<count;vertex++)for(let axis=0;axis<3;axis++)points[vertex*3+axis]=canonical.array[vertex*canonical.itemSize+axis];
  let minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let at=0;at<points.length;at+=3){minY=Math.min(minY,points[at+1]);maxY=Math.max(maxY,points[at+1]);minZ=Math.min(minZ,points[at+2]);maxZ=Math.max(maxZ,points[at+2]);}
  const height=Math.max(1e-6,maxY-minY),middleZ=(minZ+maxZ)/2,sections=new Map();
  // At a horizontal cut, the torso is the connected ring crossing x=0.
  // Arms form separate rings below the shoulder. This keeps sleeve ownership
  // independent of garment width, hem flare and world-space body dimensions.
  const torsoSection=y=>{
    const level=Math.max(minY+height*1e-5,Math.min(maxY-height*1e-5,y));
    const key=Math.round((level-minY)/height*1e5);
    if(sections.has(key))return sections.get(key);
    const nodes=new Map();
    const node=point=>{const id=point.map(v=>Math.round(v/height*1e6)).join(',');let value=nodes.get(id);if(!value){value={point,neighbors:[],central:false};nodes.set(id,value);}return value;};
    for(let at=0;at<points.length;at+=9){
      const intersections=[];
      for(let corner=0;corner<3;corner++){
        const a=at+corner*3,b=at+(corner+1)%3*3,ay=points[a+1],by=points[b+1];
        if((ay<=level&&by>level)||(by<=level&&ay>level)){const t=(level-ay)/(by-ay);intersections.push([points[a]+(points[b]-points[a])*t,points[a+2]+(points[b+2]-points[a+2])*t]);}
      }
      if(intersections.length!==2)continue;
      const a=node(intersections[0]),b=node(intersections[1]);a.neighbors.push(b);b.neighbors.push(a);
      if(a.point[0]*b.point[0]<=0){a.central=true;b.central=true;}
    }
    const queue=[...nodes.values()].filter(n=>n.central),visited=new Set(queue);
    for(let i=0;i<queue.length;i++)for(const neighbor of queue[i].neighbors)if(!visited.has(neighbor)){visited.add(neighbor);queue.push(neighbor);}
    let result=null;
    if(queue.length){
      const xs=queue.map(n=>n.point[0]);result={minX:Math.min(...xs),maxX:Math.max(...xs),detachedArms:false};
      let left=false,right=false;
      for(const start of nodes.values()){
        if(visited.has(start))continue;
        const component=[start];visited.add(start);
        for(let i=0;i<component.length;i++)for(const neighbor of component[i].neighbors)if(!visited.has(neighbor)){visited.add(neighbor);component.push(neighbor);}
        const componentXs=component.map(n=>n.point[0]);
        if(Math.max(...componentXs)<result.minX-height*1e-5)left=true;
        if(Math.min(...componentXs)>result.maxX+height*1e-5)right=true;
      }
      result.detachedArms=left&&right;
    }
    sections.set(key,result);return result;
  };
  // Infer the underarm from separate left and right rings. Above that seam,
  // use the widest measured torso section so the joined shoulder geometry
  // does not turn upper sleeves into an extension of the chest print.
  let underarmY=-Infinity,upperTorsoMinX=Infinity,upperTorsoMaxX=-Infinity;
  for(let i=1;i<48;i++){const y=minY+height*i/48,section=torsoSection(y);if(section?.detachedArms){underarmY=Math.max(underarmY,y);upperTorsoMinX=Math.min(upperTorsoMinX,section.minX);upperTorsoMaxX=Math.max(upperTorsoMaxX,section.maxX);}}
  const fittedSection=y=>{const section=torsoSection(y);return y>underarmY&&Number.isFinite(underarmY)?{minX:upperTorsoMinX,maxX:upperTorsoMaxX}:section;};
  const panels=new Uint8Array(count/3);
  let torsoMinX=Infinity,torsoMaxX=-Infinity,sleeveMinX=Infinity,sleeveMaxX=-Infinity,sleeveMinY=Infinity,sleeveMaxY=-Infinity;
  for(let at=0,triangle=0;at<points.length;at+=9,triangle++){
    const x=(points[at]+points[at+3]+points[at+6])/3,y=(points[at+1]+points[at+4]+points[at+7])/3,z=(points[at+2]+points[at+5]+points[at+8])/3,section=fittedSection(y);
    const sleeve=Number.isFinite(underarmY)&&section&&(x<section.minX-height*1e-5||x>section.maxX+height*1e-5);
    // Canonical geometric normals are stable even when live normals rotate.
    const nx=points[at+3]-points[at],ny=points[at+4]-points[at+1],mx=points[at+6]-points[at],my=points[at+7]-points[at+1],normalZ=nx*my-ny*mx;
    panels[triangle]=sleeve?2:Math.abs(normalZ)>height*height*1e-8?(normalZ>0?0:1):(z>=middleZ?0:1);
    for(let corner=0;corner<3;corner++){const vertex=at+corner*3;if(sleeve){sleeveMinX=Math.min(sleeveMinX,Math.abs(points[vertex]));sleeveMaxX=Math.max(sleeveMaxX,Math.abs(points[vertex]));sleeveMinY=Math.min(sleeveMinY,points[vertex+1]);sleeveMaxY=Math.max(sleeveMaxY,points[vertex+1]);}else{torsoMinX=Math.min(torsoMinX,points[vertex]);torsoMaxX=Math.max(torsoMaxX,points[vertex]);}}
  }
  const uv=new Float32Array(count*2);
  for(let vertex=0;vertex<count;vertex++){
    const at=vertex*3,panel=panels[Math.floor(vertex/3)];let x,y;
    if(panel===2){x=(Math.abs(points[at])-sleeveMinX)/Math.max(1e-6,sleeveMaxX-sleeveMinX);y=(points[at+1]-sleeveMinY)/Math.max(1e-6,sleeveMaxY-sleeveMinY);}
    else{const section=fittedSection(points[at+1]),left=section?.minX??torsoMinX,right=section?.maxX??torsoMaxX;x=(points[at]-left)/Math.max(1e-6,right-left);if(panel===1)x=1-x;y=(points[at+1]-minY)/height;}
    uv[vertex*2]=(panel+GUTTER+clamp(x)*(1-2*GUTTER))/3;
    uv[vertex*2+1]=GUTTER+clamp(y)*(1-2*GUTTER);
  }
  if(!cache){cache=new Map();canonicalUVs.set(canonical.array,cache);}
  cache.set(cacheKey,uv);return uv;
}
