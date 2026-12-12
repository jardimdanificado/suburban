/**
 * Structural exterior details for the Portuguese family recipes.
 * These are deliberately tied to a saved architectural plan; a colour or
 * facade motif alone must never turn an urban shell into a rural estate.
 */
function mesh(THREE,root,geometry,material,x,y,z,rotationY=0){
  const item=new THREE.Mesh(geometry,material);item.position.set(x,y,z);item.rotation.y=rotationY;item.castShadow=true;item.receiveShadow=true;root.add(item);return item;
}
function mat(THREE,color){return new THREE.MeshLambertMaterial({color});}
function safeNumber(value,fallback){return Number.isFinite(Number(value))?Number(value):fallback;}

export function addEstateStructuralDetails(THREE,root,b,style,plan){
  if(!THREE||!root||!b||!style||!plan)return;
  const trim=style.trim??0xe6d9bd,accent=style.accent??0x8b5b43,wood=0x76533b,roof=style.roof??0x754336;
  const W=safeNumber(b.width,0),D=safeNumber(b.depth,0),H=plan.singleStorey?3.2:safeNumber(b.floors,1)*3.2;
  const entry=plan.entrySide||'front';
  if(plan.kind==='rural'){
    const p=plan.porch,depth=safeNumber(p?.depth,1),axisX=entry==='front'||entry==='back';
    const span=axisX?W:D,wall=entry==='front'?D-depth:entry==='back'?depth:entry==='left'?depth:W-depth;
    const postCount=Math.max(2,Math.ceil(span/1.5)+1),postMat=mat(THREE,wood),trimMat=mat(THREE,trim),roofMat=mat(THREE,roof);
    // Deep alpendre: deck, repeated timber posts and a visible tie beam.
    if(axisX){
      mesh(THREE,root,new THREE.BoxGeometry(span+.16,.10,depth+.12),wood===0?trimMat:postMat,W/2,.08,entry==='front'?D-depth/2:depth/2);
      for(let i=0;i<postCount;i++){const along=i*(span/(postCount-1));mesh(THREE,root,new THREE.BoxGeometry(.11,1.72,.11),postMat,along,.86,entry==='front'?D-depth*.55:depth*.55);}
      mesh(THREE,root,new THREE.BoxGeometry(span+.12,.12,.14),trimMat,W/2,1.7,entry==='front'?D-depth*.55:depth*.55);
      mesh(THREE,root,new THREE.BoxGeometry(span+.18,.08,depth+.14),roofMat,W/2,1.78,entry==='front'?D-depth*.5:depth*.5);
    }else{
      mesh(THREE,root,new THREE.BoxGeometry(depth+.12,.10,span+.16),postMat,entry==='left'?depth*.5:W-depth*.5,.08,D/2);
      for(let i=0;i<postCount;i++){const along=i*(span/(postCount-1));mesh(THREE,root,new THREE.BoxGeometry(.11,1.72,.11),postMat,entry==='left'?depth*.55:W-depth*.55,.86,along);}
      mesh(THREE,root,new THREE.BoxGeometry(.14,.12,span+.12),trimMat,entry==='left'?depth*.55:W-depth*.55,1.7,D/2);
      mesh(THREE,root,new THREE.BoxGeometry(depth+.14,.08,span+.18),roofMat,entry==='left'?depth*.5:W-depth*.5,1.78,D/2);
    }
  } else if(plan.kind==='quinta'){
    const court=plan.courtyard, x0=court?.x??1,y0=court?.y??1,x1=x0+(court?.width??1),y1=y0+(court?.depth??1),inner=mat(THREE,trim),stone=mat(THREE,accent);
    // A quinta's court is legible as an inward-facing arcade, not a random
    // balcony on the street facade. Keep the gate side open.
    const post=({x,z})=>mesh(THREE,root,new THREE.CylinderGeometry(.10,.13,1.72,6),inner,x,.86,z);
    const gate=entry==='front'?'south':entry==='back'?'north':entry==='left'?'west':'east';
    for(let x=x0+.1;x<x1-.05;x+=.85){if(gate==='south'||gate==='north')continue;post({x,z:y0});post({x,z:y1});}
    for(let z=y0+.1;z<y1-.05;z+=.85){if(gate==='west'||gate==='east')continue;post({x:x0,z});post({x:x1,z});}
    mesh(THREE,root,new THREE.CylinderGeometry(.28,.35,.08,8),stone,(x0+x1)/2,.05,(y0+y1)/2);
  } else if(plan.kind==='terrea'){
    // Low one-storey parapet/cornice and a threshold plinth make the height
    // constraint readable even when the source save had extra empty floors.
    const low=mat(THREE,trim),edge=mat(THREE,accent);
    mesh(THREE,root,new THREE.BoxGeometry(W+.14,.12,.18),low,W/2,H-.22,D+.08);
    mesh(THREE,root,new THREE.BoxGeometry(W+.24,.10,.25),edge,W/2,.06,D+.10);
  } else if(plan.kind==='acores'){
    const quoins=mat(THREE,accent),wash=mat(THREE,trim),count=Math.max(3,Math.ceil(H/.5));
    // Alternating corner blocks and a lower annex lintel provide a genuine
    // gable-end/annex reading without claiming a specific island exemplar.
    for(const [x,z] of [[.12,.12],[W-.12,.12],[.12,D-.12],[W-.12,D-.12]])for(let i=0;i<count;i++)mesh(THREE,root,new THREE.BoxGeometry(.18,.24,.18),i%2?wash:quoins,x,i*.5+.15,z);
    const annex=safeNumber(plan.annex?.depth,1),axisX=entry==='front'||entry==='back';
    if(axisX)mesh(THREE,root,new THREE.BoxGeometry(W*.72,.12,.12),wash,W/2,1.55,entry==='front'?annex-.04:D-annex+.04);
    else mesh(THREE,root,new THREE.BoxGeometry(.12,.12,D*.72),wash,entry==='left'?annex-.04:W-annex+.04,1.55,D/2);
  }
}
