import test from 'node:test';
import assert from 'node:assert/strict';
import {renderElectionMonitor} from '../js/city_election_ui.js';
import {renderMayorElection} from '../js/city_mayor_play.js';
import {renderPolitics,renderCitizenPolitics} from '../js/city_politics_ui.js';
import {renderBuildingCampaignMaterials} from '../js/city_campaign_ui.js';

function page(){
  const buttons=[],tables=[],records=[];
  const p=new Proxy({
    y:0,x:0,w:360,visible:()=>false,
    button(label,click){buttons.push({label,click});},
    windowLink(label,click){buttons.push({label,click});},
    links(rows){buttons.push(...rows);},
    buttons(rows){buttons.push(...rows);},
    record(title,subtitle,click){records.push({title,subtitle,click});},
    table(columns,rows){tables.push({columns,rows});},
    block(title,subtitle,draw){draw(p);},
  },{get:(target,key)=>target[key]||(()=>{})});
  return {p,buttons,tables,records};
}

function fixture(){
  const mayor={citizenId:12,partyId:3,name:'Ana Pereira',promises:[]},council={citizenId:25,partyId:3,name:'João Silva'},election={id:42,status:'campaign',candidates:[mayor],councilCandidates:[council],startedAt:100,voteAt:500,events:[],polls:[]},routes=[];
  const politics={active:election,elections:[],party:()=>({id:3,name:'Partido da Vila',short:'PV'}),partyAccount:()=>({balance:5000}),campaigns:{getMaterials:()=>({decorations:[]})}};
  const city={minute:200,mayorCampaign:{mode:'play',partyId:3},politics,citizens:[],society:{citizen:id=>({id})}};
  const ui={city,electionId:election.id,electionView:'campaign',selectControl(){},resetScroll(){},openPanel(route){routes.push(route);return route;}};
  return {ui,election,mayor,council,routes};
}

test('election monitor opens the campaign center for both mayoral and council candidacies',()=>{
  const f=fixture(),render=page();renderElectionMonitor(f.ui,render.p);
  const mayorRow=render.tables.flatMap(table=>table.rows).find(row=>row.cells[0]===f.mayor.name);
  const councilRow=render.tables.flatMap(table=>table.rows).find(row=>row.cells[0]===f.council.name);
  assert(mayorRow);assert(councilRow);
  for(const [row,candidate]of [[mayorRow,f.mayor],[councilRow,f.council]]){
    row.click();const route=f.routes.at(-1);
    assert.equal(route.politicsTab,'campaign');assert.equal(route.campaignElectionId,f.election.id);assert.equal(route.campaignCandidateId,candidate.citizenId);
  }
  render.buttons.find(button=>button.label==='ACOMPANHAR MATERIAIS E INSTALAÇÕES').click();
  assert.equal(f.routes.at(-1).campaignCandidateId,null);
});

test('election monitor keeps the materials center accessible before any candidacy or installation exists',()=>{
  const f=fixture();f.election.candidates=[];f.election.councilCandidates=[];const render=page();renderElectionMonitor(f.ui,render.p);
  render.buttons.find(button=>button.label==='ACOMPANHAR MATERIAIS E INSTALAÇÕES').click();
  assert.equal(f.routes.at(-1).campaignElectionId,f.election.id);
});

test('party desk links to its candidate installations outside an active campaign using the last election',()=>{
  const f=fixture();f.election.status='completed';f.ui.city.politics.active=null;f.ui.city.politics.lastResult=f.election;f.ui.mayorSection='propaganda';
  const render=page();renderMayorElection(f.ui,render.p);
  render.buttons.find(button=>button.label==='ACOMPANHAR MATERIAIS E INSTALAÇÕES').click();
  const route=f.routes.at(-1);assert.equal(route.campaignElectionId,f.election.id);assert.equal(route.campaignCandidateId,f.mayor.citizenId);assert.equal(route.campaignTrackingView,'installations');
});

test('politics campaign panel selects historical council campaigns and keeps installations within the chosen election and candidate',()=>{
  const f=fixture(),old={...f.election,id:41,status:'completed'},controls=[],decorations=[];
  const add=(id,electionId,candidate,buildingId=8,until=700)=>decorations.push({id,electionId,candidateId:candidate.citizenId,candidateName:candidate.name,kind:'banner',campaignFormat:'faixa',buildingId,installedAt:100+id,until,entity:{x:10+id,y:20,destroyed:false}});
  add(1,42,f.mayor);add(2,42,f.council);add(3,41,f.council);add(4,41,f.mayor);
  f.ui.city.politics.lastResult=old;f.ui.city.politics.elections=[old];f.ui.city.politics.campaigns.materials={missions:[],decorations};
  f.ui.city.publications={documents:new Map()};f.ui.city.buildings=[];f.ui.city.building=()=>null;
  Object.assign(f.ui,{politicsTab:'campaign',campaignElectionId:41,campaignTrackingView:'installations',campaignCandidateId:null,query:'',selectControl(p,label,options,value,change){controls.push({label,options,value,change});},openPanel(route){f.routes.push(route);Object.assign(f.ui,route);return f.ui;}});
  const draw=()=>{controls.length=0;const render=page();renderPolitics(f.ui,render.p);return render;};
  let render=draw();
  assert.equal(controls.find(c=>c.label==='Eleição acompanhada').value,41);
  const choose=controls.find(c=>c.label==='Escolher candidatura');assert(choose.options.some(([id,label])=>id===f.council.citizenId&&label.includes('Vereador')));
  choose.change(String(f.council.citizenId));render=draw();
  assert.equal(render.records.length,1);assert.match(render.records[0].title,/João Silva/);render.records[0].click();
  assert.equal(f.ui.campaignTrackingItemId,'installation:3');
  controls.find(c=>c.label==='Eleição acompanhada').change('42');
  assert.equal(f.ui.campaignElectionId,42);assert.equal(f.ui.campaignCandidateId,null);assert.equal(f.ui.campaignTrackingItemId,null);
  render=draw();render.buttons.find(b=>b.label==='Instalações no mapa').click();render=draw();
  assert.equal(render.records.length,2);assert.deepEqual(render.records.map(r=>r.title).sort(),['Faixa de fachada · Ana Pereira','Faixa de fachada · João Silva']);
  controls.find(c=>c.label==='Escolher candidatura').change(String(f.council.citizenId));render=draw();render.records[0].click();
  assert.equal(f.ui.campaignTrackingItemId,'installation:2');
});

test('building campaign materials opens the exact active installation and excludes another building and expired pieces',()=>{
  const f=fixture(),decorations=[
    {id:1,buildingId:8,candidateId:f.council.citizenId,candidateName:f.council.name,electionId:42,kind:'window_flag',until:500,installedAt:100,entity:{destroyed:false}},
    {id:2,buildingId:9,candidateId:f.mayor.citizenId,electionId:42,kind:'banner',until:500,entity:{destroyed:false}},
    {id:3,buildingId:8,candidateId:f.mayor.citizenId,electionId:42,kind:'banner',until:199,entity:{destroyed:false}},
  ];
  f.ui.city.politics.campaigns.materials={decorations};f.ui.section=(p,key,label,draw)=>draw();
  const render=page();renderBuildingCampaignMaterials(f.ui,render.p,{id:8});
  assert.equal(render.tables.length,1);assert.equal(render.tables[0].rows.length,1);
  render.tables[0].rows[0].click();const route=f.routes.at(-1);
  assert.equal(route.campaignCandidateId,f.council.citizenId);assert.equal(route.campaignTrackingView,'installations');assert.equal(route.campaignTrackingItemId,'installation:1');
});

test('a council candidate citizen profile links to the election containing their candidacy even after it ends',()=>{
  const f=fixture(),historical={...f.election,id:41,status:'completed'};
  f.ui.city.politics.lastResult=historical;f.ui.city.politics.active={...f.election,councilCandidates:[]};f.ui.city.politics.council={members:[]};f.ui.city.economy={mayorId:-1};
  f.ui.section=()=>{};const citizen={id:f.council.citizenId,political:{partyId:3,memories:[],support:{},loyalty:0.5}},render=page();
  renderCitizenPolitics(f.ui,render.p,citizen);
  render.buttons.find(button=>button.label==='ACOMPANHAR CAMPANHA E MATERIAIS').click();
  assert.equal(f.routes.at(-1).campaignElectionId,41);assert.equal(f.routes.at(-1).campaignCandidateId,citizen.id);
});
