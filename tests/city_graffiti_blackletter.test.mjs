import test from 'node:test';
import assert from 'node:assert/strict';
import {blackletterProfile,blackletterGlyph} from '../js/city_graffiti_blackletter.js';
import {drawGraffitiLettering,layoutGraffitiLettering} from '../js/city_graffiti_lettering.js';
import {graffitiMaterialEnvelope,graffitiMaterialMetrics} from '../js/city_graffiti_material.js';
import {resolveGraffitiPaint} from '../js/city_graffiti_paint.js';
import {GRAFFITI_LETTER_FAMILIES,GRAFFITI_STYLES,isColorfulGraffitiStyle} from '../js/city_graffiti_styles.js';

test('blackletter has two stable original hands with complete Latin and numeric coverage',()=>{
 const hands=new Map();for(let seed=0;seed<64;seed++)hands.set(blackletterProfile(seed).familyName,seed);
 assert.deepEqual([...hands.keys()].sort(),['rotunda','textura']);
 for(const [family,seed]of hands){
  const p=blackletterProfile(seed);
  assert.equal(p.familyName,family);assert(p.nibAngle>0&&p.nibAngle<Math.PI/2);
  for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'){
   const glyph=blackletterGlyph(char,seed);assert(glyph?.paths.length, family+'/'+char);
   assert(glyph.paths.every(path=>path.startsWith('M')&&!/NaN|Infinity/.test(path)));
  }
 }
 const [textura,rotunda]=[...hands.values()];
 for(const char of 'CGOSU0')assert.notDeepEqual(blackletterGlyph(char,textura).paths,blackletterGlyph(char,rotunda).paths,char+' distinguishes the two hands');
 assert.equal(blackletterGlyph('漢',textura),null);
 assert.deepEqual(GRAFFITI_LETTER_FAMILIES.blackletter,['textura','rotunda']);
 assert(GRAFFITI_STYLES.includes('blackletter'));
});

test('blackletter preserves Portuguese writing and fits multi-tile bands, walls and pillars',()=>{
 const text='AÇÃO & UNIÃO 2026!';
 for(const writerSeed of [0,1,17,42])for(const [width,height]of [[128,64],[768,160],[537,256],[256,488],[192,680]]){
  const plan=layoutGraffitiLettering(text,{style:'blackletter',writerSeed,width,height});
  assert(plan);assert.equal(plan.glyphs.map(g=>g.char).join(''),text);
  assert(plan.glyphs.every(g=>!g.facePathCount),'letters remain broad-nib trajectories with open negative space');
  assert(plan.bounds.minX>=0&&plan.bounds.minY>=0&&plan.bounds.maxX<=width+1e-7&&plan.bounds.maxY<=height+1e-7);
 }
 assert.equal(layoutGraffitiLettering('AÇÃO 漢',{style:'blackletter'}),null,'unsupported text falls back as a whole');
});

test('automatic colour lays down a dark edge and bright broad-nib core inside the measured envelope',()=>{
 const plan=layoutGraffitiLettering('AÇÃO 2026',{style:'blackletter',writerSeed:42,width:512,height:256});
 const finish=resolveGraffitiPaint(plan,{inkColor:'#b34e58',outlineColor:'#181623'});
 assert(isColorfulGraffitiStyle('blackletter'));
 assert.equal(finish.colorful,true);assert.equal(finish.filled,true);
 assert.equal(graffitiMaterialMetrics('blackletter','spray').filled,true);
 assert.equal(graffitiMaterialMetrics('blackletter','roller').filled,true);
 assert(graffitiMaterialEnvelope(plan).radius>=plan.strokeWidth/2);
 const ctx={canvas:{width:512,height:256},globalAlpha:1,colors:new Set(),stack:[],save(){this.stack.push(this.globalAlpha);},restore(){this.globalAlpha=this.stack.pop();},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},closePath(){},fill(){this.colors.add(this.fillStyle);},stroke(){this.colors.add(this.strokeStyle);}};
 drawGraffitiLettering(ctx,'AÇÃO 2026',{style:'blackletter',writerSeed:42,width:512,height:256,inkColor:'#b34e58',outlineColor:'#181623'});
 assert(ctx.colors.has('#181623'),'bright paint needs a dark outer keyline');
 assert(ctx.colors.size>1,'auto mode paints the nib core as well as its dark edge');
 assert.equal(ctx.globalAlpha,1,'painter restores caller alpha');
});
