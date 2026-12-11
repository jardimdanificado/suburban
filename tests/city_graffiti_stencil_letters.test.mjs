import test from 'node:test';
import assert from 'node:assert/strict';
import {stencilLetterProfile,stencilLetterGlyph} from '../js/city_graffiti_stencil_letters.js';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&';
const seedFor=family=>{for(let seed=0;seed<100;seed++)if(stencilLetterProfile(seed).familyName===family)return seed;throw Error('unreachable family');};
const seeds=['placa','curva'].map(seedFor);
const vertices=path=>{
 const values=path.match(/[-+]?(?:\d*\.\d+|\d+\.?\d*)/g).map(Number),out=[];
 for(let i=0;i<values.length;i+=2)out.push({x:values[i],y:values[i+1]});return out;
};
function inside(polygons,x,y){let ink=false;for(const p of polygons){let hit=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i].y>y)!==(p[j].y>y)&&x<(p[j].x-p[i].x)*(y-p[i].y)/(p[j].y-p[i].y)+p[i].x)hit=!hit;
 if(hit)ink=!ink;
}return ink;}
function raster(glyph,size=160){
 const p=glyph.paths.map(vertices),data=new Uint8Array(size*size),min=-.25,span=1.7;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)data[y*size+x]=+inside(p,min+(x+.5)*span/size,min+(y+.5)*span/size);
 return data;
}
function trappedWhite(data,size){
 const seen=new Uint8Array(data.length),queue=[];
 const add=(x,y)=>{if(x<0||y<0||x>=size||y>=size)return;const p=y*size+x;if(!data[p]&&!seen[p]){seen[p]=1;queue.push(p);}};
 for(let i=0;i<size;i++){add(i,0);add(i,size-1);add(0,i);add(size-1,i);}
 for(let i=0;i<queue.length;i++){const p=queue[i],x=p%size,y=Math.floor(p/size);add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1);}
 return data.reduce((n,v,p)=>n+(!v&&!seen[p]?1:0),0);
}
test('both original stencil hands cover A-Z, digits and ampersand with finite closed contours',()=>{
 for(const seed of seeds)for(const char of alphabet){
  const glyph=stencilLetterGlyph(char,seed);assert(glyph?.face);assert(glyph.width>0);assert(glyph.paths.length>0);
  for(const path of glyph.paths){assert(/^M/.test(path)&&/Z$/.test(path));assert(vertices(path).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));}
  const data=raster(glyph,80),ink=data.reduce((n,v)=>n+v,0);assert(ink>70&&ink<3500,`${glyph.familyName}/${char} needs a nonempty usable silhouette`);
 }
 assert.equal(stencilLetterGlyph('🙂',seeds[0]),null);assert.equal(stencilLetterGlyph('?',seeds[0]),null);
});
test('every negative counter is connected to the surrounding matrix, including both eyes of B/8/&',()=>{
 for(const seed of seeds)for(const char of 'ABDOPQR04689&'){
  const glyph=stencilLetterGlyph(char,seed),data=raster(glyph);
  assert.equal(trappedWhite(data,160),0,`${glyph.familyName}/${char} leaves a floating piece in the stencil matrix`);
 }
});
test('bridge channels are absent from every positive contour before rasterization',()=>{
 for(const seed of seeds)for(const char of alphabet){
  const glyph=stencilLetterGlyph(char,seed),polygons=glyph.paths.map(vertices);
  for(const bridge of glyph.bridges)for(let step=0;step<70;step++){
   const d=-.1+step/60,norm=bridge.nx**2+bridge.ny**2,
    x=bridge.nx*bridge.at/norm-bridge.ny*d,y=bridge.ny*bridge.at/norm+bridge.nx*d;
   const r=bridge.reach;if(r&&(x*r.nx+y*r.ny-r.at)*r.side<0)continue;
   assert.equal(inside(polygons,x,y),false,`${glyph.familyName}/${char} repaints its bridge`);
  }
 }
});
test('touching clipped eye boundaries are joined rather than left as coincident antialias seams',()=>{
 for(const seed of seeds)for(const char of 'ABDOPQR04689&'){
  const glyph=stencilLetterGlyph(char,seed),polygons=glyph.paths.map(vertices);
  for(const bridge of glyph.bridges)for(const sign of [-1,1]){
   const at=bridge.at+sign*bridge.gap/2,intervals=[];
   for(const p of polygons)for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];
    if(Math.abs(a.x*bridge.nx+a.y*bridge.ny-at)>2e-6||Math.abs(b.x*bridge.nx+b.y*bridge.ny-at)>2e-6)continue;
    const from=-a.x*bridge.ny+a.y*bridge.nx,to=-b.x*bridge.ny+b.y*bridge.nx;
    intervals.push([Math.min(from,to),Math.max(from,to)]);
   }
   intervals.sort((a,b)=>a[0]-b[0]);
   for(let i=1;i<intervals.length;i++)assert(intervals[i][0]>=intervals[i-1][1]-2e-6,
    `${glyph.familyName}/${char}: a shared edge could leave a raster seam across the open bridge`);
  }
 }
});
test('author hand is stable, and structural families have distinct bowls, shoulders and silhouettes',()=>{
 const random=Math.random;Math.random=()=>assert.fail('stencil shapes must not consume simulation randomness');
 try{
  for(const seed of seeds){const before=JSON.stringify(alphabet.split('').map(c=>stencilLetterGlyph(c,seed)));
   stencilLetterGlyph('O',77);assert.equal(JSON.stringify(alphabet.split('').map(c=>stencilLetterGlyph(c,seed))),before);
  }
  for(const char of 'ABDEGOPQRS0689')assert.notDeepEqual(stencilLetterGlyph(char,seeds[0]).paths,stencilLetterGlyph(char,seeds[1]).paths,`${char} should be redrawn for the other matrix`);
 }finally{Math.random=random;}
});

test('bridges end inside their own eyes and open letters retain unbroken matrix silhouettes',()=>{
 for(const seed of seeds){
  for(const char of 'CEFGHIJKLMNSTUVWXYZ12357')assert.equal(stencilLetterGlyph(char,seed).bridges.length,0,`${char} needs no bridge across an already open silhouette`);
  for(const char of 'ABDOPQR04689&'){
   const glyph=stencilLetterGlyph(char,seed);assert(glyph.bridges.length>0);
   for(const bridge of glyph.bridges){assert(bridge.reach);assert(Object.isFrozen(bridge.reach));}
  }
  for(const char of 'BPR8'){
   const glyph=stencilLetterGlyph(char,seed),polygons=glyph.paths.map(vertices);
   for(const bridge of glyph.bridges){
    const x=.1,y=(bridge.at-bridge.nx*x)/bridge.ny;
    assert(inside(polygons,x,y),`${glyph.familyName}/${char}: the opposite stem must survive the local bowl bridge`);
   }
  }
 }
});
