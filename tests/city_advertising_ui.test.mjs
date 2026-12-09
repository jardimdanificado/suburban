import test from 'node:test';
import assert from 'node:assert/strict';
import {renderAdvertising} from '../js/city_advertising_ui.js';
import {CityUI} from '../js/city_ui.js';
import {CityDesktop} from '../js/city_desktop.js';

function fixture() {
  const person=(id,name,jobId=null)=>({id,jobId,entity:{properties:{name}},accountId:`citizen:${id}`});
  const owner=person(7,'Ana'),employee=person(8,'Bia',10),otherOwner=person(9,'Carlos');
  const building=(id,name,x,y)=>({id,type:'pharmacy',active:true,width:4,depth:4,floors:1,
    entity:{x,y,properties:{name}},accountId:`building:${id}`,units:[],door:{x:x+2.5,y:y+4.5},inventory:{remedio:5}});
  const company=building(10,'Farmácia Aurora',8,8),other=building(20,'Farmácia Estrela',18,8),supplier=building(30,'Papelaria',28,24),remote=building(40,'Prédio do outro bairro',80,80);
  company.ownerId=owner.id;other.ownerId=otherOwner.id;
  const citizens=[owner,employee,otherOwner],buildings=[company,other,supplier,remote];
  const accounts=new Map([...citizens,...buildings].map(item=>[item.accountId,item]));accounts.set('treasury',{name:'Prefeitura'});
  const calls=[],city={initialSeed:42,minute:0,day:1,hour:9,world:{width:120,height:120,getTile:()=>0},
    buildings,citizens,accounts,building:id=>buildings.find(b=>b.id===id),
    society:{isAdult:()=>true,citizen:id=>citizens.find(c=>c.id===id)},justice:{art:[]},
    economy:{businesses:[company,other],goods:{panfletos:{price:40},faixas:{price:80},tinta:{price:100},remedio:{label:'Remédio',price:1290}}},
    walkable:()=>true,currency:{price:n=>n},politics:{policy:{minimumWage:5}},random:()=>0,
    accountName:id=>accounts.get(id)?.entity?.properties.name||id,
    paint:{stock:()=>[{color:'#123456'}],quote:()=>100},furniture:{benches:[{id:1,x:6.5,y:8.5,angle:0,kind:'bench'}]}};
  city.gigs={city,jobs:[],artworkMaterial:(kind,material)=>({good:material||'tinta',quantity:1}),artworkSupplier:()=>supplier,
    createAdvertisementOrder:(companyId,options)=>{calls.push({companyId,options});return {id:1};}};
  return {city,company,other,remote,owner,employee,calls};
}

function harness(f,overrides={}) {
  const controls=new Map(),buttons=new Map(),notes=[],values=new Map(),inputs=[];
  const ui={city:f.city,artworkDraft:{value:'Maré artística'},advertisingDraft:{value:''},
    selectControl:(p,key,options,value,change)=>controls.set(key,{options,value,change}),
    paneInput:(p,input)=>inputs.push(input),camera(){},...overrides};
  const p={x:0,y:0,w:500,top:0,bottom:2000,heading(){},note:text=>notes.push(text),
    space:n=>p.y+=n,kv:(key,value)=>values.set(key,value),button:(text,action)=>buttons.set(text,action),record(){},visible:()=>false};
  const draw=()=>{controls.clear();buttons.clear();notes.length=0;inputs.length=0;p.y=0;renderAdvertising(ui,p);};
  draw();return {ui,p,controls,buttons,notes,values,inputs,draw};
}

test('commercial drafting uses its own 1200-character input and generating text never hires an installer',()=>{
  const f=fixture(),h=harness(f);
  assert.equal(h.ui.advertisingDraft.value,'');assert.equal(h.ui.artworkDraft.value,'Maré artística');
  assert.equal(h.inputs[0],h.ui.advertisingDraft);
  h.buttons.get('GERAR TEXTO DO PRODUTO')();
  assert(h.ui.advertisingDraft.value.includes('Remédio'));assert(h.ui.advertisingDraft.value.replace(/\s/g,' ').includes('R$ 12,90'));
  assert.equal(h.ui.artworkDraft.value,'Maré artística');assert.equal(f.calls.length,0);
});

test('installation sends the selected company, seller, location, format and full custom copy',()=>{
  const f=fixture(),h=harness(f);
  h.controls.get('Vendedor').change(String(f.employee.id));h.controls.get('Onde instalar').change('sign');h.controls.get('Formato').change('graffiti');h.draw();
  const local=h.controls.get('Local disponível');assert(local.options.length);
  local.change(local.options.at(-1)[0]);h.draw();
  const text='Remédio por R$ 12,90. '+ 'Procure Bia na Farmácia Aurora. '.repeat(12);
  h.ui.advertisingDraft.value=text;
  const hire=[...h.buttons].find(([label])=>label.startsWith('CONTRATAR INSTALAÇÃO'));assert(hire);hire[1]();
  assert.deepEqual(f.calls,[{companyId:f.company.id,options:{surface:'sign',areaBuildingId:null,supportKey:local.options.at(-1)[0],format:'graffiti',sellerId:f.employee.id,text}}]);
  assert(h.ui.notice.includes('contratado'));assert(h.values.get('Material / instalação / autorização'));
});

test('wall posters offer varied or chosen tilt and send radians with the order',()=>{
  const f=fixture(),h=harness(f),tilt=h.controls.get('Inclinação do cartaz');assert(tilt);
  assert.equal(tilt.value,'auto');assert(tilt.options.some(([key])=>key==='0'));
  tilt.change('-12');h.draw();
  [...h.buttons].find(([label])=>label.startsWith('CONTRATAR INSTALAÇÃO'))[1]();
  assert.equal(f.calls[0].options.posterAngle,-12*Math.PI/180);
  assert(h.notes.some(text=>text.includes('cobrir pinturas e pixos')));
});

test('advertising lets the user choose upper floors before the location list is capped',()=>{
  const f=fixture();f.company.floors=9;
  for(let z=1;z<9;z++)for(let y=0;y<4;y++)for(let x=0;x<4;x++)f.company.units.push({id:`room:${z}:${x}:${y}`,x,y,z,hasWindow:false,ownerId:f.owner.accountId});
  const h=harness(f),floors=h.controls.get('Andar');assert(floors);
  assert(floors.options.some(([key,label])=>key==='8'&&label==='8º andar'));
  floors.change('8');h.draw();
  assert.equal(h.controls.get('Andar').value,'8');
  const local=h.controls.get('Local disponível');assert(local.options.length);
  assert(local.options.every(([key])=>key.endsWith(':8')));
  [...h.buttons].find(([label])=>label.startsWith('CONTRATAR INSTALAÇÃO'))[1]();
  assert(f.calls[0].options.supportKey.endsWith(':8'));
  f.company.floors=1;h.draw();assert.equal(h.ui.advertisingFloor,0);assert(!h.controls.has('Andar'));
});

test('a distant installation region changes available walls and accompanies the order payload',()=>{
  const f=fixture(),h=harness(f),near=h.ui.advertisingSupportKey,region=h.controls.get('Região da instalação');
  assert.equal(region.value,'');assert(region.options.some(([id,label])=>id===String(f.remote.id)&&label.includes('Prédio do outro bairro')&&label.includes('(82, 84)')));
  region.change(String(f.remote.id));assert.equal(h.ui.advertisingSupportKey,null);h.draw();
  assert.equal(h.ui.advertisingAreaBuildingId,f.remote.id);assert.notEqual(h.ui.advertisingSupportKey,near);
  const locations=h.controls.get('Local disponível');assert(locations.options.length);
  assert(locations.options.every(([,label])=>label.includes('Prédio do outro bairro')));
  [...h.buttons].find(([label])=>label.startsWith('CONTRATAR INSTALAÇÃO'))[1]();
  assert.equal(f.calls[0].companyId,f.company.id);assert.equal(f.calls[0].options.areaBuildingId,f.remote.id);
  assert.equal(f.calls[0].options.supportKey,h.ui.advertisingSupportKey);
  h.controls.get('Região da instalação').change('');assert.equal(h.ui.advertisingAreaBuildingId,null);h.draw();
  assert.equal(h.ui.advertisingSupportKey,near);
});

test('demolished reference buildings leave the region selector and reset the unavailable location',()=>{
  const f=fixture(),h=harness(f,{advertisingAreaBuildingId:f.remote.id});
  f.remote.entity.destroyed=true;h.draw();
  assert.equal(h.ui.advertisingAreaBuildingId,null);
  assert(!h.controls.get('Região da instalação').options.some(([id])=>id===String(f.remote.id)));
  assert(h.ui.advertisingSupportKey&&!h.ui.advertisingSupportKey.includes(`wall:${f.remote.id}:`));
});

test('switching companies clears old commercial copy and resets seller and location',()=>{
  const f=fixture(),h=harness(f);h.buttons.get('GERAR TEXTO DO PRODUTO')();
  h.controls.get('Vendedor').change(String(f.employee.id));h.controls.get('Empresa anunciante').change(String(f.other.id));h.draw();
  assert.equal(h.ui.advertisingCompanyId,f.other.id);assert.equal(h.ui.advertisingDraft.value,'');
  assert.equal(h.ui.advertisingSellerId,f.other.ownerId);assert.equal(h.ui.artworkDraft.value,'Maré artística');
  h.buttons.get('GERAR TEXTO DO PRODUTO')();assert(h.ui.advertisingDraft.value.includes('Farmácia Estrela'));
});

test('queued worker commands show a pending request without inventing an installation id',()=>{
  const f=fixture();f.city.gigs.createAdvertisementOrder=()=>true;const h=harness(f);
  [...h.buttons].find(([label])=>label.startsWith('CONTRATAR INSTALAÇÃO'))[1]();
  assert.equal(h.ui.notice,'Pedido de anúncio enviado à simulação.');assert(!h.ui.notice.includes('undefined'));
});

test('unavailable companies, sellers and surfaces leave no installation action',()=>{
  for(const state of ['companies','sellers','surface']){
    const f=fixture();if(state==='companies')f.city.economy.businesses=[];
    if(state==='sellers')f.city.citizens=[];
    const h=harness(f,state==='surface'?{advertisingSurface:'ground'}:{});
    assert(![...h.buttons.keys()].some(label=>label.startsWith('CONTRATAR INSTALAÇÃO')),state);
    assert(h.notes.some(text=>/Nenhuma empresa|vendedor adulto|Nenhuma superfície/u.test(text)),state);
  }
});

test('detached advertising windows preserve draft and selected installation options',()=>{
  const originalWindow=globalThis.window,originalDocument=globalThis.document;
  globalThis.window={innerWidth:1100,innerHeight:800,location:{search:''}};
  globalThis.document={createElement:()=>({style:{},value:'',setAttribute(){},addEventListener(){},append(){}})};
  try{
    const f=fixture(),desktop=new CityDesktop({city:f.city,root:{append(){}},select(){},camera(){},initialModule:null});
    const source=desktop.openModule('urban-art');Object.assign(source,{views:{'urban-art':'advertising'},advertisingCompanyId:f.company.id,
      advertisingSellerId:f.employee.id,advertisingDraftCompanyId:f.company.id,advertisingAreaBuildingId:f.remote.id,advertisingSurface:'sign',advertisingFormat:'graffiti',advertisingFloor:3,advertisingPosterAngle:'-12',advertisingSupportKey:'selected-sign'});
    source.advertisingDraft.value='Texto comercial de teste';
    assert.equal(source.advertisingDraft.maxLength,1200);assert(source.inputs.includes(source.advertisingDraft));
    const detached=desktop.openPanel(source,{}, {separate:true});
    assert.notEqual(detached,source);assert.notEqual(detached.advertisingDraft,source.advertisingDraft);
    for(const field of ['advertisingCompanyId','advertisingSellerId','advertisingDraftCompanyId','advertisingAreaBuildingId','advertisingSurface','advertisingFormat','advertisingFloor','advertisingPosterAngle','advertisingSupportKey'])assert.equal(detached[field],source[field],field);
    assert.equal(detached.advertisingDraft.value,source.advertisingDraft.value);
    source.remember();source.advertisingSurface='wall';source.advertisingAreaBuildingId=null;source.back();assert.equal(source.advertisingSurface,'sign');assert.equal(source.advertisingAreaBuildingId,f.remote.id);
    const direct=new CityUI({city:f.city,root:{append(){}},select(){},camera(){}});assert.equal(direct.advertisingDraft.value,'');
  }finally{if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
});
