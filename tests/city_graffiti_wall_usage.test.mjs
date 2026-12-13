import test from 'node:test';
import assert from 'node:assert/strict';
import {streetGraffitiPaintSupport} from '../js/city_graffiti_surfaces.js';

const wall=(tiles,height=1.64)=>({kind:'street-graffiti',surface:'wall',width:.86*tiles,height,tileWidth:tiles,tileHeight:1});

test('autonomous wide-wall paint uses most horizontal area while retaining compact signatures',()=>{
 const sixTile=Array.from({length:240},(_,i)=>streetGraffitiPaintSupport(wall(6),i+1,{preferWide:true}));
 const broad=sixTile.filter(s=>s.paint.width>=1.52).length,compact=sixTile.length-broad;
 assert(broad/sixTile.length>=.88,`expected at least 88% broad marks, got ${broad}/${sixTile.length}`);
 assert(compact>0&&compact/sixTile.length<.16,'a small compact-signature share keeps the wall varied');
 const twoTile=Array.from({length:240},(_,i)=>streetGraffitiPaintSupport(wall(2),i+1,{preferWide:true}));
 const medium=twoTile.filter(s=>s.paint.width>=1.52).length;
 assert(medium/twoTile.length>=.76&&medium/twoTile.length<.9,'two-tile walls favor a horizontal mark while preserving some compact pieces');
});

test('wide-wall preference leaves compact supports and non-wall marks unchanged',()=>{
 for(const support of [wall(1),{kind:'street-graffiti',surface:'ground',width:4.3,height:4.3,tileWidth:5,tileHeight:5}]){
  for(const seed of [1,2,5,11,29]){
   assert.deepEqual(streetGraffitiPaintSupport(support,seed,{preferWide:true}),streetGraffitiPaintSupport(support,seed));
  }
 }
});
