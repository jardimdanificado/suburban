// Small reusable props and pixel glyphs for world-space event reactions.
import {CITY_EVENT_FONT_PIXEL as FONT_PIXEL,CITY_EVENT_FONT_GLYPHS as GLYPHS} from './city_event_effect_font.js?v=event-sans-ofl-1';
function extrude(THREE,points,depth=.035){
  const shape=new THREE.Shape();shape.moveTo(...points[0]);for(const point of points.slice(1))shape.lineTo(...point);shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1});geometry.translate(0,0,-depth/2);return geometry;
}

export function cityEventTextLayout(text,size=1){
  const chars=[...String(text)],width=char=>(GLYPHS[char]?.rows[0].length??0)*FONT_PIXEL;
  // Reserve one pixel for the crisp drop shadow between glyphs.
  const total=chars.reduce((sum,char)=>sum+width(char)+FONT_PIXEL,0);
  let cursor=-total/2;
  return chars.map(char=>{const offset=(cursor+width(char)/2)*size;cursor+=width(char)+FONT_PIXEL;return {char,offset};});
}

function glyphGeometry(THREE,{rows,shadow}){
  const positions=[],normals=[],colors=[],width=rows[0].length,height=rows.length;
  const quad=(x,y,z,tint)=>{
    const x0=(x-width/2)*FONT_PIXEL,x1=x0+FONT_PIXEL,y1=(height/2-y)*FONT_PIXEL,y0=y1-FONT_PIXEL;
    positions.push(x0,y0,z,x1,y0,z,x1,y1,z,x0,y0,z,x1,y1,z,x0,y1,z);
    for(let i=0;i<6;i++){normals.push(0,0,1);colors.push(tint,tint,tint);}
  };
  for(let y=0;y<shadow.length;y++)for(let x=0;x<shadow[y].length;x++)if(shadow[y][x]==='1')quad(x,y,-.008,0);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rows[y][x]==='1')quad(x,y,0,1);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return geometry;
}

export function createCityEventPolishGeometries(THREE,combine){
  const white=0xffffff,geometries={
    crate:combine(THREE,[[new THREE.BoxGeometry(.38,.32,.32),0xac8051],
      [new THREE.BoxGeometry(.075,.335,.33),0xead19b],
      [new THREE.BoxGeometry(.39,.055,.335),0x755236,[0,-.08,0]]]),
    basket:combine(THREE,[[new THREE.BoxGeometry(.58,.08,.42),0x9e7341,[0,-.12,0]],
      [new THREE.BoxGeometry(.07,.28,.42),0xc39558,[-.29,0,0]],
      [new THREE.BoxGeometry(.07,.28,.42),0xc39558,[.29,0,0]],
      [new THREE.BoxGeometry(.58,.28,.06),0xb28349,[0,0,-.21]],
      [new THREE.BoxGeometry(.58,.28,.06),0xb28349,[0,0,.21]]]),
    produce:combine(THREE,[[new THREE.OctahedronGeometry(.15,0),white,[0,0,0],[0,0,0],[1,.85,1]],
      [new THREE.BoxGeometry(.09,.025,.055),0x699453,[.035,.145,0],[0,0,.4]]]),
    bread:combine(THREE,[[new THREE.BoxGeometry(.38,.18,.23),0xc59550],
      ...[-.11,0,.11].map(x=>[new THREE.BoxGeometry(.025,.015,.15),0xf0d19a,[x,.095,0],[0,0,.3]])]),
    puff:new THREE.BoxGeometry(.19,.19,.19),
    foam:new THREE.BoxGeometry(.16,.16,.16),
    leaf:extrude(THREE,[[0,-.18],[-.075,0],[-.025,.18],[.075,.025]],.018),
    dirt:new THREE.BoxGeometry(.24,.13,.21),
    stone:new THREE.IcosahedronGeometry(.19,0),
    chip:new THREE.TetrahedronGeometry(.12,0),
    report:combine(THREE,[[new THREE.BoxGeometry(.27,.36,.018),0xf0e4c1],
      ...[-.09,-.01,.07].map(y=>[new THREE.BoxGeometry(.18,.018,.007),0x586a66,[0,y,.013]])]),
    paint:extrude(THREE,[[-.15,-.04],[-.075,-.12],[.025,-.065],[.13,-.095],[.095,.025],[.16,.105],[.015,.085],[-.08,.14],[-.095,.035]],.018),
    heart:extrude(THREE,[[0,-.19],[-.22,.015],[-.22,.15],[-.11,.23],[0,.13],[.11,.23],[.22,.15],[.22,.015]],.065),
    buddy:combine(THREE,[[new THREE.BoxGeometry(.17,.14,.17),0xefc575,[-.12,0,0],[0,0,-.22]],
      [new THREE.BoxGeometry(.17,.14,.17),0xcf8262,[.12,0,0],[0,0,.22]]]),
    stink:extrude(THREE,[[-.065,-.2],[.035,-.06],[-.04,.08],[.055,.23],[.01,.25],[-.105,.085],[-.02,-.07],[-.11,-.18]],.015),
    slash:extrude(THREE,[[-.32,-.09],[.22,.16],[.35,.13],[-.18,-.13]],.015),
  };
  const outer=new THREE.Shape(),hole=new THREE.Path();
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.cos(a)*.16,y=Math.sin(a)*.16;i?outer.lineTo(x,y):outer.moveTo(x,y);}
  outer.closePath();
  for(let i=0;i<6;i++){const a=-i*Math.PI/3,x=Math.cos(a)*.075,y=Math.sin(a)*.075;i?hole.lineTo(x,y):hole.moveTo(x,y);}
  hole.closePath();outer.holes.push(hole);
  geometries.nut=new THREE.ExtrudeGeometry(outer,{depth:.07,bevelEnabled:false,curveSegments:1});geometries.nut.translate(0,0,-.035);
  for(const [char,rows]of Object.entries(GLYPHS))geometries[`glyph-${char}`]=glyphGeometry(THREE,rows);
  return geometries;
}
