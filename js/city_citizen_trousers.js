import {CITIZEN_BODY_FACE_COUNT} from './city_garment_faces.js';

export const TROUSER_PIECES=new Set(['calça','calça social']);
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const PELVIS=[...range(48,53),...range(62,65)],THIGH=range(1,8),KNEE=range(44,47),SHIN=range(54,61),FOOT=range(35,43);
const MIRROR=123,FAT_MIN=-.42,FAT_MAX=1.8;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length=p=>Math.hypot(...p),unit=p=>mul(p,1/(length(p)||1));
const mean=points=>mul(points.reduce((sum,p)=>add(sum,p),[0,0,0]),1/points.length);
const sample=(a,fat)=>add(a.p,mul(a.d,fat));

/** Anatomical panels keep their corner order when OBJ exports flip diagonals. */
function trouserPanels(data,morphVertex){
  if(data.positions.length/9!==CITIZEN_BODY_FACE_COUNT)throw Error('Topologia incompatível com a calça');
  const vertices=new Map(),faces=[];
  for(let face=0;face<CITIZEN_BODY_FACE_COUNT;face++){
    const ids=[];
    for(let corner=0;corner<3;corner++){
      const at=face*9+corner*3,p=Array.from(data.positions.subarray(at,at+3)),id=p.join(',');
      if(!vertices.has(id))vertices.set(id,{p,d:morphVertex(p)});
      ids.push(id);
    }
    faces.push(ids);
  }
  const members=ids=>new Set(ids.flatMap(face=>faces[face]));
  const intersect=(...sets)=>{
    const found=[...sets[0]].filter(id=>sets.every(set=>set.has(id)));
    if(found.length!==1)throw Error(`Âncora anatômica da calça inválida: ${found.length}`);
    return vertices.get(found[0]);
  };
  const nodes=[],triangles=[],borders=[],nodeIds=new Map();
  const node=(anchor,ease)=>{
    // Mirrored exports can differ in the last decimal at their central seam.
    const key=anchor.p.map(v=>Math.round(v*1e6)).join(',');
    if(!nodeIds.has(key)){nodeIds.set(key,nodes.length);nodes.push({...anchor,ease});}
    const id=nodeIds.get(key);nodes[id].ease=Math.min(nodes[id].ease,ease);return id;
  };
  const tri=(a,b,c)=>triangles.push([a,b,c]);
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
  const side=offset=>{
    const group=ids=>members(ids.map(id=>id+offset)),pelvis=group(PELVIS),knee=group(KNEE),foot=group(FOOT);
    const backOuter=group([1,2]),backInner=group([3,4]),frontInner=group([5,6]),frontOuter=group([7,8]);
    const ring=set=>[intersect(backOuter,frontOuter,set),intersect(backOuter,backInner,set),intersect(backInner,frontInner,set),intersect(frontInner,frontOuter,set)];
    const hip=ring(pelvis),upper=ring(knee);
    const calfFrontInner=group([54,55]),calfFrontOuter=group([56,57]),calfBackInner=group([58,59]),calfBackOuter=group([60,61]);
    const lower=[upper[0],intersect(group([44,45]),calfBackInner,calfBackOuter),upper[2],intersect(group([46,47]),calfFrontInner,calfFrontOuter)];
    const ankle=[intersect(calfFrontOuter,calfBackOuter,foot),intersect(calfBackInner,calfBackOuter,foot),intersect(calfFrontInner,calfBackInner,foot),intersect(calfFrontInner,calfFrontOuter,foot)];
    const thigh=group(THIGH),notThigh=new Set([...pelvis].filter(id=>!thigh.has(id)));
    const crotch=intersect(group([62,63]),group([64,65]),notThigh);
    const waistSet=new Set([...notThigh].filter(id=>id!==crotch.p.join(',')));
    const opposite=offset===0?MIRROR:0;
    const waist=[intersect(group([48,49]),group([51,52,53]),waistSet),intersect(group([48,49]),group([50,62,63]),waistSet),intersect(group([62,63]),members([62+opposite,63+opposite]),waistSet),intersect(group([51,52,53]),group([64,65]),waistSet),intersect(group([64,65]),members([64+opposite,65+opposite]),waistSet)];
    const h=hip.map(a=>node(a,.010)),u=upper.map(a=>node(a,.015)),l=lower.map(a=>node(a,.016)),a=ankle.map(p=>node(p,.016));
    const w=waist.map(p=>node(p,.005)),c=node(crotch,.006);
    // The waist is closed around the hips; the legs remain separate through
    // the crotch. These are cloth panels, not copies of the body's triangles.
    quad(w[0],w[1],h[1],h[0]);
    tri(h[2],h[1],w[1]);
    quad(w[3],w[0],h[0],h[3]);
    tri(w[3],h[3],h[2]);
    quad(w[1],w[2],c,h[2]);
    quad(w[4],w[3],h[2],c);
    for(let i=0;i<4;i++){const next=(i+1)%4;quad(h[i],h[next],u[next],u[i]);}
    tri(u[1],l[1],u[0]);tri(u[2],l[1],u[1]);
    tri(u[0],l[3],u[3]);tri(u[3],l[3],u[2]);
    for(let i=0;i<4;i++){const next=(i+1)%4;quad(l[i],l[next],a[next],a[i]);}
    for(let i=0;i<4;i++)borders.push([a[(i+1)%4],a[i]]);
    borders.push([w[0],w[1]],[w[1],w[2]],[w[3],w[0]],[w[4],w[3]]);
    return offset;
  };
  side(0);
  const leftCount=triangles.length;side(MIRROR);
  // The mirrored anatomical sequence has the opposite winding.
  for(let i=leftCount;i<triangles.length;i++)triangles[i].reverse();
  for(let i=8;i<borders.length;i++)borders[i].reverse();
  return {nodes,triangles,borders};
}

/** A pose-bound cloth shell with ease, rounded panels and folded openings. */
export function fittedTrouserSurface(data,piece='calça',morphVertex=()=>[0,0,0]){
  if(!TROUSER_PIECES.has(piece))throw Error(`Modelagem de calça desconhecida: ${piece}`);
  const {nodes,triangles,borders}=trouserPanels(data,morphVertex);
  const offsets=fat=>{
    const normals=nodes.map(()=>[0,0,0]),incident=nodes.map(()=>[]);
    for(const ids of triangles){
      const [a,b,c]=ids.map(id=>sample(nodes[id],fat)),n=unit(cross(sub(b,a),sub(c,a)));
      for(const id of ids){normals[id]=add(normals[id],n);incident[id].push(n);}
    }
    return nodes.map((point,i)=>{
      const direction=unit(normals[i]),ease=point.ease*(piece==='calça social'?.85:1);
      // Mitre the smooth seam far enough to clear each adjoining panel.
      // Keeping a bounded offset matters around the folded seated crotch.
      const alignment=Math.max(.4,Math.min(...incident[i].map(n=>dot(n,direction))));
      return add(sample(point,fat),mul(direction,ease/alignment));
    });
  };
  const low=offsets(FAT_MIN),high=offsets(FAT_MAX);
  const outer=nodes.map((point,i)=>{const d=mul(sub(high[i],low[i]),1/(FAT_MAX-FAT_MIN));return {p:sub(low[i],mul(d,FAT_MIN)),d};});
  const midpoint=(a,b)=>({p:mul(add(a.p,b.p),.5),d:mul(add(a.d,b.d),.5)});
  const positions=[],normals=[],morphDeltas=[],normalLinear=[],normalQuadratic=[];
  const triangle=(a,b,c)=>{
    const u=sub(b.p,a.p),v=sub(c.p,a.p),du=sub(b.d,a.d),dv=sub(c.d,a.d),raw=cross(u,v),area=length(raw);
    if(area<1e-12)throw Error('Painel da calça degenerado');
    const n=mul(raw,1/area),linear=mul(add(cross(du,v),cross(u,dv)),1/area),quadratic=mul(cross(du,dv),1/area);
    for(const point of [a,b,c]){positions.push(...point.p);normals.push(...n);morphDeltas.push(...point.d);normalLinear.push(...linear);normalQuadratic.push(...quadratic);}
  };
  for(const ids of triangles){
    const [a,b,c]=ids.map(id=>outer[id]),ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
    triangle(a,ab,ca);triangle(ab,b,bc);triangle(ca,bc,c);triangle(ab,bc,ca);
  }
  const shellTriangleCount=positions.length/9;
  // Fold each opening inward to its anatomical boundary. This gives the
  // waistband and both hems visible thickness without capping a leg opening.
  for(const [i,j] of borders){
    const a=outer[i],b=outer[j],innerA=nodes[i],innerB=nodes[j];
    const middle=midpoint(a,b);
    triangle(a,innerA,innerB);triangle(a,innerB,middle);triangle(middle,innerB,b);
  }
  const bodyMask=new Uint8Array(CITIZEN_BODY_FACE_COUNT);
  for(const face of [...PELVIS,...THIGH,...KNEE,...SHIN]){bodyMask[face]=1;bodyMask[face+MIRROR]=1;}
  return {positions:new Float32Array(positions),normals:new Float32Array(normals),morphDeltas:new Float32Array(morphDeltas),normalLinear:new Float32Array(normalLinear),normalQuadratic:new Float32Array(normalQuadratic),bodyMask,shellTriangleCount};
}
