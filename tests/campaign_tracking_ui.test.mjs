import test from 'node:test';
import assert from 'node:assert/strict';
import {openCampaignTracking,renderCampaignTracking} from '../js/city_campaign_ui.js';

function fixture(){
  const candidate={citizenId:41,partyId:2,name:'João da Conceição',slogan:'Slogan atual diferente'},council={citizenId:43,partyId:2,name:'Rui Vereador'},rival={citizenId:44,partyId:3,name:'Lia Adversária'},election={id:9,candidates:[candidate,rival],councilCandidates:[council],events:[]};
  const material={candidateId:41,candidateName:candidate.name,electionId:9,partyId:2,candidateNumber:27,campaignFormat:'faixa',slogan:'Slogan preservado na impressão',printerName:'Gráfica da Vila',printedAt:500,candidateAppearance:{id:41,skinColor:0xb57e61,bodyHeightCm:168,bodyWeightKg:66,bodyMetricsSeed:41,render:{color:0xb57e61,size:1}}};
  const building={id:8,accountId:'business:8',door:{x:31.5,y:23.5},entity:{x:30,y:20,properties:{name:'Residencial Palmeiras'}}},newsroom={id:10,accountId:'business:10',door:{x:50.5,y:20.5},entity:{properties:{name:'Jornal da Vila'}},campaignAdOrders:[]};
  const worker={id:51,accountId:'citizen:51',entity:{x:18.5,y:16.5,properties:{name:'Marina Trabalhadora'}}},owner={id:52,accountId:'citizen:52',entity:{x:21.5,y:24.5,properties:{name:'Pedro Leitor'}}};
  const decoration=(id,kind='banner',extra={})=>({...material,id,kind,installedAt:600+id,until:1200,buildingId:8,entity:{x:31.25,y:20.1,destroyed:false},...extra});
  const decorations=[decoration(1,'banner',{missionId:11}),decoration(2,'window_flag',{campaignFormat:'bandeira',unitId:81,controllerId:52}),decoration(3,'roof_flag',{campaignFormat:'bandeira'}),decoration(4,'flag',{campaignFormat:'bandeira',source:'rally',buildingId:null,entity:{x:40.5,y:29.5,destroyed:false}}),decoration(5,'poster',{candidateId:43,candidateName:council.name,campaignFormat:'cartazete'}),decoration(6,'banner',{candidateId:44,candidateName:rival.name}),decoration(7,'banner',{electionId:8}),decoration(8,'banner',{until:650})];
  const missions=Array.from({length:11},(_,i)=>({...material,id:11+i,kind:'banner',good:'faixas',quantity:1,workerId:51,shopId:8,status:i===0?'active':'completed',stage:'outreach',startedAt:500+i,paid:200,materialData:{...material},destination:{buildingId:8,x:31.25,y:20.1}}));
  const copy={id:101,good:'panfletos',pages:1,title:'Santinho: João da Conceição · 27',sealed:true,ownerAccountId:owner.accountId,campaignMaterial:{...material,campaignFormat:'santinho'},entries:[]};
  const order={id:'order-1',electionId:9,candidateId:41,status:'published',fee:1600,requestedAt:500,publishedAt:650,campaignMaterial:{...material,slogan:'Slogan do pedido'}};
  const entry={id:901,type:'propaganda',electionId:9,candidateId:41,adOrderId:'order-1',paidAmount:1600,campaignMaterial:{...material,slogan:'Slogan efetivamente impresso'},text:'Publicidade paga: apresentação impressa do programa.'};
  const newspaper={id:201,good:'jornais',title:'Jornal da Vila',editionKey:'10:1',ownerAccountId:owner.accountId,entries:[entry]};newsroom.campaignAdOrders=[order];
  const accounts=new Map([[worker.accountId,worker],[owner.accountId,owner]]),city={minute:700,citizens:[worker,owner],buildings:[building,newsroom],accounts,units:new Map([[81,{id:81,z:2}]]),building:id=>[building,newsroom].find(b=>b.id===id),society:{citizen:id=>[worker,owner].find(c=>c.id===id)},publications:{documents:new Map([[101,copy],[201,newspaper]])},economy:{goods:{faixas:{label:'faixas'},panfletos:{label:'panfletos'}}},politics:{party:id=>({id,short:'PC'}),partyAccount:()=>({balance:15000}),campaigns:{materials:{missions,decorations}}},accountName:id=>accounts.get(id)?.entity.properties.name||id};
  return {city,election,candidate,council,material,building,newsroom,worker,owner,copy,newspaper,decorations,missions};
}

function screen(f,view,extra={}){
  const text=[],records=[],buttons=[],controls=[],opened=[],locations=[],buildings=[],citizens=[],events=[];
  const ui={city:f.city,campaignTrackingView:view,query:'',resetScroll(){},matches:value=>String(value).toLowerCase().includes(ui.query.toLowerCase()),openPanel(route){opened.push(route);Object.assign(ui,route);return ui;},camera:(x,y)=>locations.push({x,y}),openBuilding:id=>buildings.push(id),openCitizen:id=>citizens.push(id),openEvent:id=>events.push(id),selectControl(page,label,options,value,change){controls.push({label,options,value,change});},...extra};
  const p={y:0,x:0,w:360,visible:()=>false};
  for(const method of ['heading','note','kv','metrics','status'])p[method]=(...args)=>text.push(args.flat(5).join(' '));
  p.button=p.windowLink=(label,click)=>buttons.push({label,click});p.buttons=p.links=rows=>buttons.push(...rows);
  p.record=(title,subtitle,click)=>{records.push({title,subtitle,click});text.push(`${title} ${subtitle}`);};
  p.table=(columns,rows)=>{for(const row of rows){records.push({title:row.cells[0],subtitle:row.cells.slice(1).join(' '),click:row.click});text.push(row.cells.join(' '));}};
  const draw=nomination=>{text.length=records.length=buttons.length=controls.length=0;p.y=0;renderCampaignTracking(ui,p,f.election,nomination===undefined?f.candidate:nomination);return s;};
  const s={ui,p,text,records,buttons,controls,opened,locations,buildings,citizens,events,draw,output:()=>text.join('\n')};return draw();
}

test('opening a campaign central selects the requested election, candidate and installation while clearing old list filters',()=>{
  const opened=[],ui={openPanel:route=>opened.push(route)};
  openCampaignTracking(ui,{id:19},43,{view:'installations',itemId:'installation:12'});
  assert.equal(opened.length,1);const route=opened[0];assert.equal(route.tab,'government');assert.equal(route.views.government,'elections');assert.equal(route.politicsTab,'campaign');assert.equal(route.campaignElectionId,19);assert.equal(route.campaignCandidateId,43);assert.equal(route.campaignTrackingView,'installations');assert.equal(route.campaignTrackingItemId,'installation:12');assert.equal(route.campaignTrackingPage,0);assert.equal(route.campaignTrackingStatus,'all');assert.equal(route.campaignTrackingFormat,'all');assert.equal(route.query,'');
});

test('opening a historical campaign summary does not create a missing party account',()=>{
  const f=fixture(),party=Object.freeze({id:2,short:'PC'}),before=[...f.city.accounts];
  f.city.politics.party=()=>party;f.city.politics.partyAccount=()=>{throw Error('Inspection must not initialize party finances');};
  const s=screen(f,'overview');assert.match(s.output(),/Caixa atual do partido Não registrado/);
  assert.deepEqual([...f.city.accounts],before);assert.equal(Object.hasOwn(party,'accountId'),false);
});

test('installation directory covers property and rally flags, stays in the selected campaign and opens physical coordinates',()=>{
  const f=fixture(),s=screen(f,'installations');assert.equal(s.records.length,5);
  assert.match(s.output(),/Bandeira de janela/);assert.match(s.output(),/Bandeira de telhado/);assert.match(s.output(),/Bandeira de bandeiraço/);
  assert(!s.output().includes('Lia Adversária'));assert(!s.output().includes('Rui Vereador'));
  s.records.find(r=>r.title.startsWith('Faixa')&&r.subtitle.startsWith('Instalada')).click();s.draw();
  s.buttons.find(b=>b.label==='LOCALIZAR NO MAPA').click();assert.deepEqual(s.locations,[{x:31.25,y:20.1}]);
  s.buttons.find(b=>b.label==='ABRIR IMÓVEL').click();assert.deepEqual(s.buildings,[8]);
  assert.match(s.output(),/Slogan preservado na impressão/);assert(!s.output().includes('Slogan atual diferente'));
  s.buttons.find(b=>b.label==='VER CONTRATO').click();assert.equal(s.ui.campaignTrackingItemId,'mission:11');assert.equal(s.ui.campaignTrackingView,'contracts');
});

test('lists defer material previews, paginate every contract and reset pagination when filtering',()=>{
  const f=fixture(),s=screen(f,'contracts'),previous=globalThis.document;s.p.visible=()=>true;s.p.ui={ctx:{}};globalThis.document={createElement(){throw Error('A directory must not create portrait or artwork canvases');}};
  try{
    s.draw();assert.equal(s.records.length,8);assert.equal(s.ui.campaignPreview,undefined);assert.match(s.output(),/11 registro\(s\).*1 de 2/);
    const firstPageIds=s.records.map(r=>r.subtitle);s.buttons.find(b=>b.label==='PRÓXIMA').click();s.draw();assert.equal(s.records.length,3);assert(s.records.every(r=>!firstPageIds.includes(r.subtitle)));
    const status=s.controls.find(c=>c.label==='Situação');status.change('active');assert.equal(s.ui.campaignTrackingPage,0);s.draw();assert.equal(s.records.length,1);assert.match(s.records[0].subtitle,/#11/);
    s.controls.find(c=>c.label==='Formato do material').change('santinho');s.draw();assert.equal(s.records.length,0);
  }finally{globalThis.document=previous;}
});

test('installation status and search filters distinguish ended pieces and find their actual building',()=>{
  const f=fixture(),s=screen(f,'installations');s.controls.find(c=>c.label==='Situação').change('installed');s.draw();assert.equal(s.records.length,4);
  s.controls.find(c=>c.label==='Situação').change('ended');s.draw();assert.equal(s.records.length,1);assert.match(s.output(),/Prazo encerrado/);
  s.ui.campaignTrackingStatus='all';s.ui.query='Palmeiras';s.draw();assert.equal(s.records.length,4);assert(!s.output().includes('Bandeira de bandeiraço · João'));
});

test('physical copies expose the preserved edition and locate the current carrier without producing another copy',()=>{
  const f=fixture(),s=screen(f,'copies'),before=f.city.publications.documents.size;assert.equal(s.records.length,1);s.records[0].click();s.draw();
  assert.match(s.output(),/Slogan preservado na impressão/);assert.match(s.output(),/Pedro Leitor/);assert(!s.output().includes('Slogan atual diferente'));
  s.buttons.find(b=>b.label==='LOCALIZAR PORTADOR').click();assert.deepEqual(s.locations,[{x:21.5,y:24.5}]);
  s.buttons.find(b=>b.label==='ABRIR EXEMPLAR NO ACERVO').click();assert.equal(s.opened.at(-1).selectedPublicationId,101);assert.equal(s.opened.at(-1).tab,'publications');assert.equal(f.city.publications.documents.size,before);
});

test('newspaper details show the printed entry, its frozen program and a real surviving issue',()=>{
  const f=fixture(),s=screen(f,'advertisements');assert.equal(s.records.length,1);s.records[0].click();s.draw();
  assert.match(s.output(),/Publicidade paga: apresentação impressa do programa/);assert.match(s.output(),/Slogan efetivamente impresso/);assert(!s.output().includes('Slogan do pedido'));
  s.buttons.find(b=>b.label==='ABRIR JORNAL #201').click();assert.equal(s.opened.at(-1).selectedPublicationId,201);
  s.buttons.find(b=>b.label==='ABRIR REDAÇÃO').click();assert.deepEqual(s.buildings,[10]);
});

test('all-candidate summary includes council candidates and their records can be inspected independently',()=>{
  const f=fixture(),s=screen(f,'overview');s.draw(null);assert(s.records.some(r=>r.title==='Rui Vereador'));
  s.records.find(r=>r.title==='Rui Vereador').click();assert.equal(s.opened.at(-1).campaignCandidateId,43);
  s.ui.campaignTrackingView='installations';s.ui.campaignTrackingItemId=null;s.draw(f.council);assert.equal(s.records.length,1);assert.match(s.output(),/Cartazete · Rui Vereador/);
  s.ui.campaignTrackingItemId='installation:1';s.draw(f.council);assert.match(s.output(),/não está mais disponível nesta candidatura ou eleição/);assert(!s.buttons.some(b=>b.label==='LOCALIZAR NO MAPA'));
});

test('opening an installation contract clears incompatible status filters and keeps the full contract directory reachable',()=>{
  const f=fixture(),s=screen(f,'installations');s.controls.find(c=>c.label==='Situação').change('installed');s.draw();
  s.records.find(r=>r.title.startsWith('Faixa')).click();s.draw();s.buttons.find(b=>b.label==='VER CONTRATO').click();s.draw();
  assert.match(s.output(),/contrato #11/);s.buttons.find(b=>b.label==='VOLTAR À LISTA').click();s.draw();
  assert.equal(s.records.length,8);assert.match(s.output(),/11 registro\(s\).*1 de 2/);s.buttons.find(b=>b.label==='PRÓXIMA').click();s.draw();assert.equal(s.records.length,3);
});

test('lost copies retain their saved material without a carrier location and lost newspaper issues are not offered in circulation',()=>{
  const f=fixture();f.copy.lost=true;f.newspaper.lost=true;
  const copies=screen(f,'copies');copies.controls.find(c=>c.label==='Situação').change('held');copies.draw();assert.equal(copies.records.length,0);
  copies.controls.find(c=>c.label==='Situação').change('lost');copies.draw();assert.equal(copies.records.length,1);assert.match(copies.output(),/Perdido ou descartado/);
  copies.records[0].click();copies.draw();assert.match(copies.output(),/Slogan preservado na impressão/);assert(!copies.buttons.some(b=>b.label==='LOCALIZAR PORTADOR'));assert(copies.buttons.some(b=>b.label==='ABRIR EXEMPLAR NO ACERVO'));
  const ads=screen(f,'advertisements');assert.match(ads.output(),/0 exemplar\(es\) em circulação/);ads.records[0].click();ads.draw();assert.match(ads.output(),/Nenhum exemplar desta edição permanece em circulação/);assert(!ads.buttons.some(b=>b.label==='ABRIR JORNAL #201'));assert.match(ads.output(),/Slogan efetivamente impresso/);
});
