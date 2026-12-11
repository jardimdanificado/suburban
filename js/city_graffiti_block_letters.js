// Original straight-letter faces: rectangular load-bearing bars, large eyes
// and an alternative wide hand with bevelled shoulders. No font outlines.
const G=(width,...paths)=>({width,paths,face:true});
const BLOCK={
 A:G(.78,'M0 1 L.23 0 L.75 0 L1 1 L.72 1 L.65 .73 L.33 .73 L.27 1 Z','M.38 .49 L.6 .49 L.49 .14 Z'),
 B:G(.74,'M0 0 L.79 0 L1 .17 L1 .39 L.85 .49 L1 .6 L1 .83 L.8 1 L0 1 Z','M.28 .2 L.28 .4 L.7 .4 L.72 .2 Z','M.28 .61 L.28 .8 L.72 .8 L.72 .61 Z'),
 C:G(.74,'M1 0 L1 .25 L.29 .25 L.29 .75 L1 .75 L1 1 L.16 1 L0 .84 L0 .16 L.16 0 Z'),
 D:G(.77,'M0 0 L.74 0 L1 .23 L1 .76 L.74 1 L0 1 Z','M.29 .23 L.29 .77 L.64 .77 L.72 .68 L.72 .32 L.64 .23 Z'),
 E:G(.68,'M0 0 L1 0 L1 .24 L.3 .24 L.3 .39 L.85 .39 L.85 .62 L.3 .62 L.3 .76 L1 .76 L1 1 L0 1 Z'),
 F:G(.68,'M0 0 L1 0 L1 .25 L.3 .25 L.3 .42 L.85 .42 L.85 .66 L.3 .66 L.3 1 L0 1 Z'),
 G:G(.78,'M1 0 L1 .24 L.29 .24 L.29 .76 L.73 .76 L.73 .61 L.53 .61 L.53 .41 L1 .41 L1 1 L.15 1 L0 .84 L0 .16 L.15 0 Z'),
 H:G(.76,'M0 0 L.29 0 L.29 .38 L.71 .38 L.71 0 L1 0 L1 1 L.71 1 L.71 .63 L.29 .63 L.29 1 L0 1 Z'),
 I:G(.39,'M0 0 L1 0 L1 .22 L.78 .22 L.78 .78 L1 .78 L1 1 L0 1 L0 .78 L.23 .78 L.23 .22 L0 .22 Z'),
 J:G(.67,'M.04 0 L1 0 L1 .82 L.82 1 L.17 1 L0 .83 L0 .61 L.3 .61 L.3 .76 L.7 .76 L.7 .24 L.04 .24 Z'),
 K:G(.76,'M0 0 L.29 0 L.29 .4 L.68 0 L1 0 L.55 .5 L1 1 L.65 1 L.29 .64 L.29 1 L0 1 Z'),
 L:G(.65,'M0 0 L.31 0 L.31 .75 L1 .75 L1 1 L0 1 Z'),
 M:G(.95,'M0 1 L0 0 L.29 0 L.5 .37 L.71 0 L1 0 L1 1 L.74 1 L.74 .4 L.5 .78 L.26 .4 L.26 1 Z'),
 N:G(.79,'M0 1 L0 0 L.28 0 L.72 .56 L.72 0 L1 0 L1 1 L.73 1 L.28 .44 L.28 1 Z'),
 O:G(.79,'M.17 0 L.83 0 L1 .17 L1 .83 L.83 1 L.17 1 L0 .83 L0 .17 Z','M.29 .24 L.29 .76 L.71 .76 L.71 .24 Z'),
 P:G(.73,'M0 0 L.81 0 L1 .19 L1 .47 L.81 .66 L.29 .66 L.29 1 L0 1 Z','M.29 .23 L.29 .43 L.71 .43 L.71 .23 Z'),
 Q:G(.8,'M.17 0 L.83 0 L1 .17 L1 .83 L.87 .96 L1.08 1.12 L.78 1.13 L.61 1 L.17 1 L0 .83 L0 .17 Z','M.29 .24 L.29 .76 L.45 .76 L.37 .64 L.59 .64 L.71 .75 L.71 .24 Z'),
 R:G(.77,'M0 0 L.81 0 L1 .19 L1 .47 L.8 .64 L1.04 1 L.7 1 L.47 .65 L.29 .65 L.29 1 L0 1 Z','M.29 .23 L.29 .43 L.71 .43 L.71 .23 Z'),
 S:G(.73,'M1 0 L1 .24 L.29 .24 L.29 .39 L.82 .39 L1 .56 L1 .83 L.83 1 L0 1 L0 .76 L.71 .76 L.71 .61 L.17 .61 L0 .44 L0 .17 L.17 0 Z'),
 T:G(.76,'M0 0 L1 0 L1 .25 L.65 .25 L.65 1 L.35 1 L.35 .25 L0 .25 Z'),
 U:G(.77,'M0 0 L.29 0 L.29 .76 L.71 .76 L.71 0 L1 0 L1 .83 L.83 1 L.17 1 L0 .83 Z'),
 V:G(.79,'M0 0 L.29 0 L.5 .72 L.71 0 L1 0 L.7 1 L.3 1 Z'),
 W:G(1.04,'M0 0 L.25 0 L.35 .69 L.5 .31 L.65 .69 L.75 0 L1 0 L.83 1 L.6 1 L.5 .75 L.4 1 L.17 1 Z'),
 X:G(.79,'M0 0 L.31 0 L.5 .31 L.69 0 L1 0 L.66 .5 L1 1 L.68 1 L.5 .69 L.32 1 L0 1 L.34 .5 Z'),
 Y:G(.78,'M0 0 L.32 0 L.5 .34 L.68 0 L1 0 L.65 .6 L.65 1 L.35 1 L.35 .6 Z'),
 Z:G(.74,'M0 0 L1 0 L1 .24 L.37 .76 L1 .76 L1 1 L0 1 L0 .76 L.63 .24 L0 .24 Z'),
 0:G(.73,'M.18 0 L.82 0 L1 .17 L1 .83 L.82 1 L.18 1 L0 .83 L0 .17 Z','M.3 .24 L.3 .76 L.7 .76 L.7 .24 Z'),
 1:G(.48,'M0 .2 L.49 0 L.8 0 L.8 .78 L1 .78 L1 1 L.04 1 L.04 .78 L.47 .78 L.47 .31 L0 .45 Z'),
 2:G(.7,'M0 0 L.83 0 L1 .17 L1 .46 L.3 .78 L1 .78 L1 1 L0 1 L0 .64 L.7 .33 L.7 .23 L0 .23 Z'),
 3:G(.7,'M0 0 L.83 0 L1 .17 L1 .4 L.86 .5 L1 .61 L1 .83 L.83 1 L0 1 L0 .77 L.71 .77 L.71 .61 L.29 .61 L.29 .39 L.71 .39 L.71 .23 L0 .23 Z'),
 4:G(.73,'M.59 0 L.93 0 L.93 .58 L1.05 .58 L1.05 .82 L.93 .82 L.93 1 L.63 1 L.63 .82 L0 .82 L0 .58 Z','M.63 .27 L.3 .58 L.63 .58 Z'),
 5:G(.7,'M0 0 L1 0 L1 .23 L.3 .23 L.3 .39 L.83 .39 L1 .56 L1 .83 L.83 1 L0 1 L0 .77 L.71 .77 L.71 .61 L0 .61 Z'),
 6:G(.73,'M.17 0 L1 0 L1 .24 L.3 .24 L.3 .39 L.83 .39 L1 .56 L1 .83 L.83 1 L.17 1 L0 .83 L0 .17 Z','M.3 .61 L.3 .77 L.71 .77 L.71 .61 Z'),
 7:G(.7,'M0 0 L1 0 L1 .24 L.43 1 L.08 1 L.65 .24 L0 .24 Z'),
 8:G(.73,'M.17 0 L.83 0 L1 .17 L1 .39 L.86 .5 L1 .61 L1 .83 L.83 1 L.17 1 L0 .83 L0 .61 L.14 .5 L0 .39 L0 .17 Z','M.3 .22 L.3 .39 L.7 .39 L.7 .22 Z','M.3 .61 L.3 .78 L.7 .78 L.7 .61 Z'),
 9:G(.73,'M.17 0 L.83 0 L1 .17 L1 .83 L.83 1 L0 1 L0 .76 L.7 .76 L.7 .61 L.17 .61 L0 .44 L0 .17 Z','M.3 .23 L.3 .39 L.7 .39 L.7 .23 Z'),
 '&':G(.8,'M.16 .07 L.64 .07 L.79 .22 L.79 .4 L.58 .54 L.72 .68 L.86 .47 L1.04 .6 L.88 .85 L1.08 1 L.77 1 L.66 .9 L.49 1 L.16 1 L0 .83 L0 .64 L.24 .46 L.08 .3 Z','M.35 .22 L.35 .33 L.44 .41 L.57 .32 L.57 .22 Z','M.31 .62 L.23 .69 L.23 .79 L.46 .79 L.49 .77 Z'),
};

// Squat, open eyes and clipped bar ends form a second hand. Key letters have
// their own construction; the remaining contour corners share its bevel rule.
const WIDE={
 A:G(1.02,'M-.04 1 L.2 .14 L.35 0 L.71 0 L.86 .14 L1.06 1 L.77 1 L.69 .75 L.29 .75 L.22 1 Z','M.36 .5 L.64 .5 L.51 .19 Z'),
 B:G(1.01,'M0 .08 L.08 0 L.79 0 L1 .2 L.94 .43 L.8 .5 L1.02 .65 L.97 .88 L.83 1 L.08 1 L0 .92 Z','M.29 .21 L.29 .4 L.67 .4 L.73 .32 L.68 .21 Z','M.29 .62 L.29 .8 L.69 .8 L.76 .71 L.68 .62 Z'),
 E:G(.96,'M0 .08 L.08 0 L1 0 L.91 .23 L.3 .23 L.3 .4 L.83 .4 L.76 .61 L.3 .61 L.3 .77 L1 .77 L.91 1 L.08 1 L0 .92 Z'),
 M:G(1.2,'M0 1 L0 .08 L.08 0 L.29 0 L.5 .32 L.71 0 L.92 0 L1 .08 L1 1 L.76 1 L.76 .43 L.5 .73 L.24 .43 L.24 1 Z'),
 N:G(1.06,'M0 1 L0 .08 L.08 0 L.27 0 L.75 .6 L.72 0 L.92 0 L1 .08 L1 1 L.74 1 L.25 .41 L.28 1 Z'),
 O:G(1.06,'M.2 0 L.8 0 L1 .2 L1 .8 L.8 1 L.2 1 L0 .8 L0 .2 Z','M.3 .25 L.25 .3 L.25 .7 L.3 .75 L.7 .75 L.75 .7 L.75 .3 L.7 .25 Z'),
 R:G(1.04,'M0 .08 L.08 0 L.79 0 L1 .2 L.96 .45 L.8 .61 L1.04 1 L.71 1 L.46 .65 L.28 .65 L.28 1 L0 1 Z','M.28 .23 L.28 .43 L.66 .43 L.73 .34 L.67 .23 Z'),
 S:G(1.02,'M.17 0 L1 0 L.9 .24 L.31 .24 L.25 .31 L.31 .39 L.81 .39 L1 .58 L1 .81 L.81 1 L0 1 L.1 .76 L.7 .76 L.76 .69 L.69 .61 L.19 .61 L0 .42 L0 .19 Z'),
 U:G(1.04,'M0 0 L.28 0 L.28 .68 L.35 .76 L.65 .76 L.72 .68 L.72 0 L1 0 L1 .8 L.8 1 L.2 1 L0 .8 Z'),
};
function polygon(path){return [...path.matchAll(/[-+]?(?:\d*\.\d+|\d+\.?\d*)\s+[-+]?(?:\d*\.\d+|\d+\.?\d*)/g)].map(m=>{const[x,y]=m[0].split(/\s+/).map(Number);return{x,y};});}
function serialize(points){return points.map((p,i)=>`${i?'L':'M'}${+p.x.toFixed(5)} ${+p.y.toFixed(5)}`).join(' ')+' Z';}
function bevel(path){
 const ps=polygon(path),out=[];
 for(let i=0;i<ps.length;i++){
  const p=ps[i],a=ps[(i+ps.length-1)%ps.length],b=ps[(i+1)%ps.length],before=Math.hypot(p.x-a.x,p.y-a.y),after=Math.hypot(b.x-p.x,b.y-p.y);
  const d=Math.min(.055,before*.2,after*.2);
  out.push({x:p.x+(a.x-p.x)*d/before,y:p.y+(a.y-p.y)*d/before},{x:p.x+(b.x-p.x)*d/after,y:p.y+(b.y-p.y)*d/after});
 }
 return serialize(out);
}
function hash(v){let h=2166136261;for(const c of String(v)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return(h^(h>>>16))>>>0;}
export function blockLetterProfile(writerSeed=0,volume=false){
 const h=hash(`block:${writerSeed}`),family=h&1;
 return{family,archetype:family,familyName:family?'chanfro':'painel',width:.97+((h>>>4)&255)/255*.06,slant:0,
  tracking:(family?.055:.075)+((h>>>13)&255)/255*.016,rise:0,arch:0,flourish:0,
  ...(volume?{depth:{x:(h&2?-.1:.1),y:.13}}:{})};
}
export function blockLetterGlyph(base,writerSeed=0){
 const source=BLOCK[base];if(!source)return null;
 const p=blockLetterProfile(writerSeed),wide=p.family;
 if(!wide)return source;
 return WIDE[base]||{...source,width:source.width*1.24,paths:source.paths.map(bevel)};
}

// Find room inside an eye, including triangular and concave ones. Bounding
// boxes overestimate that room in A, Q and &, closing their eyes on extrusion.
function counterClearance(path){
 const ps=path.filter(c=>c.op==='M'||c.op==='L');
 const xs=ps.map(p=>p.x),ys=ps.map(p=>p.y),minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
 const clearance=(x,y)=>{
  let inside=false,distance=Infinity;
  for(let i=0,j=ps.length-1;i<ps.length;j=i++){
   const a=ps[j],b=ps[i],dx=b.x-a.x,dy=b.y-a.y;
   if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
   distance=Math.min(distance,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));
  }
  return inside?distance:0;
 };
 let best={x:(minX+maxX)/2,y:(minY+maxY)/2,r:0},left=minX,top=minY,w=maxX-minX,h=maxY-minY;
 for(let pass=0;pass<3;pass++){
  for(let iy=0;iy<9;iy++)for(let ix=0;ix<9;ix++){
   const x=left+w*(ix+.5)/9,y=top+h*(iy+.5)/9,r=clearance(x,y);
   if(r>best.r)best={x,y,r};
  }
  w/=4;h/=4;left=best.x-w/2;top=best.y-h/2;
 }
 return best.r;
}

// Fit one projection to the entire inscription, before measuring its extents.
// A fine ampersand can ask for shallower sides; it must not get a different
// vanishing direction from its neighbours. Leave most of each eye open.
export function blockLetterDepth(glyphs,depth){
 let room=Infinity;
 for(const glyph of glyphs)for(const path of glyph.paths.slice(1,glyph.facePathCount))room=Math.min(room,counterClearance(path));
 const length=Math.hypot(depth.x,depth.y),ratio=length?Math.min(1,room*.8/length):0;
 return{x:depth.x*ratio,y:depth.y*ratio};
}

// Actual side planes, including inner walls of counters, not displaced ink.
// All letters share the writer's projection vector. The face remains the front.
export function blockLetterVolume(paths,depth){
 const facets=[];
 for(let index=0;index<paths.length;index++){
  const points=paths[index].filter(c=>c.op==='M'||c.op==='L');
  if(points.length<3)continue;
  let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y;}
  const direction=(area>=0?1:-1)*(index? -1:1);
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(!len)continue;
   const nx=dy*direction/len,ny=-dx*direction/len;
   if(nx*depth.x+ny*depth.y<=1e-8)continue;
   // One light direction for the whole inscription, with ambient fill so
   // right and lower planes remain distinct even when both face away.
   const tone=.57+.24*(-nx*.45-ny*.9);
   facets.push({tone,inner:index>0,path:[{op:'M',x:a.x,y:a.y},{op:'L',x:b.x,y:b.y},{op:'L',x:b.x+depth.x,y:b.y+depth.y},
    {op:'L',x:a.x+depth.x,y:a.y+depth.y},{op:'L',x:a.x,y:a.y}]});
  }
 }
 return facets;
}
