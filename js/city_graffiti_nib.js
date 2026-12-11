// A broad nib is an oriented contact, not a round line whose width changes
// with travel direction. Sweep its fixed-angle footprint along each trajectory.
// Its diagonal fits the declared isotropic envelope (maximum width / 2).
function hull(points){
 const ps=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 if(ps.length<3)return ps;
 const low=[],high=[];
 for(const p of ps){while(low.length>1&&cross(low.at(-2),low.at(-1),p)<=0)low.pop();low.push(p);}
 for(let i=ps.length-1;i>=0;i--){const p=ps[i];while(high.length>1&&cross(high.at(-2),high.at(-1),p)<=0)high.pop();high.push(p);}
 return low.slice(0,-1).concat(high.slice(0,-1));
}
function footprint(point,width,angle,aspect){
 const r=Math.max(0,width)/(2*Math.hypot(1,aspect)),ux=Math.cos(angle)*r,uy=Math.sin(angle)*r,vx=-uy*aspect,vy=ux*aspect;
 return[{x:point.x-ux-vx,y:point.y-uy-vy},{x:point.x+ux-vx,y:point.y+uy-vy},
  {x:point.x+ux+vx,y:point.y+uy+vy},{x:point.x-ux+vx,y:point.y-uy+vy}];
}
/** Pure swept-contact geometry. Useful for checking nib projection and bounds.
 * Widths are full contact diagonals in canvas pixels, supplied by the material.
 * Each polygon is convex and has the same winding, so a single nonzero fill
 * unions adjoining intervals without depositing darker seams at every sample. */
export function graffitiNibPolygons(entries,plan){
 const angle=Number.isFinite(plan.writer?.nibAngle)?plan.writer.nibAngle:Math.PI/6;
 const aspect=Math.max(.025,Math.min(.18,Number.isFinite(plan.writer?.nibAspect)?plan.writer.nibAspect:.07));
 return entries.map(entry=>{
  const polygons=[];let previous=null;
  for(let i=0;i<entry.points.length;i++){
   const p=entry.points[i],w=Number.isFinite(entry.widths?.[i])?entry.widths[i]:entry.width??plan.strokeWidth;
   const current=footprint(p,Math.max(0,Math.min(w,plan.strokeWidth||w)),angle,aspect);
   polygons.push(previous?hull(previous.concat(current)):current);previous=current;
  }
  return polygons;
 });
}

export function drawGraffitiNib(ctx,entries,plan,ink,alpha=1){
 const geometry=graffitiNibPolygons(entries,plan);
 ctx.save();
 try{
  ctx.fillStyle=ink;ctx.globalAlpha=alpha;
  for(const polygons of geometry){
   ctx.beginPath();
   for(const ps of polygons){
    if(!ps.length)continue;ctx.moveTo(ps[0].x,ps[0].y);
    for(let i=1;i<ps.length;i++)ctx.lineTo(ps[i].x,ps[i].y);
    ctx.closePath?.();
   }
   ctx.fill();
  }
 }finally{ctx.restore();}
 return plan;
}
