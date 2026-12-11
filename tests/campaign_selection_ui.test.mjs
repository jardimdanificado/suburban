import test from 'node:test';
import assert from 'node:assert/strict';
import {CityUI} from '../js/city_ui.js';
import {CityDesktop} from '../js/city_desktop.js';
import {renderCampaignInstallationInspector} from '../js/city_campaign_ui.js';

function fixture(){
  const candidate={id:12,entity:{id:12,properties:{name:'Ana Candidata'}}},owner={id:52,entity:{id:52,properties:{name:'Pedro Morador'}}};
  const building={id:8,entity:{id:8,properties:{name:'Casa Amarela'}}};building.entity.properties.cityBuilding=building;
  const election={id:42,candidates:[{citizenId:12,name:'Ana Candidata',slogan:'Slogan atual'}],councilCandidates:[]};
  const d={id:19,kind:'banner',campaignFormat:'faixa',electionId:42,candidateId:12,candidateName:'Ana Candidata',partyId:3,partyName:'Partido preservado',partyNumber:27,candidateNumber:27001,slogan:'Slogan instalado',buildingId:8,controllerId:52,fee:500,installedAt:100,until:3000,missionId:19,entity:{id:99,x:10.5,y:20.25,properties:{name:'Faixa de Ana'}}};d.entity.properties.campaignDecoration=d;
  const city={minute:200,world:{seed:1,width:128},buildings:[building],building:id=>id===8?building:null,units:new Map(),society:{citizen:id=>[candidate,owner].find(c=>c.id===id)},politics:{active:election,lastResult:null,elections:[],party:id=>id===3?{id:3,name:'Partido atual'}:null,campaigns:{materials:{decorations:[d],missions:[]}}},justice:{art:[]},economy:{businesses:[]}};
  return {city,d,election,candidate,owner,building};
}
function page(){
  const text=[],buttons=[],p={x:0,y:0,w:340,visible:()=>false};
  p.heading=p.note=p.kv=(...args)=>text.push(args.join(' '));
  p.button=(label,click)=>buttons.push({label,click});p.links=p.buttons=rows=>buttons.push(...rows);
  return {p,text,buttons,output:()=>text.join('\n')};
}
function withDom(run){
  const previous={window:globalThis.window,document:globalThis.document};
  globalThis.window={innerWidth:1000,innerHeight:700,location:{search:''}};
  globalThis.document={createElement:()=>({style:{},value:'',setAttribute(){},addEventListener(){},append(){},remove(){}})};
  try{return run();}finally{globalThis.window=previous.window;globalThis.document=previous.document;}
}

test('map selection opens and reuses a dossier for the exact campaign piece and routes its links to the campaign module',()=>withDom(()=>{
  const f=fixture(),locations=[],desktop=new CityDesktop({city:f.city,root:{append(){}},initialModule:null,camera:(x,y)=>locations.push({x,y}),select:entity=>desktop.setSelection(entity)});
  desktop.setSelection(f.d.entity);const state=desktop.active,win=desktop.manager.active;
  assert.equal(win.id,'campaign-material:19');assert.equal(win.kind,'dossier');assert.equal(state.tab,'campaign-material');assert.equal(state.selected,f.d.entity);assert.equal(desktop.lastSelected,f.d.entity);
  desktop.setSelection(f.d.entity);assert.equal(desktop.active,state);assert.equal(desktop.manager.windows.length,1);
  const s=page();state.detail(s.p);assert.match(s.output(),/Faixa de fachada/);assert.match(s.output(),/Partido preservado/);assert.match(s.output(),/27001/);assert.match(s.output(),/Slogan instalado/);assert.doesNotMatch(s.output(),/Slogan atual|Partido atual/);
  s.buttons.find(b=>b.label==='LOCALIZAR NO MAPA').click();assert.deepEqual(locations,[{x:10.5,y:20.25}]);
  s.buttons.find(b=>b.label==='VER INSTALAÇÃO NA CENTRAL').click();
  const campaign=desktop.active;assert.equal(desktop.manager.active.id,'module:government');assert.equal(campaign.selected,null);assert.equal(campaign.campaignElectionId,42);assert.equal(campaign.campaignCandidateId,12);assert.equal(campaign.campaignTrackingView,'installations');assert.equal(campaign.campaignTrackingItemId,'installation:19');assert.equal(state.selected,f.d.entity);
  s.buttons.find(b=>b.label==='VER CONTRATO').click();assert.equal(desktop.active.campaignTrackingView,'contracts');assert.equal(desktop.active.campaignTrackingItemId,'mission:19');
  s.buttons.find(b=>b.label==='ABRIR IMÓVEL').click();assert.equal(desktop.active.selected,f.building.entity);
}));

test('standalone CityUI selection renders installed material without requiring an election record',()=>withDom(()=>{
  const f=fixture();f.city.politics.active=null;delete f.d.electionId;
  const ui=new CityUI({city:f.city,root:{append(){}},select(){},camera(){}});ui.setSelection(f.d.entity);
  assert.equal(ui.tab,'campaign-material');const s=page();ui.content(s.p);
  assert.match(s.output(),/Ana Candidata/);assert.match(s.output(),/Slogan instalado/);assert.match(s.output(),/Casa Amarela/);assert.match(s.output(),/Prazo previsto/);
  assert(s.buttons.some(b=>b.label==='ABRIR CANDIDATO'));assert(s.buttons.some(b=>b.label==='RESPONSÁVEL PELO LOCAL'));assert(!s.buttons.some(b=>b.label==='VER INSTALAÇÃO NA CENTRAL'||b.label==='VER CONTRATO'));
}));

test('window and roof flags, street flags, posters and paint share the physical material inspector',()=>{
  const f=fixture(),kinds=[['window_flag','Bandeira de janela'],['roof_flag','Bandeira de telhado'],['flag','Bandeira'],['poster','Cartazete'],['paint','Pintura']];
  for(const [kind,label] of kinds){
    const s=page(),ui={city:f.city,camera(){},openBuilding(){},openCitizen(){}};
    renderCampaignInstallationInspector(ui,s.p,{...f.d,kind,campaignFormat:null});assert.match(s.output(),new RegExp(label));
    assert.match(s.output(),/Ana Candidata/);assert.match(s.output(),/Slogan instalado/);
  }
});

test('a removed material retains its saved details without a map location action',()=>{
  const f=fixture();f.d.entity.destroyed=true;const s=page();renderCampaignInstallationInspector({city:f.city},s.p,f.d);
  assert.match(s.output(),/Retirada/);assert.match(s.output(),/Slogan instalado/);assert(!s.buttons.some(b=>b.label==='LOCALIZAR NO MAPA'));
});

test('campaign interventions retain the artwork inspector without replacing the installed campaign snapshot',()=>withDom(()=>{
  const f=fixture(),piece={id:77,campaignDecorationId:19,layers:[{message:'Intervenção'}]};f.city.justice.art=[piece];f.d.urbanArtId=77;
  const ui=new CityUI({city:f.city,root:{append(){}},select(){},camera(){}}),inspected=[];ui.artworkInspector=(p,art)=>inspected.push(art);ui.setSelection(f.d.entity);
  const material=page();ui.detail(material.p);assert.match(material.output(),/Slogan instalado/);assert.equal(inspected.length,0);
  material.buttons.find(b=>b.label==='Intervenções na peça').click();ui.detail(page().p);assert.deepEqual(inspected,[piece]);
  const intervention=page();ui.detail(intervention.p);intervention.buttons.find(b=>b.label==='Material eleitoral').click();const restored=page();ui.detail(restored.p);assert.match(restored.output(),/Slogan instalado/);
}));
