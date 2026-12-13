import test from 'node:test';
import assert from 'node:assert/strict';
import {drawClothingPhotoPanel} from '../js/city_clothing_photo_art.js';
import {getClothingPrintLayout} from '../js/city_clothing_layouts.js';
import {createClothingLine,manufactureClothes} from '../js/city_clothing.js';

const image=(width,height,label='photograph')=>({width,height,label});
function context(){
  const calls=[];
  return {calls,fillStyle:'#000000',font:'',textAlign:'left',textBaseline:'alphabetic',imageSmoothingEnabled:true,
    save(){calls.push(['save']);},restore(){calls.push(['restore']);},beginPath(){calls.push(['beginPath']);},
    rect(...args){calls.push(['rect',...args]);},clip(){calls.push(['clip']);},
    fillRect(...args){calls.push(['fillRect',this.fillStyle,...args]);},
    drawImage(...args){calls.push(['drawImage',...args]);},
    fillText(...args){calls.push(['fillText',...args]);},
    strokeRect(...args){calls.push(['strokeRect',...args]);},
    measureText(text){return {width:String(text).length*6};}
  };
}
const callsOf=(ctx,name)=>ctx.calls.filter(call=>call[0]===name);
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-6,`${actual} should equal ${expected}`);
function scenePrint(layoutId='foto-paisagem-central'){
  return {kind:'city-photo',garmentUV:'panels-v1',layoutId,background:'#263e51',picture:{kind:'city-scene',photo:{title:'Praça das Mangueiras',capturedAt:6*1440+9*60+35}}};
}
function imageDraw(call){
  assert.equal(call[0],'drawImage');
  if(call.length===10)return {image:call[1],sx:call[2],sy:call[3],sw:call[4],sh:call[5],dx:call[6],dy:call[7],dw:call[8],dh:call[9]};
  assert.equal(call.length,6,'photographs use an explicit destination rectangle');
  return {image:call[1],sx:0,sy:0,sw:call[1].width,sh:call[1].height,dx:call[2],dy:call[3],dw:call[4],dh:call[5]};
}

test('cover fills its photo slot with a centered source crop and no stretching',()=>{
  const ctx=context(),photo=image(400,100),print=scenePrint(),slot=getClothingPrintLayout(print.layoutId).imageSlots[0];
  drawClothingPhotoPanel(ctx,print,'front',10,20,200,300,photo);
  const draws=callsOf(ctx,'drawImage');assert.equal(draws.length,1);
  const draw=imageDraw(draws[0]);
  assert.equal(draw.image,photo);assert(draw.sw<photo.width,'wide source must be cropped for the narrower frame');
  close(draw.sx,(photo.width-draw.sw)/2);close(draw.sy,0);close(draw.sh,photo.height);
  close(draw.sw/draw.sh,draw.dw/draw.dh);
  close(draw.dx,10+slot.x*200);close(draw.dy,20+slot.y*300);close(draw.dw,slot.w*200);
  assert(draw.dh<=slot.h*300&&draw.dh>slot.h*300*.6,'caption stays inside its own slot');
  assert(callsOf(ctx,'clip').length>=1,'photo and its caption remain clipped to their slot');
});

test('contain keeps the whole source photograph and preserves its proportions',()=>{
  const ctx=context(),photo=image(400,100),print=scenePrint('foto-retrato-frente'),slot=getClothingPrintLayout(print.layoutId).imageSlots[0];
  drawClothingPhotoPanel(ctx,print,'front',10,20,200,300,photo);
  const draw=imageDraw(callsOf(ctx,'drawImage')[0]);
  close(draw.sx,0);close(draw.sy,0);close(draw.sw,photo.width);close(draw.sh,photo.height);
  close(draw.dw/draw.dh,photo.width/photo.height);
  assert(draw.dx>=10+slot.x*200&&draw.dy>=20+slot.y*300);
  assert(draw.dx+draw.dw<=10+(slot.x+slot.w)*200+1e-6);
  assert(draw.dy+draw.dh<=20+(slot.y+slot.h)*300+1e-6);
  close(draw.dx+draw.dw/2,10+(slot.x+slot.w/2)*200);
});

test('back-only photographs leave front and sleeves as the garment field',()=>{
  const print=scenePrint('foto-retrato-costas');
  for(const surface of ['front','sleeves']){
    const ctx=context();drawClothingPhotoPanel(ctx,print,surface,3,4,128,128,image(100,150));
    assert.equal(callsOf(ctx,'drawImage').length,0);assert.equal(callsOf(ctx,'fillText').length,0);
    assert(callsOf(ctx,'fillRect').some(call=>call.slice(2).join(',')==='3,4,128,128'));
  }
  const back=context();drawClothingPhotoPanel(back,print,'back',0,0,128,128,image(100,150));
  assert.equal(callsOf(back,'drawImage').length,1);
});

test('long location captions stay within a narrow photographic frame',()=>{
  const ctx=context(),print=scenePrint('foto-retrato-frente');
  print.picture.photo.title='Praça central do bairro com um nome bastante comprido '.repeat(3);
  const slot=getClothingPrintLayout(print.layoutId).imageSlots[0];
  drawClothingPhotoPanel(ctx,print,'front',0,0,128,128,image(256,192));
  const label=callsOf(ctx,'fillText')[0];
  assert(label[4]>0&&label[4]<=slot.w*128,'canvas text width cannot escape the photographic frame');
});

test('candidate bands use the recorded candidate name and ballot number without mutating the record',()=>{
  const print={kind:'campaign-photo',garmentUV:'panels-v1',layoutId:'foto-retrato-frente',photoSide:'front',partyFlag:{background:'#153e43',foreground:'#f2e6bd'},picture:{kind:'candidate',data:{candidateName:'Ana da Praça',candidateNumber:'42123',partyNumber:42,electionId:203,candidateAppearance:{bodyWeightKg:76}}}};
  const before=structuredClone(print),photo=image(132,174),ctx=context();
  drawClothingPhotoPanel(ctx,print,'front',0,0,256,256,photo);
  const labels=callsOf(ctx,'fillText').map(call=>String(call[1])).join(' ');
  assert.match(labels,/Ana da Praça/iu);assert.match(labels,/42123/);
  assert.deepEqual(print,before);assert.equal(photo.width,132);assert.equal(photo.height,174);
  assert.equal(callsOf(ctx,'drawImage').length,1);
});

test('city-photo bands show the recorded location and day',()=>{
  const ctx=context(),print=scenePrint(),before=structuredClone(print);
  drawClothingPhotoPanel(ctx,print,'front',0,0,256,256,image(200,100));
  const labels=callsOf(ctx,'fillText').map(call=>String(call[1])).join(' ');
  assert.match(labels,/Praça das Mangueiras/iu);assert(labels.includes('D7 09:35'));assert.deepEqual(print,before);
});

test('multi-frame layouts distribute captured photographs across their image slots',()=>{
  const print=scenePrint('foto-diptico-horizontal'),photos=[image(200,100,'one'),image(100,200,'two')],ctx=context();
  drawClothingPhotoPanel(ctx,print,'front',0,0,256,256,photos);
  assert.deepEqual(callsOf(ctx,'drawImage').map(call=>call[1]),photos);
  const six=context();drawClothingPhotoPanel(six,scenePrint('foto-contato-seis'),'front',0,0,256,256,photos);
  assert.deepEqual(callsOf(six,'drawImage').map(call=>call[1]),[...photos,...photos,...photos]);
});

test('missing photo data keeps plain cloth while a genuine photograph is unavailable',()=>{
  for(const photo of [null,undefined]){
    const ctx=context();drawClothingPhotoPanel(ctx,scenePrint(),'front',0,0,128,128,photo);
    assert.equal(callsOf(ctx,'drawImage').length,0);assert.equal(callsOf(ctx,'fillText').length,0);
    assert(callsOf(ctx,'fillRect').length>=1);
  }
});

test('photo clothing lines keep a shared immutable print and survive production and saving',()=>{
  const artPrint=Object.freeze({kind:'city-photo',garmentUV:'panels-v1',layoutId:'foto-paisagem-central',picture:Object.freeze({kind:'city-scene',photo:Object.freeze({title:'Praça das Mangueiras',capturedAt:6*1440+9*60+35})})});
  const city={minute:2000,initialSeed:1,nextGarmentId:0,random:()=>.4,economy:{goods:{roupas:{price:100}},businesses:[],consumed:{roupas:0},recordGoods(){}},politics:{party:()=>null}},shop={id:17,type:'tailor',accountId:'business:17',entity:{properties:{name:'Confecção das Lembranças'}},garments:[],workers:[],inventory:{roupas:0}};
  const line=createClothingLine(city,shop,{piece:'camiseta',color:'#263e51',artPrint,editionSize:3});
  assert.equal(line.artPrint,artPrint);assert.equal(line.pattern,null);assert.equal(line.style,'estampado');
  manufactureClothes(city,shop,3);assert.equal(line.produced,3);
  for(const garment of shop.garments){assert.equal(garment.artPrint,artPrint);assert.equal(garment.piece,'camiseta');assert.equal(garment.lineId,line.lineId);assert.equal(garment.patternFlag,undefined);}
  assert.deepEqual(JSON.parse(JSON.stringify(shop.garments[0])).artPrint,artPrint);
});
