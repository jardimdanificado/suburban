import {MobilitySurface,surfaceGeometry} from './city_mobility_models.js';
import {cc0PropMaterial} from './cc0_surface_textures.js';

// The origin of each bag is the axis of the handlebar, between the stem and grip.
const models=[
  {width:.168,depth:.175,height:.258,mouth:.100,roundness:.90,ink:0x258260},
  {width:.135,depth:.148,height:.307,mouth:.114,roundness:.72,ink:0xb54a37},
  {width:.169,depth:.160,height:.288,mouth:.104,roundness:.49,ink:0x286494},
];
const film=[0xfff9e8,0xbde4ff,0xffd39e,0xc1efcb,0xffc2cd,0xeee2ff];
const arrangements=new WeakMap(),empty=[];
export function handlebarBags(vehicle, id=vehicle.id){
  const kind=vehicle.good;
  if(kind!=='bicicleta'&&kind!=='patinete')return empty;
  const cached=arrangements.get(vehicle);
  if(cached&&cached.id===id&&cached.kind===kind)return cached.bags;
  const bike=kind==='bicicleta';
  let h=Math.imul((id??0)^(bike?0x5ba3:0x9621),0x9e3779b1);
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  h=(h^(h>>>13))>>>0;
  const side=h&1?1:-1,style=(h>>>3)%models.length;
  const bag=(sign,model,tint)=>({style:model,color:film[tint%film.length],x:sign*(bike?.123:.109),y:.78,z:bike?.30-.02*.123/.17:.27});
  const bags=[bag(side,style,h>>>8)];
  // A second purchase occupies the opposite grip and always has a different silhouette.
  if((h&6)===0)bags.push(bag(-side,(style+1+(h>>>21&1))%models.length,h>>>24));
  arrangements.set(vehicle,{kind,id,bags});
  return bags;
}

function fruit(s,x,y,z,r,color){
  const point=(i,k)=>{const a=i*Math.PI/4,b=k*Math.PI/4;return [x+r*Math.cos(a)*Math.cos(b),y+r*Math.sin(b),z+r*Math.sin(a)*Math.cos(b)];};
  for(let i=0;i<8;i++){
    s.tri([x,y-r,z],point(i,-1),point(i+1,-1),color);
    for(let k=-1;k<1;k++)s.quad(point(i,k),point(i,k+1),point(i+1,k+1),point(i+1,k),color);
    s.tri(point(i,1),[x,y+r,z],point(i+1,1),color);
  }
}
function groceries(s,style){
  if(style===0){
    fruit(s,.029,-.133,.039,.037,0xf69c2a);
    fruit(s,-.033,-.136,.019,.035,0xd74430);
    fruit(s,.005,-.132,-.035,.038,0x9cbe3e);
  }else if(style===1){
    // A pair of scored bread rolls tilts away from the handlebar.
    for(const dx of [-.021,.021]){
      const top=dx<0?-.035:-.062,tip=dx<0?.069:.048;
      s.tube([dx,-.17,.013],[dx,top,tip],.020,0xe6a24d,8);
      fruit(s,dx,top,tip,.020,0xe9aa54);
      for(const h of [.016,.038,.060]){
        const z=tip-h*(tip-.013)/(.17+top)+.019;
        s.tube([dx-.011,top-h-.005,z-.002],[dx+.011,top-h+.005,z+.002],.0034,0xffdc89,5);
      }
    }
  }else{
    // A folded carton and a fan of leaves peek through the opening.
    s.box(-.018,-.139,-.022,.064,.104,.054,0xf6f1db);
    s.box(-.018,-.105,-.022,.065,.020,.055,0x408ac5);
    for(const sign of [-1,1])s.quad([-.05,-.087,-.022+sign*.027],[.014,-.087,-.022+sign*.027],[.014,-.067,-.022],[-.05,-.067,-.022],0x78c2ed);
    s.box(-.018,-.063,-.022,.064,.008,.004,0xfff8dc);
    for(let i=-2;i<=2;i++){
      const base=[.014,-.155,.032],ridge=[.014+i*.011,-.088,.060],tip=[.014+i*.022,-.039-.014*Math.abs(i),.078-i*.009];
      for(const sign of [-1,1]){
        const edge=[ridge[0]+sign*.016,ridge[1]-.008,ridge[2]+sign*.003-.011];
        const green=sign<0?0x498648:0x89b947;
        s.tri(base,ridge,edge,green);s.tri(edge,ridge,tip,green);
      }
    }
  }
}

export function shoppingBagSurface(style){
  const {width,depth,height,mouth,roundness,ink}=models[style];
  const s=new MobilitySurface(true),n=16;
  const curve=v=>Math.sign(v)*Math.abs(v)**roundness;
  // Gather the film at the top, leaving the two broad faces lower than the handles.
  function point(i,t){
    const a=i*2*Math.PI/n,c=Math.cos(a),d=Math.sin(a);
    const fullness=style===0?.78+.25*Math.sin(t*Math.PI):.95+.05*Math.sin(t*Math.PI);
    const fold=.048*Math.sin(5*a+style+t*2)+.03*Math.cos(7*a-t*4);
    const radius=fullness+fold-(1-t)**9*.19-t**4*.12;
    return [width*.5*curve(c)*radius,
      -height+t*(height-mouth)-t**4*(.043*d*d+.006*Math.cos(3*a+style)),
      depth*.5*curve(d)*radius+.012*(1-t)];
  }
  const levels=[0,.08,.19,.24,.29,.36,.56,.79,1];
  for(let i=0;i<n;i++){
    s.tri([0,-height,.012],point(i,0),point(i+1,0),0xdddcd4);
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j];
      const print=style===0?j===3||j===5:style===1?j===4||j===6&&i%4<2:j===3||j===4;
      s.quad(point(i,a),point(i,b),point(i+1,b),point(i+1,a),print?ink:0xfffefa);
    }
  }
  // Each strap starts on the actual rim, bends over the bar and returns to
  // the opposite rim. The negative space between the legs stays open.
  for(const side of [-1,1]){
    const edge=side<0?n/2:0;
    const rim=sign=>[point(edge+side*sign,1),point(edge+2*side*sign,1)];
    const band=(y,z,span)=>[[side*(span+.010),y,z],[side*(span-.010),y,z]];
    const strips=[rim(-1),band(-.045,-.025,.030)];
    for(let i=0;i<=6;i++){
      const a=Math.PI*i/6;
      strips.push(band(.014*Math.sin(a),-.014*Math.cos(a),.016));
    }
    strips.push(band(-.045,.025,.030),rim(1));
    for(let i=1;i<strips.length;i++){
      const [a,b]=strips[i-1],[c,d]=strips[i];s.quad(a,b,d,c,0xfffefa);
    }
  }
  groceries(s,style);
  return s.data();
}
export function shoppingBagGeometry(THREE,style){return surfaceGeometry(THREE,shoppingBagSurface(style));}
export function shoppingBagMaterial(THREE,color=0xffffff){
  const material=cc0PropMaterial(THREE,'plastic',color,{side:THREE.DoubleSide,normalStrength:.2});
  material.vertexColors=true;material.roughness=.52;
  return material;
}
// Static models in the animation gallery and on boats use the same arrangement.
export function addHandlebarBags(THREE,group,vehicle){
  for(const bag of handlebarBags(vehicle)){
    const mesh=new THREE.Mesh(shoppingBagGeometry(THREE,bag.style),shoppingBagMaterial(THREE,bag.color));
    mesh.position.set(bag.x,bag.y,bag.z);group.add(mesh);
  }
}
