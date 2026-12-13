import test from 'node:test';
import assert from 'node:assert/strict';
import {calligraphyLetterProfile,calligraphyLetterGlyph} from '../js/city_graffiti_calligraphy_letters.js';
import {layoutGraffitiLettering} from '../js/city_graffiti_lettering.js';
import {GRAFFITI_LETTER_FAMILIES,GRAFFITI_STYLES} from '../js/city_graffiti_styles.js';

test('two original nib hands cover every Latin capital, digit and ampersand with different trajectories',()=>{
 const examples=new Map();for(let seed=0;seed<16;seed++)examples.set(calligraphyLetterProfile(seed).familyName,seed);
 assert.deepEqual([...examples.keys()].sort(),['angular','fita']);
 for(const seed of examples.values())for(const char of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'){
  const g=calligraphyLetterGlyph(char,seed);assert(g?.width>0&&g.paths.length);
  assert(g.paths.every(p=>p.startsWith('M')&&!/NaN|Infinity/.test(p)));
 }
 const [a,b]=examples.values();
 for(const char of 'ABCDMNORSU')assert.notDeepEqual(calligraphyLetterGlyph(char,a).paths,calligraphyLetterGlyph(char,b).paths);
 assert.equal(calligraphyLetterGlyph('漢',a),null);
});

test('calligraphy keeps Portuguese graphemes and nib identity across narrow and broad supports',()=>{
 for(const writerSeed of [0,1,2,3])for(const [width,height]of [[128,64],[768,160],[68,800],[384,384]]){
  const text='AÇÃO & UNIÃO 2026!',p=layoutGraffitiLettering(text,{style:'calligraffiti',writerSeed,width,height});
  assert(p);assert.equal(p.glyphs.map(g=>g.char).join(''),text);
  assert.equal(p.writer.nibAngle,calligraphyLetterProfile(writerSeed).nibAngle);
  assert(p.glyphs.every(g=>!g.facePathCount),'nib follows trajectories rather than filling letter faces');
  assert(p.bounds.minX>=0&&p.bounds.minY>=0&&p.bounds.maxX<=width+1e-7&&p.bounds.maxY<=height+1e-7);
 }
 assert.equal(layoutGraffitiLettering('AÇÃO 漢',{style:'calligraffiti'}),null,'unsupported inscription falls back whole');
});

test('throwup reuses its author bomb anatomy and composition while retaining an explicit paint execution',()=>{
 for(const writerSeed of [0,1,2,3,17,42]){
  const options={writerSeed,width:768,height:256},bomb=layoutGraffitiLettering('SUBURBAN 2026', {...options,style:'bomb'}),hollow=layoutGraffitiLettering('SUBURBAN 2026',{...options,style:'throwup'});
  assert(hollow&&hollow.style==='throwup');assert.deepEqual(hollow.writer,bomb.writer);
  assert.equal(hollow.glyphs.map(g=>g.char).join(''),'SUBURBAN 2026');
  for(const g of hollow.glyphs.filter(g=>g.kind==='letter'))assert(g.facePathCount>0,'hollow execution retains all exterior and eye contours');
  // Geometry is the same when the material supplies the same fitting envelope.
  if(hollow.strokeWidth/hollow.fontSize===bomb.strokeWidth/bomb.fontSize)assert.deepEqual(hollow.glyphs.map(g=>g.paths),bomb.glyphs.map(g=>g.paths));
 }
 assert.deepEqual(GRAFFITI_STYLES.slice(-3),['calligraffiti','throwup','blackletter']);
 assert.deepEqual(GRAFFITI_LETTER_FAMILIES.throwup,GRAFFITI_LETTER_FAMILIES.bomb);
});
