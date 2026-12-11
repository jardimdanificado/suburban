import test from 'node:test';
import assert from 'node:assert/strict';
import {renderCampaignMaterialPreview} from '../js/city_campaign_ui.js';

function canvasContext(width=100,height=100){
  const records=[],images=[],stack=[];let tx=0,ty=0;
  const ctx={canvas:{width,height},font:'10px sans-serif',fillStyle:'#000',textAlign:'left',textBaseline:'middle',globalAlpha:1,
    measureText(text){const size=Number(/([\d.]+)px/.exec(this.font)?.[1])||10;return{width:[...String(text)].reduce((sum,ch)=>sum+(ch===' '?0.3:/[il.,]/.test(ch)?0.28:0.57)*size,0)};},
    fillText(text,x,y){records.push(String(text));},drawImage(image,...args){images.push({image,args});},translate(x,y){tx+=x;ty+=y;},save(){stack.push({tx,ty,font:this.font,fillStyle:this.fillStyle,textAlign:this.textAlign,textBaseline:this.textBaseline,globalAlpha:this.globalAlpha});},
    restore(){const state=stack.pop();({tx,ty}=state);Object.assign(this,state);},beginPath(){},closePath(){},fillRect(){},strokeRect(){},moveTo(){},lineTo(){},quadraticCurveTo(){},arc(){},fill(){},stroke(){},clip(){},rect(){}};
  ctx.records=records;ctx.images=images;ctx.canvas.getContext=()=>ctx;return{ctx,records,images};
}

test('printed campaign copies can be previewed front/back from their saved identity snapshot',()=>{
  const previous=globalThis.document,uiContext=canvasContext(360,480),controls=[],notes=[],data={campaignFormat:'colinha',candidateId:42,candidateName:'João da Conceição Albuquerque',candidateRole:'prefeito',cargo:'Prefeito',candidateNumber:27321,partyId:9,partyNumber:27,partyName:'Frente da Cidade',viceName:'Ana Silva',slogan:'Moradia pública e trabalho digno',promises:[{title:'Construir moradias públicas'}],slate:[{candidateRole:'vereador',candidateName:'Lia Souza',candidateNumber:27001}]};
  globalThis.document={createElement:()=>canvasContext().ctx.canvas};
  const ui={city:{},campaignPreviewSide:'front',campaignPreviewFormat:'santinho'},page={ui:uiContext.ctx.canvas?{ctx:uiContext.ctx}:null,x:0,y:0,w:300,top:0,bottom:1000,visible:()=>true,note:text=>notes.push(text),buttons:rows=>controls.push(rows),kv(){}};
  try{
    renderCampaignMaterialPreview(ui,page,data);
    const front=ui.campaignPreview.canvas;assert(front);assert.equal(front.width,538);assert.equal(front.height,768);
    assert(uiContext.images.some(row=>row.image===front));assert(notes.some(note=>note.includes('consulta na votação')));
    assert.equal(controls[0].length,2);controls[0][1].click();
    renderCampaignMaterialPreview(ui,page,data);
    const back=ui.campaignPreview.canvas;assert(back&&back!==front);assert.notDeepEqual(backContext(back).records,backContext(front).records);
    assert(backContext(back).records.some(text=>text==='27321'));assert(backContext(back).records.some(text=>text==='27001'));
    assert.equal(ui.campaignPreviewSide,'back');
  }finally{globalThis.document=previous;}
});

function backContext(canvas){return canvas.getContext('2d');}
