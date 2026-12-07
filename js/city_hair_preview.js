import {hairSurface,citizenHairFrame} from './city_hair_geometry.js';
import {parseCitizenOBJ} from './city_citizen_models.js';

let head=null,loading=null;
const portraits=new Map();
function loadHead(){
  if(loading||typeof fetch!=='function')return;
  loading=fetch(new URL('../data/animals/humano/idle/0.obj',import.meta.url)).then(response=>{
    if(!response.ok)throw Error('Prévia indisponível');return response.text();
  }).then(text=>{
    const data=parseCitizenOBJ(text),frame=citizenHairFrame(data),p=data.positions,triangles=[];
    for(let face=0;face<246;face++)if(face>=11&&face<=34||face===121||face>=134&&face<=157||face===244){
      for(let i=face*9;i<face*9+9;i+=3){
        const x=p[i]-frame.position.x,y=p[i+1]-frame.position.y,z=p[i+2]-frame.position.z;
        triangles.push((x*frame.right.x+y*frame.right.y+z*frame.right.z)/frame.scale.x,(x*frame.up.x+y*frame.up.y+z*frame.up.z)/frame.scale.y,(x*frame.forward.x+y*frame.forward.y+z*frame.forward.z)/frame.scale.z);
      }
    }
    head=new Float32Array(triangles);portraits.clear();
  }).catch(()=>{});
}
function shade(hex,factor){
  const color=typeof hex==='number'?hex:Number.parseInt(hex.slice(1),16);
  return `rgb(${[16,8,0].map(shift=>Math.min(255,Math.round((color>>shift&255)*factor))).join(',')})`;
}
function portrait(hair,skin){
  const key=`${hair.style}:${hair.color}:${skin}:${!!head}`;
  if(portraits.has(key))return portraits.get(key);
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=155;
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  ctx.fillStyle='#e6e3d6';ctx.fillRect(0,0,320,155);
  if(head){
    const surface=hairSurface(hair.style),objects=[{p:head,color:skin},{p:surface.positions,color:hair.color}];
    for(const [view,yaw]of [.48,Math.PI/2].entries()){
      const cos=Math.cos(yaw),sin=Math.sin(yaw),faces=[];
      for(const {p,color}of objects)for(let i=0;i<p.length;i+=9){
        const points=[];for(let k=0;k<9;k+=3){const x=p[i+k],y=p[i+k+1],z=p[i+k+2];points.push([x*cos-z*sin,y,x*sin+z*cos]);}
        const [a,b,c]=points,u=b.map((v,k)=>v-a[k]),v=c.map((n,k)=>n-a[k]),normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal)||1;
        faces.push({points,depth:(a[2]+b[2]+c[2])/3,color:shade(color,.68+.40*Math.abs((normal[0]*-.3+normal[1]*.6+normal[2]*.7)/length))});
      }
      faces.sort((a,b)=>a.depth-b.depth);
      for(const face of faces){ctx.fillStyle=face.color;ctx.beginPath();face.points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](80+view*160+x*240,54-y*240));ctx.closePath();ctx.fill();}
    }
  }else{ctx.fillStyle='#68675b';ctx.font='13px sans-serif';ctx.textAlign='center';ctx.fillText('Carregando prévia…',160,70);}
  ctx.fillStyle='#555c50';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('Frente e lateral',160,147);
  if(portraits.size>=24)portraits.delete(portraits.keys().next().value);portraits.set(key,canvas);return canvas;
}
/** Draw the selected silhouette without creating another WebGL renderer. */
export function drawHairPreview(page,citizen,hair){
  loadHead();const image=portrait(hair,citizen.entity?.properties?.render?.color??0xb9815f),width=Math.min(320,page.w),height=width*155/320;
  if(image&&page.visible(height))page.ui.ctx.drawImage(image,page.x+(page.w-width)/2,page.y,width,height);
  page.space(height+5);
}
