import {CITIZEN_BODY_FACE_COUNT} from './city_garment_faces.js';

export const TOP_PIECES=new Set(['camiseta','camisa','camisa social','camisa estampada','regata']);
const MIRROR=123,FAT_SAMPLES=[-.42,0,.7,1.8];
// Anatomical panels retain their identity when an OBJ export changes the
// diagonal of a quad. Vertex incidence, rather than posed coordinates, names
// the corners and keeps every garment pose in the same order.
const PANELS=[[9,10],[11,12],[48,49],[50,62,63],[51,52],[53,64,65],[66,67],[68,69],[70,71],[72,73],[74,75],[76,77],[78,79],[80,81],[94,95],[96,97],[98,99],[100],[101,102],[103,104],[105,106],[107,108],[109,110],[111,112],[113,114],[115,116],[117,118],[119,120],[121,122]];
const add=(a,b)=>a.map((n,i)=>n+b[i]),sub=(a,b)=>a.map((n,i)=>n-b[i]),mul=(a,s)=>a.map(n=>n*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length=a=>Math.hypot(...a),unit=a=>mul(a,1/(length(a)||1));
const mean=items=>mul(items.reduce((a,b)=>add(a,b),[0,0,0]),1/items.length);
const sample=(a,fat)=>add(a.p,mul(a.d,fat));
const edgeKey=(a,b)=>[a,b].sort().join('|');

function anatomy(data,morphVertex){
  if(data.positions.length/9!==CITIZEN_BODY_FACE_COUNT)throw Error('Topologia incompatível com a camisa');
  const vertices=new Map(),groups=[];
  for(let side=0;side<2;side++)for(const faces of PANELS){
    const triangles=faces.map(face=>[0,3,6].map(corner=>{
      const at=(face+side*MIRROR)*9+corner,p=Array.from(data.positions.subarray(at,at+3)),key=p.join(',');
      let vertex=vertices.get(key);if(!vertex){vertex={p,d:morphVertex(p),groups:new Set()};vertices.set(key,vertex);}
      vertex.groups.add(groups.length);return vertex;
    }));
    groups.push({faces:faces.map(face=>face+side*MIRROR),triangles});
  }
  const byId=new Map();
  for(const vertex of vertices.values()){vertex.id=[...vertex.groups].sort((a,b)=>a-b).join(',');byId.set(vertex.id,vertex);}
  for(const group of groups){
    const edges=new Map();
    for(const triangle of group.triangles)for(let i=0;i<3;i++){
      const a=triangle[i],b=triangle[(i+1)%3],key=edgeKey(a.id,b.id),edge=edges.get(key)||{a,b,count:0};
      edge.count++;edges.set(key,edge);
    }
    const boundary=[...edges.values()].filter(edge=>edge.count===1),next=new Map(boundary.map(edge=>[edge.a.id,edge.b]));
    const start=boundary.map(edge=>edge.a).sort((a,b)=>a.id.localeCompare(b.id))[0],ordered=[start];
    while(ordered.length<boundary.length){const point=next.get(ordered.at(-1).id);if(!point)throw Error('Painel de camisa aberto');ordered.push(point);}
    group.vertices=ordered;
  }
  return {groups,byId};
}

/** An independent cloth shell, bound to anatomical panels with regional ease.
 * Short sleeves end at the upper elbow; the lower edge is one shirt
 * hem around both hips, rather than the two leg openings of the body mesh. */
export function fittedTopSurface(data,piece='camiseta',morphVertex=()=>[0,0,0],options={}){
  if(!TOP_PIECES.has(piece))throw Error('Peça incompatível com a modelagem de camisa');
  const {groups,byId}=anatomy(data,morphVertex),short=piece==='camiseta',sleeveless=piece==='regata',tucked=!!options.tuckedMask;
  const panels=[],bodyMask=new Uint8Array(CITIZEN_BODY_FACE_COUNT),bindings=new Map();
  const bind=vertex=>{let point=bindings.get(vertex.id);if(!point){point={...vertex,p:[...vertex.p],d:[...vertex.d],constraints:[],ease:0};bindings.set(vertex.id,point);}return point;};
  for(let side=0;side<2;side++){
    const offset=side*PANELS.length;
    for(let i=0;i<PANELS.length;i++){
      if(i>=2&&i<=5)continue; // Replace the pelvis with a single hanging hem.
      if(i===1||i===28){
        const ids=i===1?['1,26,30,55','1,18,19,28','1,16,19,26']:['1,18,19,28','23,28,52,57','17,18,21,23,28'];
        // Mirroring group labels wraps to the opposite anatomical half.
        const vertices=ids.map(id=>byId.get(side?id.split(',').map(Number).map(n=>(n+PANELS.length)%(2*PANELS.length)).sort((a,b)=>a-b).join(','):id));
        if(vertices.some(v=>!v))throw Error('Gola da camisa sem âncora anatômica');
        const triangle=vertices.map(bind);if(side)triangle.reverse();
        panels.push({vertices:triangle,source:[triangle],region:'neck'});bodyMask[(i===1?12:122)+side*MIRROR]=1;continue;
      }
      const arm=i>=6&&i<=15,shoulder=i>=16&&i<=19;
      if(sleeveless&&(arm||shoulder))continue;
      if(short&&(i>=6&&i<=9||i===14||i===15))continue;
      const group=groups[i+offset],vertices=group.vertices.map(bind);
      panels.push({vertices,source:group.triangles,region:arm?'arm':shoulder?'shoulder':'torso'});
      for(const face of group.faces)bodyMask[face]=1;
    }
  }
  const waistIds=['5,25,34,54','4,5,20,25','2,4,20,27','0,2,3,27','0,3,29,32','29,31,32,56','31,33,49,56','33,34,49,54'];
  const waist=waistIds.map(id=>bind(byId.get(id)));
  const pelvisFaces=[48,49,50,51,52,53,62,63,64,65];
  for(const side of [0,MIRROR])for(const face of pelvisFaces)if(!options.tuckedMask?.[face+side])bodyMask[face+side]=1;
  if(tucked){
    for(let face=0;face<bodyMask.length;face++)if(options.tuckedMask[face])bodyMask[face]=0;
  }else{
    const pelvis=groups.filter((g,i)=>i%PANELS.length>=2&&i%PANELS.length<=5).flatMap(g=>g.vertices);
    const waistCenter={p:mean(waist.map(v=>v.p)),d:mean(waist.map(v=>v.d))};
    const hipCenter={p:mean(pelvis.map(v=>v.p)),d:mean(pelvis.map(v=>v.d))};
    const down={p:mul(sub(hipCenter.p,waistCenter.p),1.8),d:mul(sub(hipCenter.d,waistCenter.d),1.8)};
    const hem=waist.map((point,i)=>{
      const p=add(point.p,down.p),d=add(point.d,down.d),vertex={id:'hem:'+i,p,d,groups:new Set(),constraints:[],ease:0};bindings.set(vertex.id,vertex);return vertex;
    });
    for(let i=0;i<waist.length;i++){const next=(i+1)%waist.length;panels.push({vertices:[waist[i],waist[next],hem[next],hem[i]],region:'hem'});}
  }
  // Solve one shared displacement at every seam. Each adjacent panel gets
  // clearance at several body weights; the resulting shell and its binding
  // remain linear, matching the instanced GPU weight morph.
  for(const panel of panels){
    const ease=panel.region==='neck'?.0045:panel.region==='shoulder'?.007:panel.region==='arm'?.009:panel.region==='hem'?.014:piece==='camisa social'?.011:.016;
    panel.ease=ease;for(const point of panel.vertices)point.ease=Math.max(point.ease,ease);
    for(const fat of FAT_SAMPLES){
      const faces=panel.source||[[panel.vertices[0],panel.vertices[1],panel.vertices.at(-1)]];
      for(const face of faces){
        const points=face.map(point=>sample(point,fat)),normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
        for(const point of panel.vertices)if(!panel.source||face.some(vertex=>vertex.id===point.id))point.constraints.push({normal,ease});
      }
    }
  }
  // A cuff sits beside exposed skin. Its fold must clear that neighboring
  // anatomical panel as well, especially when an elbow bends toward it.
  const incident=new Map();
  for(let face=0;face<CITIZEN_BODY_FACE_COUNT;face++){
    const points=[0,3,6].map(corner=>{const at=face*9+corner,p=Array.from(data.positions.subarray(at,at+3));return {p,d:morphVertex(p)};});
    const normals=FAT_SAMPLES.map(fat=>{
      const posed=points.map(vertex=>sample(vertex,fat));return unit(cross(sub(posed[1],posed[0]),sub(posed[2],posed[0])));
    });
    for(const point of points){const id=point.p.join(','),faces=incident.get(id)||[];faces.push(normals);incident.set(id,faces);}
  }
  for(const point of bindings.values()){
    for(let i=0;i<FAT_SAMPLES.length;i++)for(const normals of incident.get(point.p.join(','))||[])point.constraints.push({normal:normals[i],ease:.001});
    let offset=mul(unit(mean(point.constraints.map(c=>c.normal))),point.ease);
    for(let pass=0;pass<12;pass++)for(const {normal,ease}of point.constraints){const gap=ease-dot(offset,normal);if(gap>0)offset=add(offset,mul(normal,gap));}
    // Deep armpits have opposed normals; cap local ease instead of producing
    // a spike, while keeping all of the connected seam vertices identical.
    if(length(offset)>point.ease*2.5)offset=mul(offset,point.ease*2.5/length(offset));
    point.outer={p:add(point.p,offset),d:point.d};
  }
  const positions=[],normals=[],morphDeltas=[],normalLinear=[],normalQuadratic=[],edges=new Map(),printRegions=[];
  const triangle=(a,b,c,region)=>{
    printRegions.push(region);
    const u=sub(b.p,a.p),v=sub(c.p,a.p),du=sub(b.d,a.d),dv=sub(c.d,a.d),normal=cross(u,v),area=length(normal);
    const scale=1/Math.max(area,1e-15),n=mul(normal,scale),linear=mul(add(cross(du,v),cross(u,dv)),scale),quadratic=mul(cross(du,dv),scale);
    for(const point of [a,b,c]){positions.push(...point.p);normals.push(...n);morphDeltas.push(...point.d);normalLinear.push(...linear);normalQuadratic.push(...quadratic);}
  };
  for(const panel of panels){
    const center={p:mean(panel.vertices.map(v=>v.outer.p)),d:mean(panel.vertices.map(v=>v.outer.d))};
    // A twisted anatomical quad can put its mean beneath the original
    // diagonal. Fit the cloth's own center beyond both body triangles.
    const constraints=[];
    for(const fat of FAT_SAMPLES)for(const face of panel.source||[]){
      const points=face.map(point=>sample(point,fat)),normal=unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
      constraints.push({normal,anchor:points[0],center:sample(center,fat)});
    }
    let offset=[0,0,0];
    for(let pass=0;pass<8;pass++)for(const {normal,anchor,center:posedCenter}of constraints){
      const gap=panel.ease-dot(sub(add(posedCenter,offset),anchor),normal);
      if(gap>0)offset=add(offset,mul(normal,gap));
    }
    if(length(offset)>.04)offset=mul(offset,.04/length(offset));
    center.p=add(center.p,offset);
    for(let i=0;i<panel.vertices.length;i++){
      const a=panel.vertices[i],b=panel.vertices[(i+1)%panel.vertices.length],key=edgeKey(a.id,b.id),edge=edges.get(key)||{a,b,count:0};edge.count++;edges.set(key,edge);
      triangle(a.outer,b.outer,center,panel.region==='arm'||panel.region==='shoulder'?2:0);
    }
  }
  const shellTriangleCount=positions.length/9;
  // Narrow return faces finish the collar, sleeves and hem, without capping
  // their openings. They also hide the clearance when viewed from below.
  for(const {a,b,count}of edges.values())if(count===1){triangle(b.outer,a.outer,a,3);triangle(b.outer,a,b,3);}
  return {positions:new Float32Array(positions),normals:new Float32Array(normals),morphDeltas:new Float32Array(morphDeltas),normalLinear:new Float32Array(normalLinear),normalQuadratic:new Float32Array(normalQuadratic),bodyMask,shellTriangleCount,printRegions:Uint8Array.from(printRegions)};
}
