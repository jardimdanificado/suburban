import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {massLetterProfile,massLetterGlyph,massPairAdjustment} from '../js/city_graffiti_mass_letters.js';
import {layoutGraffitiLettering} from '../js/city_graffiti_lettering.js';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&';
const families={bomb:['lobo','cunha','gancho','quilha'],bubble:['ar','almofada','gomos','anel']};
const seeds=Object.fromEntries(Object.entries(families).map(([style,names])=>[style,names.map(family=>{
 for(let seed=0;seed<256;seed++)if(massLetterProfile(style,seed).familyName===family)return seed;
 throw Error(`Missing family ${style}/${family}`);
})]));
function polygon(path){
 const tokens=path.match(/[MLQCZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)/gi)||[],out=[];let i=0,prev=null;
 while(i<tokens.length){const op=tokens[i++].toUpperCase();if(op==='Z')continue;
  const n=op==='C'?6:op==='Q'?4:2,v=tokens.slice(i,i+n).map(Number);i+=n;const p={x:v[n-2],y:v[n-1]};
  if(op==='M'||op==='L')out.push(p);
  else for(let step=1;step<=20;step++){const t=step/20,u=1-t;out.push(op==='Q'?{x:u*u*prev.x+2*u*t*v[0]+t*t*p.x,y:u*u*prev.y+2*u*t*v[1]+t*t*p.y}:{x:u*u*u*prev.x+3*u*u*t*v[0]+3*u*t*t*v[2]+t*t*t*p.x,y:u*u*u*prev.y+3*u*u*t*v[1]+3*u*t*t*v[3]+t*t*t*p.y});}
  prev=p;
 }
 return out;
}
function inside(p,x,y){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i].y>y)!==(p[j].y>y)&&x<(p[j].x-p[i].x)*(y-p[i].y)/(p[j].y-p[i].y)+p[i].x)hit=!hit;return hit;}
const shape=path=>polygon(path).map(p=>[p.x,p.y]);
test('eight original mass families cover all capitals, digits and ampersands with finite closed faces',()=>{
 for(const [style,names]of Object.entries(families))for(const [i,name]of names.entries()){
  const seed=seeds[style][i],profile=massLetterProfile(style,seed);assert.equal(profile.familyName,name);assert.equal(profile.family,i);
  for(const char of alphabet){const g=massLetterGlyph(char,style,seed);assert(g?.face);assert(g.width>0);assert.equal(g.familyName,name);
   for(const path of g.paths){assert(/^M/.test(path)&&/Z$/.test(path));assert(shape(path).flat().every(Number.isFinite));}
  }
 }
 assert.equal(massLetterGlyph('🙂','bomb',0),null);assert.equal(massLetterGlyph('Á','bomb',0),null);assert.equal(massLetterProfile('tag',0),null);
});
test('new anatomies keep every counter inside the positive silhouette and large enough for rasterization',()=>{
 for(const style of Object.keys(families))for(const seed of seeds[style].slice(2))for(const char of 'ABDOPQR04689&'){
  const g=massLetterGlyph(char,style,seed),p=g.paths.map(polygon);assert(p.length>1,`${g.familyName}/${char} needs explicit counters`);
  assert.equal(p.length,(char==='B'||char==='8'||char==='&')?3:2,`${g.familyName}/${char} counter count`);
  for(const eye of p.slice(1)){let area=0,escaped=0;
   for(let y=-.2;y<1.55;y+=.01)for(let x=-.2;x<1.5;x+=.01)if(inside(eye,x,y)){area++;if(!inside(p[0],x,y))escaped++;}
   assert(area>=60,`${g.familyName}/${char}: eye area ${area}`);assert(escaped<=area*.005,`${g.familyName}/${char}: eye escapes its exterior (${escaped}/${area})`);
  }
 }
});
test('each added alphabet changes silhouette and counters across complete letter groups',()=>{
 for(const style of Object.keys(families))for(const char of 'ABDEGKMNOPQRSUVWXY0689&'){
  const paths=seeds[style].map(seed=>JSON.stringify(massLetterGlyph(char,style,seed).paths));assert.equal(new Set(paths).size,4,`${style}/${char}: four constructions`);
 }
 // A whole alphabet must change its construction, rather than only deforming
 // a shared matrix. Single polygonal letters can retain the same vertex count.
 for(const style of Object.keys(families)){
  let changed=0;
  for(const char of alphabet){
   const constructions=seeds[style].slice(2).map(seed=>massLetterGlyph(char,style,seed).paths.map(p=>p.match(/[MLQCZ]/g).join('')).join('/'));
   if(constructions[0]!==constructions[1])changed++;
  }
  assert(changed>=alphabet.length*.65,`${style}: ${changed} letters change curve/vertex construction`);
 }
});
test('writer choice, cache order and pair spacing are deterministic and consume no simulation randomness',()=>{
 const random=Math.random;Math.random=()=>assert.fail('Mass geometry must not consume simulation randomness');
 try{for(const style of Object.keys(families))for(const seed of seeds[style]){
  const profile=massLetterProfile(style,seed),before=alphabet.split('').map(c=>massLetterGlyph(c,style,seed));assert(Object.isFrozen(profile));
  for(let i=300;i<460;i++)massLetterGlyph('O',style,i);
  assert.deepEqual(alphabet.split('').map(c=>massLetterGlyph(c,style,seed)),before);
  for(const left of alphabet)for(const right of alphabet){const d=massPairAdjustment(left,right,style,seed);assert(Number.isFinite(d)&&d>=-.045&&d<=.045);}
  assert.equal(massPairAdjustment('A',' ',style,seed),0);
 }}finally{Math.random=random;}
});
test('the two historical atlas author ids retain their original geometry',()=>{
 const expected={
  'bomb:0':'9fdfa111fadda9d1b9b64f30cf983898df682f5f6448139a45b8910c4e83b8c4',
  'bomb:1':'05b4fed8ab8a605656c098dde104cf96f39d917497b8a1b253fc9de4537016bb',
  'bubble:0':'dced0cb1c65ebe10f30939bc283270b80728c640bfe9de374b36af6076cdc3ca',
  'bubble:1':'11b603507213d4c6ea731d9a7b02c8c6c6229f9ad95972d029be2903a917f2fe',
 };
 for(const style of ['bomb','bubble'])for(const seed of [0,1]){
  assert.equal(massLetterProfile(style,seed).familyName,families[style][seed]);
  const digest=createHash('sha256').update(JSON.stringify(alphabet.split('').map(c=>massLetterGlyph(c,style,seed)))).digest('hex');
  assert.equal(digest,expected[`${style}:${seed}`]);
 }
});

test('all new mass hands compose Portuguese accents and full inscriptions through the existing compositor',()=>{
 const text='AÇÃO & UNIÃO 2026! ÁÉÍÓÚ À ÂÊÔ Ç',decomposed=text.normalize('NFD');
 for(const style of Object.keys(families))for(const seed of seeds[style].slice(2))for(const inscription of [text,decomposed]){
  const plan=layoutGraffitiLettering(inscription,{style,writerSeed:seed,width:960,height:360});
  assert(plan);assert.equal(plan.glyphs.map(g=>g.char).join(''),inscription);
  for(const glyph of plan.glyphs)if(glyph.marks?.length){assert(glyph.facePathCount>0);assert(glyph.paths.length>glyph.facePathCount);}
 }
});
