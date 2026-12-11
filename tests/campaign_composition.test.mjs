import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMPAIGN_FORMATS} from '../js/city_campaign_formats.js';
import {campaignCanvasAspect,campaignContrast,campaignIdentity,campaignMaterialKey,campaignTicketLines,readableCampaignInk} from '../js/city_campaign_identity.js';
import {createCampaignCanvas,drawCampaignMaterial,fitCampaignText,wrapCampaignText} from '../js/city_campaign_composition.js';

function context(width=358,height=512){
  const records=[],images=[],stack=[];let tx=0,ty=0;
  const ctx={canvas:{width,height},font:'10px sans-serif',fillStyle:'#000',textAlign:'left',textBaseline:'middle',globalAlpha:1,
    measureText(text){const size=Number(/([\d.]+)px/.exec(this.font)?.[1])||10;return {width:[...String(text)].reduce((sum,ch)=>sum+(ch===' '?.3:/[il.,]/.test(ch)?.28:.57)*size,0)};},
    fillText(text,x,y,...extras){const width=this.measureText(text).width,size=Number(/([\d.]+)px/.exec(this.font)?.[1])||10;records.push({text:String(text),x:x+tx,y:y+ty,width,size,ink:this.fillStyle,align:this.textAlign,extras});},
    drawImage(image,x,y,w,h){images.push({image,x:x+tx,y:y+ty,w,h});},
    translate(x,y){tx+=x;ty+=y;},save(){stack.push({tx,ty,font:this.font,fillStyle:this.fillStyle,textAlign:this.textAlign,textBaseline:this.textBaseline,globalAlpha:this.globalAlpha});},
    restore(){const saved=stack.pop();({tx,ty}=saved);Object.assign(this,saved);},
    beginPath(){},closePath(){},fillRect(){},strokeRect(){},moveTo(){},lineTo(){},quadraticCurveTo(){},arc(){},fill(){},stroke(){},clip(){},rect(){},
  };
  ctx.canvas.getContext=()=>ctx;return {ctx,records,images};
}
const nomination={candidateId:12,candidateName:'João da Conceição Albuquerque',candidateRole:'vereador',candidateNumber:27321,
  partyId:3,partyNumber:27,partyName:'Partido da Cidade',flag:{background:'#23564a',foreground:'#f2e5c6'},
  slogan:'Uma cidade melhor para todos',viceName:'Ana da Silva',promises:[{title:'Ampliar o abastecimento de água'},{title:'Construir duas clínicas públicas'}],
  slate:[{candidateRole:'prefeito',candidateName:'Marina Sá',candidateNumber:27},{candidateRole:'vereador',candidateName:'João da Conceição Albuquerque',candidateNumber:27321}]};

test('campaign identity is deterministic across formats and uses readable party color ink',()=>{
  const identity=campaignIdentity(nomination);
  assert.deepEqual(identity,campaignIdentity(JSON.parse(JSON.stringify(nomination))));
  for(const format of CAMPAIGN_FORMATS)assert.deepEqual(campaignIdentity({...nomination,campaignFormat:format.id}),identity);
  assert.equal(campaignIdentity({...nomination,candidateId:923}).signature,identity.signature,'the party keeps its identity across candidates');
  const colors=['#000000','#ffffff','#777777','#ee9c9c','#345678','#f7c300','#00ffab','#a03d80'];
  for(const color of colors)assert(campaignContrast(color,readableCampaignInk(color))>=4.5,color);
  assert.notDeepEqual(campaignIdentity({...nomination,partyId:4}),identity);
});

test('text wraps complete Portuguese names and long words without clipping or horizontal distortion',()=>{
  const {ctx,records}=context(),name='Maria da Conceição de Albuquerque e Anticonstitucionalissimamente';
  const fit=fitCampaignText(ctx,name,{x:12,y:20,w:150,h:70},{maxSize:48,minSize:9});
  assert(fit.fontSize>=9);
  assert.equal(fit.lines.join('').replaceAll(' ',''),name.replaceAll(' ',''));
  for(const record of records){assert(record.x>=12);assert(record.width<=150);assert(record.y-record.size*.5>=20-.01);assert(record.y+record.size*.5<=90+.01);assert.deepEqual(record.extras,[]);}
  ctx.font='700 15px Arial';assert.equal(wrapCampaignText(ctx,'Conceição',30).join(''),'Conceição');
});

test('all campaign formats retain the real number, names and separate front/back content',()=>{
  for(const definition of CAMPAIGN_FORMATS.filter(row=>row.id!=='pintura')){
    const aspect=definition.width/definition.height,width=Math.round(aspect>=1?640:640*aspect),height=Math.round(aspect>=1?640/aspect:640),
      front=context(width,height),back=context(width,height),photo={width:132,height:174};
    assert.equal(drawCampaignMaterial(front.ctx,nomination,{format:definition.id,portrait:photo}),true,definition.id);
    assert(front.records.some(row=>row.text==='27321'),`${definition.id}: exact ballot number`);
    const fronts=front.records.map(row=>row.text).join(' ');
    assert(fronts.includes('João')&&fronts.includes('Conceição')&&fronts.includes('Albuquerque'),`${definition.id}: complete name`);
    for(const image of front.images)assert(Math.abs(image.w/image.h-132/174)<1e-9,`${definition.id}: portrait proportions`);
    for(const record of front.records){
      const left=record.align==='center'?record.x-record.width/2:record.align==='right'?record.x-record.width:record.x;
      assert(left>=-.1&&left+record.width<=width+.1,`${definition.id}: horizontal text bounds ${record.text}`);
      assert(record.y-record.size*.5>=-.1&&record.y+record.size*.5<=height+.1,`${definition.id}: vertical text bounds ${record.text}`);
      assert.deepEqual(record.extras,[],`${definition.id}: no compressed Canvas text`);
    }
    if(definition.sides===2){
      drawCampaignMaterial(back.ctx,nomination,{format:definition.id,side:'back'});
      assert.notDeepEqual(back.records.map(row=>row.text),front.records.map(row=>row.text),`${definition.id}: distinct sides`);
      if(definition.id==='colinha'){
        assert(back.records.some(row=>row.text==='27'));
        assert(back.records.some(row=>row.text==='27321'));
        assert(back.records.some(row=>row.text.includes('prefeito')));
      }
    }
  }
});

test('slate aliases preserve actual office and five-digit candidacy number',()=>{
  const rows=campaignTicketLines(nomination);
  assert.deepEqual(rows.map(row=>[row.role,row.name,row.number]),[['prefeito','Marina Sá','27'],['vereador','João da Conceição Albuquerque','27321'],['VICE-PREFEITO','Ana da Silva','']]);
});

test('colinha limits dense slates while preserving the principal candidate, mayor and vice',()=>{
  const {ctx,records}=context(448,640),slate=[...nomination.slate,...Array.from({length:15},(_,index)=>({candidateName:`Vereador ${index}`,candidateRole:'vereador',candidateNumber:27000+index}))];
  drawCampaignMaterial(ctx,{...nomination,slate},{format:'colinha',side:'back'});
  const text=records.map(row=>row.text).join(' ');
  assert(text.includes('João da Conceição Albuquerque'));assert(text.includes('Marina Sá'));assert(text.includes('Ana da Silva'));
  assert(text.includes('+ 14 candidaturas na chapa'));assert(!text.includes('Vereador 14'));
  assert(records.some(row=>row.text==='27321'));assert(records.some(row=>row.text==='27'));
});

test('content keys invalidate name, number, slogan, ticket, layout and photo changes',()=>{
  const key=campaignMaterialKey(nomination,1);
  for(const edit of [{candidateName:'Ana Silva'},{candidateNumber:27322},{slogan:'Outro programa'},{campaignFormat:'colinha'},
    {slate:[{candidateName:'Lia',candidateNumber:21}]},{flag:{background:'#ffaa00',foreground:'#111111'}},{viceName:'Lia Santos'},
    {color:'#123456'},{candidateAppearance:{bodyHeightCm:185}},{candidatePose:{clip:'acenar',frame:2}}]){
    assert.notEqual(campaignMaterialKey({...nomination,...edit},1),key,JSON.stringify(edit));
  }
  assert.notEqual(campaignMaterialKey(nomination,2),key);
  assert.notEqual(campaignMaterialKey(nomination,1,{side:'back'}),key);
});

test('texture dimensions follow the physical support while portable formats use the catalog',()=>{
  assert.equal(campaignCanvasAspect({kind:'poster',support:{paper:{width:.86,height:.61}}}),.86/.61);
  assert.equal(campaignCanvasAspect({kind:'flag',campaignFormat:'bandeira'}),1.4/.8);
  assert.equal(campaignCanvasAspect({campaignFormat:'santinho'}),.7);
  const prior=globalThis.document;
  globalThis.document={createElement:()=>context().ctx.canvas};
  try{
    const canvas=createCampaignCanvas({...nomination,campaignFormat:'santinho'});
    assert.equal(canvas.width,358);assert.equal(canvas.height,512);
  }finally{globalThis.document=prior;}
});

test('drawing a preview preserves the caller canvas state and accepts a placement box',()=>{
  const {ctx,records}=context(900,900),before={font:ctx.font,fillStyle:ctx.fillStyle,textAlign:ctx.textAlign};
  drawCampaignMaterial(ctx,nomination,{x:100,y:150,width:280,height:400,format:'santinho'});
  for(const [key,value] of Object.entries(before))assert.equal(ctx[key],value,key);
  assert(records.every(row=>row.x>=100&&row.x<=380&&row.y>=150&&row.y<=550));
  assert.equal(drawCampaignMaterial(null,nomination),false);
});
