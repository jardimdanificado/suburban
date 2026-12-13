// Local coordinates for organs attached to an axis. Positive lift is vertical,
// lateral is perpendicular to the horizontal direction of the organ.
export const TAU=Math.PI*2;
export const offset=([x,y,z],a,reach,lift=0,lateral=0)=>[
  x+Math.cos(a)*reach-Math.sin(a)*lateral, y+lift, z+Math.sin(a)*reach+Math.cos(a)*lateral
];
export const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const tone=(c,t)=>[c[0]*t,c[1]*t,c[2]*t];

// Sweep a folded profile along a midrib. Each row shares its geometry, UVs,
// colour and wind weights with the following row. The base stays on the stem.
export function ribbon(b,steps,columns,part,section){
  let row=section(0,0);
  for(let i=1;i<=steps;i++){
    const next=section(i/steps,i);
    for(let j=0;j<columns;j++){
      const p=row[j],q=next[j],r=next[j+1],s=row[j+1];
      b.triangle(p.p,q.p,r.p,p.c,false,part,[p.bend,q.bend,r.bend],[p.uv,q.uv,r.uv],[p.c,q.c,r.c]);
      b.triangle(p.p,r.p,s.p,p.c,false,part,[p.bend,r.bend,s.bend],[p.uv,r.uv,s.uv],[p.c,r.c,s.c]);
    }
    row=next;
  }
}

// Blade dimensions are length along the chord and maximum HALF width.
export function lamina(b,base,angle,length,width,incline,color,{
  arch=.14,fold=.17,twist=.09,shape=.65,skew=0,heart=0,fringe=false,part=0,
  ripple=0,vein=null,pattern=null,segments=8,bend=1
}={}){
  const steps=b.mobile?4:fringe?20:segments;
  const reach=length*Math.cos(incline),rise=length*Math.sin(incline);
  const columns=b.mobile||(!vein&&!pattern)?2:4;
  ribbon(b,steps,columns,part,(t,i)=>{
    const wave=Math.sin(t*Math.PI),w=width*wave**shape*(1+skew*(2*t-1));
    const root=offset(base,angle,reach*t,rise*t+arch*length*wave,length*.028*wave);
    const row=[];
    for(let j=0;j<=columns;j++){
      const side=j*2/columns-1,edge=Math.abs(side),outer=edge===1;
      let x=side*w*(vein&&!pattern&&!outer?.16:1);
      if(outer&&i>0&&i<steps){
        if(fringe&&((i+(side>0?1:0))%3===0))x*=.24;
        x*=1+ripple*Math.sin(19*t+side);
      }
      const notch=outer?heart*width*Math.sin(Math.PI*Math.min(t*2.5,1)):0;
      const p=offset(root,angle,-notch*Math.cos(incline),
        x*(twist*(2*t-1)-Math.sign(side)*fold)-notch*Math.sin(incline),x);
      const tint=pattern?pattern(t,side,i):vein&&side===0&&!b.mobile?vein:color;
      const c=tone(tint,(.84+t*.27)*(outer?.91:1.05));
      row.push({p,c,uv:[j/columns,t],bend:t*t*bend});
    }
    return row;
  });
}

export function stem(b,points,r0,r1,color,part=0,sides=5,wood=false){
  const n=points.length-1;
  for(let i=0;i<n;i++){
    const r=r0+(r1-r0)*i/n;
    b.tube(points[i],points[i+1],r,r+(r1-r0)/n,color,b.mobile?3:sides,wood,part,[i/n,(i+1)/n]);
  }
}
