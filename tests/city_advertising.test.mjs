import test from 'node:test';
import assert from 'node:assert/strict';
import {CityJustice} from '../js/city_justice.js';
import {CityGigs} from '../js/city_gigs.js';
import {CityPublications} from '../js/city_publications.js';
import {advertisementSurfaces} from '../js/city_advertising_surfaces.js';
import {updateAdvertising,createAdvertisementOrder} from '../js/city_advertising.js';

function fixture(){
  const person=(id,name)=>({id,accountId:`citizen:${id}`,balance:0,entity:{x:3.5,y:3.5,properties:{name}},businessIds:[],skills:{artistic:20},needs:{energy:95,health:95},path:[]});
  const seller=person(1,'Ana Vendedora'),owner=person(2,'Dono do imóvel'),installer=person(3,'Bia Anunciante');
  seller.businessIds=[10];owner.jobId=99;
  const building=(id,name,x,y)=>({id,type:'pharmacy',active:true,width:4,depth:4,floors:1,rotation:0,units:[],inventory:{},accountId:`building:${id}`,balance:0,entity:{x,y,properties:{name}},door:{x:x+2.5,y:y+4.5}});
  const company=building(10,'Farmácia Estrela',2,2),site=building(20,'Prédio de José',8,8),supplier=building(30,'Papelaria e tintas',22,22);
  company.ownerId=1;company.balance=50000;site.ownerId=2;
  supplier.type='paintworks';supplier.inventory={panfletos:10,faixas:10,tinta:10};supplier.paintLots=[{color:'#3570ad',quantity:10}];
  const citizens=[seller,owner,installer],buildings=[company,site,supplier],accounts=new Map([...citizens,...buildings].map(a=>[a.accountId,a]));accounts.set('treasury',{balance:0});
  let sequence=0;
  const city={initialSeed:11,minute:3,hour:8,day:1,spawn:{x:1.5,y:1.5},citizens,buildings,accounts,units:new Map(),occupied:new Set(),
    world:{width:40,height:40,getTile:(x,y)=>y===16?8:0},traffic:new Map(),
    building:id=>buildings.find(b=>b.id===id),society:{citizen:id=>citizens.find(c=>c.id===id),isAdult:()=>true},
    walkable:(x,y)=>x>=0&&y>=0&&x<40&&y<40&&!buildings.some(b=>!b.entity.destroyed&&x>=b.entity.x&&x<b.entity.x+b.width&&y>=b.entity.y&&y<b.entity.y+b.depth),
    findPath:(from,to)=>[{x:to.x,y:to.y}],urgentNeed:()=>false,random:()=>0,currency:{price:n=>Math.round(n)},
    politics:{policy:{minimumWage:5},parties:[],officeHolder:()=>false},
    history:{entries:[],record:()=>({id:++sequence})},log:()=>({id:++sequence}),
    createEntity:data=>({...data,id:++sequence,destroyed:false}),accountName:id=>accounts.get(id)?.entity?.properties.name||id,
    sanitation:{streetFeces:new Map()},nature:{plants:new Map(),tiles:new Map()},
    furniture:{benches:[{id:1,x:6.5,y:10.5,angle:0,kind:'bench',seats:[null,null]}],release:()=>{}},
    transfer(from,to,amount){const a=accounts.get(from),b=accounts.get(to);if(!a||!b||!Number.isSafeInteger(amount)||amount<=0||a.balance<amount)return false;a.balance-=amount;b.balance+=amount;return true;}};
  city.paint={stock:b=>b.paintLots||[],available:b=>(b.paintLots||[]).reduce((n,l)=>n+l.quantity,0),quote:()=>100,
    take(b,n){if(this.available(b)<n)return null;b.paintLots[0].quantity-=n;b.inventory.tinta-=n;return [{quantity:n,color:b.paintLots[0].color}];}};
  city.economy={city,businesses:[],goods:{panfletos:{price:40},faixas:{price:80},tinta:{price:100},remedio:{label:'Remédio',price:1290}},consumed:{},recordGoods:()=>{},practice:()=>{}};
  city.justice=new CityJustice(city);city.gigs=new CityGigs(city);city.publications=new CityPublications(city);
  return {city,company,site,supplier,seller,owner,installer};
}
function order(f,{surface='wall',format='poster',text='Remédio por R$ 12,90. Converse com Ana.',...options}={}){
  const supports=advertisementSurfaces(f.city,f.company,{surface}),support=supports.find(s=>s.buildingId===f.site.id)||supports[0];assert(support,surface);
  const job=f.city.gigs.createAdvertisementOrder(f.company.id,{surface,supportKey:support.key,format,text,...options});assert(job);return job;
}
function finish(city,job){
  for(let i=0;i<50&&!['completed','cancelled'].includes(job.status);i++){
    for(const c of city.citizens){const p=c.path.shift();if(p){c.entity.x=p.x;c.entity.y=p.y;}}
    city.gigs.updateMinute();city.minute++;
  }
  assert.equal(job.status,'completed',job.cancelReason||job.waitingReason);
  return city.justice.art.find(p=>p.id===job.artworkId);
}
function upperOrder(f,{surface='wall',format='poster'}={}){
  f.site.floors=3;
  for(let z=0;z<3;z++)for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    const unit={id:`${f.site.id}:${z}:${x}:${y}`,buildingId:f.site.id,x,y,z,ownerId:z===2?f.owner.accountId:f.seller.accountId,hasWindow:false};
    f.site.units.push(unit);f.city.units.set(unit.id,unit);
  }
  f.city.random=()=>.5;
  const support=advertisementSurfaces(f.city,f.company,{surface,format}).find(s=>s.buildingId===f.site.id&&s.floor===2&&(surface==='facade'||s.tileWidth===1));
  assert(support,'an upper wall must be available');
  const job=f.city.gigs.createAdvertisementOrder(f.company.id,{surface,format,supportKey:support.key});assert(job);
  return job;
}
const totalMoney=city=>[...city.accounts.values()].reduce((n,a)=>n+a.balance,0);

for(const [surface,format] of [['wall','poster'],['facade','poster'],['facade','banner'],['wall','graffiti']])test(`upper ${surface} ${format} climbs, installs once and descends without a crime`,()=>{
  const f=fixture(),job=upperOrder(f,{surface,format}),money=totalMoney(f.city);
  for(let i=0;i<20&&!f.installer.climbing;i++){
    for(const c of f.city.citizens){const point=c.path.shift();if(point)Object.assign(c.entity,point);}
    f.city.gigs.updateMinute();f.city.minute++;
  }
  assert.equal(f.installer.climbing?.phase,'up');assert.equal(job.progress,0);
  assert.equal(f.supplier.inventory.panfletos,10);assert.equal(f.owner.balance,0);assert.equal(f.city.justice.art.length,0);
  assert.equal(f.installer.graffitiMission,undefined);
  const piece=finish(f.city,job);
  assert.equal(piece.support.floor,2);assert(piece.support.position.z>3.6);
  assert.equal(f.installer.climbing,null);assert.equal(f.installer.informalJobId,null);assert.equal(f.installer.task,null);
  assert.equal(f.owner.balance,piece.permissionPaid);assert.equal(f.seller.balance,0,'owners of other floors do not receive the rent');
  assert.equal(f.city.justice.cases.length,0);assert.equal(totalMoney(f.city),money);
  assert.equal(f.city.economy.consumed[format==='poster'?'panfletos':format==='banner'?'faixas':'tinta'],1);
  assert.equal(f.city.justice.art.length,1);assert.equal(f.city.gigs.completed,1);
  f.city.justice.updateStreetGraffitiSupports();assert.equal(piece.entity.destroyed,false);assert(piece.support.position.z>3.6);
  const balance=f.owner.balance;f.city.gigs.updateMinute();assert.equal(f.owner.balance,balance);
  f.site.floors=1;f.city.structureRevision=1;f.city.justice.updateStreetGraffitiSupports();assert.equal(piece.entity.destroyed,true,'a removed floor cannot leave its advertisement suspended');
});

for(const change of ['owner','floor','fall','urgent'])test(`upper installation handles ${change} during climbing without consuming or paying permission`,()=>{
  const f=fixture(),job=upperOrder(f);
  for(let i=0;i<20&&!f.installer.climbing;i++){
    for(const c of f.city.citizens){const point=c.path.shift();if(point)Object.assign(c.entity,point);}
    f.city.gigs.updateMinute();f.city.minute++;
  }
  assert(f.installer.climbing);
  if(change==='owner')for(const unit of f.site.units.filter(unit=>job.artworkFacadeSupport.unitIds.includes(unit.id)))unit.ownerId=f.seller.accountId;
  if(change==='floor')f.site.floors=1;
  if(change==='fall')f.city.random=()=>0;
  if(change==='urgent')f.city.urgentNeed=()=>true;
  f.city.gigs.updateMinute();
  assert.equal(job.status,change==='urgent'?'open':'cancelled');assert.equal(f.installer.climbing,null);
  assert.equal(f.installer.skybridgeZ,0);assert.equal(f.owner.balance,0);assert.equal(f.supplier.inventory.panfletos,10);assert.equal(f.city.justice.art.length,0);
  if(change==='fall')assert(f.installer.needs.health<95);
});

for(const change of ['task','custody','death','fall','owner'])test(`an installed upper advertisement is settled once after ${change} during descent`,()=>{
  const f=fixture();f.supplier.inventory.panfletos=1;
  const job=upperOrder(f),money=totalMoney(f.city);
  for(let i=0;i<50&&!job.wallAccess?.returning;i++){
    for(const c of f.city.citizens){const point=c.path.shift();if(point)Object.assign(c.entity,point);}
    f.city.gigs.updateMinute();f.city.minute++;
  }
  assert.equal(f.installer.climbing?.phase,'down');assert(job.artworkId);assert.equal(f.supplier.inventory.panfletos,0);
  const permission=f.owner.balance;
  f.city.minute+=((job.id-f.city.minute)%3+3)%3;
  if(change==='task')f.installer.task='walk';
  if(change==='custody'){f.installer.custody=true;f.installer.task='custody';f.installer.path=[{x:1.5,y:1.5}];}
  if(change==='death')f.installer.dead=true;
  if(change==='fall')f.city.random=()=>0;
  if(change==='owner')for(const unit of f.site.units)unit.ownerId=f.seller.accountId;
  for(let i=0;i<20&&job.status==='working';i++){f.city.gigs.updateMinute();f.city.minute++;}
  assert.equal(job.status,'completed');assert.equal(f.installer.climbing,null);assert.equal(f.installer.informalJobId,null);
  assert.equal(f.city.justice.art.length,1);assert.equal(f.city.gigs.completed,1);assert.equal(f.owner.balance,permission);
  assert.equal(f.city.economy.consumed.panfletos,1);assert.equal(f.city.accounts.get(job.accountId).balance,0);assert.equal(totalMoney(f.city),money);
  if(change==='task')assert.equal(f.installer.task,'walk');
  if(change==='custody'){assert.equal(f.installer.task,'custody');assert.deepEqual(f.installer.path,[{x:1.5,y:1.5}]);}
  const payment=f.installer.balance;f.city.gigs.updateMinute();assert.equal(f.installer.balance,payment);
});

test('an automatically selected support is revalidated before reserving company funds',()=>{
  for(const invalidate of [
    (f,s)=>{f.site.entity.destroyed=true;},
    (f,s)=>{f.site.width++;},
    (f,s)=>{f.city.gigs.jobs.push({id:99,status:'open',artworkFacadeSupport:s});},
    (f,s)=>{f.city.politics.campaigns={materials:{missions:[{id:1,kind:'poster',status:'assigned',destination:{support:s}}]}};},
    (f,s)=>{f.city.walkable=()=>false;},
    (f,s)=>{f.city.accounts.delete(f.owner.accountId);}
  ]){
    const f=fixture(),support=advertisementSurfaces(f.city,f.company,{surface:'wall',areaBuildingId:f.site.id,format:'poster'}).find(s=>s.buildingId===f.site.id),before=f.company.balance;
    assert(support);invalidate(f,support);
    assert.equal(createAdvertisementOrder(f.city.gigs,f.company.id,{surface:'wall',areaBuildingId:f.site.id,supportKey:support.key,format:'poster'},support),false);
    assert.equal(f.company.balance,before);assert(!f.city.gigs.jobs.some(j=>j.advertisement));
  }
});

test('installer walks to the private wall before consuming a poster or paying either person',()=>{
  const f=fixture(),{city,company,supplier,owner,installer}=f,money=totalMoney(city),doc=city.publications.stock(supplier,'panfletos'),job=order(f);
  assert.equal(city.justice.art.length,0);assert.equal(owner.balance,0);assert.equal(installer.balance,0);assert.equal(supplier.inventory.panfletos,10);
  for(let i=0;i<4;i++){city.gigs.updateMinute();city.minute++;}
  assert(installer.path.length);assert.equal(job.status,'working');assert.equal(city.justice.art.length,0);assert.equal(owner.balance,0);
  const piece=finish(city,job);
  assert.equal(piece.companyId,company.id);assert.equal(piece.buildingId,f.site.id);assert.equal(piece.creatorId,installer.id);assert.equal(piece.sellerName,'Ana Vendedora');assert(piece.companyLogo);
  assert.equal(piece.permissionPaid,job.advertisement.permissionFee);assert.equal(owner.balance,piece.permissionPaid);assert.equal(installer.balance,job.advertisement.laborFee);assert.equal(supplier.balance,40);
  assert.equal(supplier.inventory.panfletos,9);assert.equal(city.economy.consumed.panfletos,1);assert(doc.lost);assert.equal(city.publications.owned(supplier.accountId).length,0);
  assert.equal(city.accounts.get(job.accountId).balance,0);assert.equal(totalMoney(city),money);
  assert.equal(company.totalExpenses,job.fee);
  for(let i=0;i<3;i++){city.gigs.updateMinute();city.minute++;}assert.equal(owner.balance,piece.permissionPaid);
});

test('a company hires an installer in a distant region while retaining its identity and paying the local owner',()=>{
  const f=fixture(),{city,company,site,owner,installer}=f;
  Object.assign(site.entity,{x:28,y:28});site.door={x:30.5,y:32.5};
  const supports=advertisementSurfaces(city,company,{surface:'wall',areaBuildingId:site.id}),support=supports.find(s=>s.buildingId===site.id);assert(support);
  assert(Math.hypot(support.approach.x-company.door.x,support.approach.y-company.door.y)>18);
  const before=company.balance,options={surface:'wall',supportKey:support.key,text:'Oferta em toda a cidade.'};
  assert.equal(city.gigs.createAdvertisementOrder(company.id,options),false,'distant support requires the selected region');
  assert.equal(company.balance,before);
  const job=city.gigs.createAdvertisementOrder(company.id,{...options,areaBuildingId:site.id});assert(job);
  for(let i=0;i<3&&!installer.path.length;i++){city.gigs.updateMinute();city.minute++;}
  assert.deepEqual(installer.path.at(-1),support.approach);assert.equal(owner.balance,0);
  const piece=finish(city,job);
  assert.equal(piece.companyId,company.id);assert.equal(piece.buildingId,site.id);assert.equal(piece.areaBuildingId,site.id);
  assert.equal(piece.sellerName,f.seller.entity.properties.name);assert.equal(owner.balance,piece.permissionPaid);
  assert.equal(company.balance,before-job.fee);
});

test('an invalid installation region cannot reserve company money',()=>{
  const f=fixture(),before=f.company.balance;
  for(const areaBuildingId of [-1,'missing'])assert.equal(f.city.gigs.createAdvertisementOrder(f.company.id,{areaBuildingId}),false);
  f.site.entity.destroyed=true;
  assert.equal(f.city.gigs.createAdvertisementOrder(f.company.id,{areaBuildingId:f.site.id}),false);
  assert.equal(f.company.balance,before);assert.equal(f.city.gigs.jobs.length,0);
});

test('paid graffiti preserves full commercial text, creates no crime, and does not authorize later vandalism',()=>{
  const f=fixture(),text='Produto a R$ 12,90. '+('Conheça a Farmácia Estrela e procure Ana. '.repeat(6)),job=order(f,{format:'graffiti',text}),piece=finish(f.city,job);
  assert.equal(piece.message,text.trim());assert.equal(piece.kind,'graffiti');assert.equal(f.city.economy.consumed.tinta,1);assert.equal(f.city.justice.cases.length,0);
  assert.equal(piece.advertisingPermission.authorized,true);assert.notEqual(piece.graffitiPermission?.authorized,true);
  // An unrelated tag is still judged by the ordinary graffiti law.
  const recorded=[];f.city.justice.crimeRecord=(...args)=>{recorded.push(args);return {id:4};};
  f.installer.entity.x=piece.entity.x;f.installer.entity.y=piece.entity.y;
  f.city.justice.defaceArtwork(piece.id,f.installer.id,'Outra mensagem');
  assert.equal(recorded[0][0],'graffiti');assert.equal(recorded[0][3].ownerAuthorized,false);
});

for(const surface of ['facade','ground','bench','sign'])test(`${surface} ads install physically and survive justice support maintenance`,()=>{
  const f=fixture(),job=order(f,{surface,format:surface==='facade'?'banner':'poster'}),piece=finish(f.city,job);
  f.city.justice.updateStreetGraffitiSupports();assert.equal(piece.entity.destroyed,false);
  assert.equal(piece.support.kind,surface==='facade'?'facade-banner':'street-graffiti');
  assert.equal(f.city.justice.cases.length,0);
  if(surface==='bench'||surface==='ground')assert.equal(f.city.accounts.get('treasury').balance,piece.permissionPaid);
});

test('owner changes or a removed surface cancel the reserved installation without a payout or consumed material',()=>{
  for(const change of ['owner','surface']){
    const f=fixture(),before=f.company.balance,job=order(f);
    if(change==='owner')f.site.ownerId=f.seller.id;else f.site.entity.destroyed=true;
    f.city.gigs.updateMinute();assert.equal(job.status,'cancelled');assert.equal(f.company.balance,before);assert.equal(f.owner.balance,0);assert.equal(f.supplier.inventory.panfletos,10);assert.equal(f.city.justice.art.length,0);
  }
});

test('posters wait for stock; a changed material price cannot take the owner or installer payment',()=>{
  const f=fixture();f.supplier.inventory.panfletos=0;const before=f.company.balance,job=order(f);
  f.city.gigs.updateMinute();assert.equal(job.status,'open');assert.equal(job.workerId,null);
  f.supplier.inventory.panfletos=1;f.city.economy.goods.panfletos.price=5000;
  for(let i=0;i<30&&job.status!=='cancelled';i++){for(const c of f.city.citizens){const p=c.path.shift();if(p)Object.assign(c.entity,p);}f.city.gigs.updateMinute();f.city.minute++;}
  assert.equal(job.status,'cancelled');assert.equal(f.company.balance,before);assert.equal(f.supplier.inventory.panfletos,1);assert.equal(f.installer.balance,0);assert.equal(f.owner.balance,0);
});

test('imported sheets reserve and pay the landed price while preserving permission and installer funds',()=>{
  const f=fixture();f.supplier.importedUnitPrice={panfletos:1100};f.supplier.inventoryUnitCost={panfletos:1154.5};
  const money=totalMoney(f.city),job=order(f),piece=finish(f.city,job);
  assert.equal(job.fee,1155+job.advertisement.permissionFee+job.advertisement.laborFee);assert.equal(f.supplier.balance,1155);
  assert.equal(job.artwork.materialCost,1155);assert.equal(piece.format,'poster');assert.equal(f.owner.balance,job.advertisement.permissionFee);
  assert.equal(f.installer.balance,job.advertisement.laborFee);assert.equal(totalMoney(f.city),money);
});

test('a landed price increase cancels an imported poster without spending permission or installer funds',()=>{
  const f=fixture(),before=f.company.balance,job=order(f);f.supplier.importedUnitPrice={panfletos:5000};
  for(let i=0;i<50&&job.status!=='cancelled';i++){
    for(const c of f.city.citizens){const p=c.path.shift();if(p)Object.assign(c.entity,p);}
    f.city.gigs.updateMinute();f.city.minute++;
  }
  assert.equal(job.status,'cancelled');assert.equal(f.company.balance,before);
  assert.equal(f.owner.balance,0);assert.equal(f.installer.balance,0);assert.equal(f.supplier.inventory.panfletos,10);
});

test('nearby readers remember the advertised business rather than the host property',()=>{
  const f=fixture(),piece=finish(f.city,order(f));
  f.installer.entity.x=piece.entity.x;f.installer.entity.y=piece.entity.y;
  f.city.justice.canObserve=()=>true;f.city.justice.artObserverAt=()=>true;
  f.city.justice.reactToArt();assert.equal(f.installer.knownAdvertisements[f.company.id],f.city.minute+3*1440);assert.equal(f.installer.knownAdvertisements[f.site.id],undefined);
  assert(piece.viewCount>0);
});

test('a new paid poster can overlap existing paper without destroying or paying for the older sheet',()=>{
  const f=fixture(),job=order(f),money=totalMoney(f.city),
    previous=f.city.justice.createArtwork({kind:'banner',materialUsed:'panfletos',message:'Cartaz anterior',x:job.point.x,y:job.point.y,support:job.artworkFacadeSupport}),
    original=structuredClone(previous.support),piece=finish(f.city,job);
  assert.notEqual(piece.id,previous.id);assert.equal(previous.entity.destroyed,false);assert.deepEqual(previous.support,original);
  assert.equal(f.supplier.inventory.panfletos,9);assert.equal(f.city.economy.consumed.panfletos,1);assert.equal(totalMoney(f.city),money);
  f.city.minute=piece.expiresAt;updateAdvertising(f.city.gigs);
  assert.equal(piece.entity.destroyed,true);assert.equal(previous.entity.destroyed,false,'the old sheet remains after the top one expires');
});

test('a poster spanning adjacent tiles installs after a route ending at the tile center',()=>{
  const f=fixture(),support=advertisementSurfaces(f.city,f.company,{surface:'wall',format:'poster'}).find(s=>s.buildingId===f.site.id&&s.tileWidth===2);assert(support);
  f.city.findPath=(from,to)=>[{x:Math.floor(to.x)+.5,y:Math.floor(to.y)+.5}];
  const job=f.city.gigs.createAdvertisementOrder(f.company.id,{surface:'wall',format:'poster',supportKey:support.key});assert(job);
  assert(finish(f.city,job).support.paper);
});

for(const kind of ['painting','graffiti'])test(`a pasted advertisement covers ${kind} and reveals it again after expiry`,()=>{
  const f=fixture(),support=advertisementSurfaces(f.city,f.company,{surface:'wall'}).find(s=>s.buildingId===f.site.id),
    artwork=f.city.justice.createArtwork({kind,message:'Arte preservada sob o papel',support,x:support.position.x,y:support.position.y}),
    before=structuredClone({message:artwork.message,layers:artwork.layers,support:artwork.support});
  const job=f.city.gigs.createAdvertisementOrder(f.company.id,{surface:'wall',supportKey:support.key,format:'poster',posterAngle:-Math.PI/15});assert(job);
  const piece=finish(f.city,job);assert.equal(piece.format,'poster');assert.equal(piece.support.paper.angle,-Math.PI/15);
  assert.equal(artwork.entity.destroyed,false);assert.deepEqual({message:artwork.message,layers:artwork.layers,support:artwork.support},before);
  assert.equal(f.supplier.inventory.panfletos,9);assert.equal(f.city.economy.consumed.panfletos,1);
  f.city.minute=piece.expiresAt;updateAdvertising(f.city.gigs);
  assert.equal(piece.entity.destroyed,true);assert.equal(artwork.entity.destroyed,false);
});

test('advertisement expires after seven days without repeating owner payments',()=>{
  const f=fixture(),piece=finish(f.city,order(f)),paid=f.owner.balance;
  f.city.minute=piece.expiresAt;updateAdvertising(f.city.gigs);
  assert.equal(piece.entity.destroyed,true);assert.equal(f.owner.balance,paid);
});

for(const [surface,format]of [['wall','poster'],['facade','banner'],['wall','graffiti']])test(`${format} advertisements withstand four times the vandalism of ordinary graffiti`,()=>{
  const f=fixture(),{city,installer}=f,piece=finish(city,order(f,{surface,format})),
    graffiti=city.justice.createArtwork({kind:'graffiti',message:'Pixo comum',x:piece.entity.x,y:piece.entity.y});
  Object.assign(installer.entity,{x:piece.entity.x,y:piece.entity.y});
  city.justice.canObserve=()=>true;
  const recorded=[];city.justice.crimeRecord=(type,actorId,ownerId,details)=>{const record={id:recorded.length+1,type,actorId,details};recorded.push(record);return record;};
  assert(city.justice.damageArtwork(graffiti.id,100,installer.id));
  assert.equal(graffiti.entity.destroyed,true);
  assert(city.justice.damageArtwork(piece.id,100,installer.id));
  assert.equal(piece.damaged,25);assert.equal(piece.entity.destroyed,false);
  assert.equal(piece.damageHistory[0].damage,25);assert.equal(recorded.at(-1).details.damage,25);
  for(let i=0;i<3;i++)assert(city.justice.damageArtwork(piece.id,100,installer.id));
  assert.equal(piece.damaged,100);assert.equal(piece.entity.destroyed,true);
  assert.equal(piece.destroyedBy,installer.id);assert.equal(piece.damageHistory.length,4);
});

test('cleaning an unauthorized tag reveals the commercial message without removing the advertisement',()=>{
  const f=fixture(),piece=finish(f.city,order(f,{format:'graffiti'})),message=piece.message;
  piece.layers.push({id:1,kind:'graffiti',message:'Pixo por cima',creatorId:f.installer.id});
  assert(f.city.justice.finishArtworkCleaning({id:99,status:'completed',completedBy:f.installer.id,artId:piece.id,layerId:1}));
  assert.equal(piece.entity.destroyed,false);assert.equal(piece.message,message);
  assert.equal(piece.layers.length,0);assert.equal(piece.removedLayers.length,1);
});

test('automatic commercial orders reserve money and wait for a real installer',()=>{
  const f=fixture();f.city.economy.businesses=[f.company];f.city.minute=570;f.city.hour=9;
  updateAdvertising(f.city.gigs);const jobs=f.city.gigs.jobs.filter(j=>j.advertisement);assert.equal(jobs.length,1);assert.equal(f.city.justice.art.length,0);assert.equal(f.owner.balance,0);
  updateAdvertising(f.city.gigs);assert.equal(f.city.gigs.jobs.length,1);
});

test('the first morning review installs a real wall poster over pixo through the automatic contract',()=>{
  const f=fixture(),{city,company,supplier}=f,money=totalMoney(city);
  city.economy.businesses=[company];city.minute=510;city.hour=8;
  const support=advertisementSurfaces(city,company,{surface:'wall',areaBuildingId:f.site.id,format:'poster'})[0];
  const paint=city.justice.createArtwork({kind:'graffiti',message:'Pixo anterior',support,x:support.position.x,y:support.position.y});
  updateAdvertising(city.gigs);
  const job=city.gigs.jobs.find(j=>j.advertisement);assert(job);
  assert.equal(job.advertisement.format,'poster');assert.equal(job.artworkFacadeSupport.surface,'wall');assert(job.artworkFacadeSupport.paper);
  assert.equal(city.justice.art.length,1);assert.equal(supplier.inventory.panfletos,10);
  const piece=finish(city,job);
  assert.equal(piece.format,'poster');assert(piece.support.paper);assert.equal(supplier.inventory.panfletos,9);
  assert.equal(city.economy.consumed.panfletos,1);assert.equal(paint.entity.destroyed,false);assert.equal(totalMoney(city),money);
});

test('fifteen-minute reviews serve up to sixteen companies while keeping company cooldowns and the global cap',()=>{
  const f=fixture(),{city,company}=f;
  f.supplier.inventory.panfletos=24;
  const firms=[company,...Array.from({length:17},(_,i)=>({...company,id:40+i,accountId:`building:${40+i}`,entity:{...company.entity,properties:{name:`Empresa ${i}`}},inventory:{},balance:50000}))];
  for(const firm of firms.slice(1)){city.buildings.push(firm);city.accounts.set(firm.accountId,firm);}
  city.economy.businesses=firms;city.minute=510;city.hour=8;
  updateAdvertising(city.gigs);
  assert.equal(city.gigs.jobs.filter(j=>j.advertisement).length,16);
  updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,16);
  city.minute=524;updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,16,'the next review waits for the fifteen-minute boundary');
  city.minute=525;city.hour=8;updateAdvertising(city.gigs);
  assert.equal(city.gigs.jobs.filter(j=>j.advertisement).length,18);
  assert.equal(new Set(city.gigs.jobs.map(j=>j.advertisement.companyId)).size,18);

  const capped=fixture();capped.city.economy.businesses=[capped.company];capped.city.minute=510;capped.city.hour=8;
  const cappedSupport=advertisementSurfaces(capped.city,capped.company,{surface:'bench'})[0];assert(cappedSupport);
  capped.city.justice.art=Array.from({length:191},(_,id)=>({id,companyId:999,commercial:true,entity:{destroyed:false},support:structuredClone(cappedSupport),expiresAt:10080}));
  updateAdvertising(capped.city.gigs);assert.equal(capped.city.gigs.jobs.length,1);
  capped.city.minute+=1440;capped.city.day++;updateAdvertising(capped.city.gigs);
  assert.equal(capped.city.gigs.jobs.length,1,'pending installation fills the last global slot');
});

test('a completed advertiser can hire again after cooldown and stops at twelve installed advertisements',()=>{
  const f=fixture(),{city,company}=f;city.economy.businesses=[company];city.minute=510;city.hour=8;
  updateAdvertising(city.gigs);const first=city.gigs.jobs[0];assert(first);first.status='completed';
  city.minute=585;city.hour=9;updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,1);
  city.minute=600;city.hour=10;updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,2,'the same company can re-hire after cooldown');
  city.gigs.jobs[1].status='completed';
  city.justice.art=Array.from({length:12},(_,id)=>({id,companyId:company.id,commercial:true,entity:{destroyed:false},support:structuredClone(first.artworkFacadeSupport),expiresAt:10080}));
  city.minute=1950;city.hour=8;city.day=2;updateAdvertising(city.gigs);
  assert.equal(city.gigs.jobs.length,2,'the company quota remains bounded despite more frequent reviews');
});

test('automatic paper contracts share available stock without booking the same sheet twice',()=>{
  const f=fixture(),{city,company,supplier}=f;
  const other={...company,id:40,accountId:'building:40',inventory:{},entity:{...company.entity},balance:50000};
  city.buildings.push(other);city.accounts.set(other.accountId,other);city.economy.businesses=[company,other];
  supplier.inventory.panfletos=1;supplier.inventory.faixas=0;supplier.paintLots[0].quantity=0;city.minute=510;city.hour=8;
  updateAdvertising(city.gigs);
  assert.equal(city.gigs.jobs.length,1,'one available sheet backs one physical installation');
  assert.equal(supplier.inventory.panfletos,1,'scheduling cannot consume the reserved sheet');
  city.minute=540;city.hour=9;updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,1);
  city.gigs.jobs[0].status='cancelled';
  city.minute=570;updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,2,'a cancelled contract releases its unused sheet');
});

test('a sheet promised to a campaign pickup cannot also back an automatic commercial poster',()=>{
  const f=fixture(),{city,supplier}=f;
  city.economy.businesses=[f.company];supplier.inventory.panfletos=1;supplier.inventory.faixas=0;city.minute=510;city.hour=8;
  const mission={status:'assigned',stage:'pickup',good:'panfletos',shopId:supplier.id,quantity:1};
  city.politics.campaigns={materials:{missions:[mission]}};
  updateAdvertising(city.gigs);assert.equal(city.gigs.jobs.length,0);
  mission.status='interrupted';city.minute=540;city.hour=9;updateAdvertising(city.gigs);
  assert.equal(city.gigs.jobs.length,1);
});

test('commercial installers buy from another supplier while a campaign sheet awaits pickup',()=>{
  const f=fixture(),{city,supplier}=f,other={...supplier,id:40,accountId:'building:40',inventory:{panfletos:1},balance:0,entity:{...supplier.entity}};
  city.buildings.push(other);city.accounts.set(other.accountId,other);city.economy.businesses=[f.company];
  supplier.inventory.panfletos=1;supplier.inventory.faixas=0;city.minute=510;city.hour=8;
  city.politics.campaigns={materials:{missions:[{status:'assigned',stage:'pickup',good:'panfletos',shopId:supplier.id,quantity:1}]}};
  updateAdvertising(city.gigs);const job=city.gigs.jobs[0];assert(job);finish(city,job);
  assert.equal(supplier.inventory.panfletos,1,'the campaign retains its sheet at the selected pickup shop');
  assert.equal(other.inventory.panfletos,0);assert.equal(job.artwork.materialSourceId,other.id);
});

test('automatic campaigns also choose regions beyond the company neighborhood',()=>{
  const f=fixture();Object.assign(f.site.entity,{x:28,y:28});f.site.door={x:30.5,y:32.5};
  f.city.economy.businesses=[f.company];f.city.minute=570;f.city.hour=9;
  updateAdvertising(f.city.gigs);
  const job=f.city.gigs.jobs.find(j=>j.advertisement);assert(job);
  assert.equal(job.advertisement.areaBuildingId,f.site.id);
  assert(Math.hypot(job.point.x-f.company.door.x,job.point.y-f.company.door.y)>18);
});

test('automatic campaigns rotate regions despite skipped attempts during cooldown',()=>{
  const f=fixture(),extra={...f.site,id:40,accountId:'building:40',entity:{x:30,y:2,properties:{name:'Outro prédio'}},door:{x:32.5,y:6.5},balance:0};
  f.city.buildings.push(extra);f.city.accounts.set(extra.accountId,extra);f.city.economy.businesses=[f.company];
  const regions=[];
  for(let day=1;day<=4;day++){
    f.city.day=day;
    for(const minute of [570,600,630]){
      f.city.minute=(day-1)*1440+minute;f.city.hour=Math.floor(minute/60);
      updateAdvertising(f.city.gigs);
      for(const job of f.city.gigs.jobs.filter(j=>j.status==='open')){regions.push(job.advertisement.areaBuildingId);job.status='completed';}
    }
  }
  assert.deepEqual(regions,[f.site.id,f.supplier.id,extra.id,f.company.id]);
});

test('automatic reviews also place painted commercial graffiti ads and reinforce awareness at wider range',async()=>{
  const {advertisementPreferenceBonus,recordAdvertisementImpression}=await import('../js/city_advertisement_effects.js');
  const f=fixture(),{city,company}=f;
  city.economy.businesses=[company];city.gigs.advertisingCursor=3;city.minute=510;city.hour=8;
  updateAdvertising(city.gigs);
  const graffitiJob=city.gigs.jobs.find(j=>j.advertisement?.format==='graffiti');
  assert(graffitiJob,'rotation places painted graffiti commercial ads using paint');
  assert(graffitiJob.artworkFacadeSupport.paint,'painted commercial ads store paint geometry');
  assert(Math.abs(graffitiJob.artworkFacadeSupport.paint.angle)<=.201);
  const piece=finish(city,graffitiJob);
  assert.equal(piece.commercial,true);assert.equal(piece.kind,'graffiti');
  const observer={id:77,accountId:'citizen:77',entity:{x:piece.entity.x+4,y:piece.entity.y},needs:{energy:90,health:90},skills:{artistic:0}};
  city.citizens.push(observer);
  city.justice.canObserve=()=>true;
  city.justice.artObserverAt=(c,art,r)=>Math.hypot(c.entity.x-art.entity.x,c.entity.y-art.entity.y)<=r;
  city.minute+=5;city.justice.reactToArt();
  assert.equal(observer.knownAdvertisements[company.id],city.minute+3*1440);
  const firstBonus=advertisementPreferenceBonus(city,observer,company.id,10);
  assert(firstBonus>10,'single commercial exposure gives substantial preference bonus');
  recordAdvertisementImpression(city,observer,company.id,{weight:1.5});
  assert(advertisementPreferenceBonus(city,observer,company.id,10)>firstBonus,'repeated exposures compound bonus');
});

test('external tourism prioritizes advertised venues and newspapers carry paid commercial ads',async()=>{
  const {printNewspaper}=await import('../js/city_newspapers.js');
  const {tourismHourly}=await import('../js/city_external_trade.js');
  const f=fixture(),{city,company}=f;
  company.type='bakery';company.inventory={pao:6};company.lastSaleAt=null;
  const unadvertised={...company,id:50,type:'bakery',accountId:'building:50',inventory:{pao:6},entity:{x:14,y:2,properties:{name:'Sem Anúncio'}},door:{x:16.5,y:6.5},balance:50000};
  const hotel={...company,id:60,type:'hotel',accountId:'building:60',inventory:{},entity:{x:2,y:12,properties:{name:'Hotel Vista'}},door:{x:4.5,y:16.5},balance:50000};
  const newsroom={...company,id:70,type:'newsroom',accountId:'building:70',inventory:{jornais:1},entity:{x:18,y:12,properties:{name:'Gazeta Local'}},door:{x:20.5,y:16.5},balance:50000};
  city.buildings.push(unadvertised,hotel,newsroom);
  for(const b of [unadvertised,hotel,newsroom])city.accounts.set(b.accountId,b);
  city.economy.businesses=[unadvertised,company];city.economy.tourism=null;
  city.justice.art=Array.from({length:6},(_,id)=>({id:500+id,commercial:true,companyId:company.id,entity:{destroyed:false}}));
  city.minute=600;city.hour=10;city.recordBusinessRevenue=()=>{};
  city.externalAccount=undefined;city.sanitation={cleanliness:()=>({score:90})};
  const originalGoods=city.economy.goods;
  city.economy.goods={...originalGoods,pao:{price:200,label:'Pão'},jornais:{price:500,label:'Jornal'}};
  city.accounts.set('external-tourism',{balance:1e12});
  const served=tourismHourly(city);
  assert(served>=1);
  assert.equal(company.lastSaleAt,600,'advertised shop receives priority tourist visits');
  city.economy.businesses=[company,hotel];
  const EditionCity=city;EditionCity.events=[];
  const edition=printNewspaper(city,newsroom,2,f.seller);
  assert(edition.entries.some(e=>e.type==='advertisement'&&e.buildingId===company.id),'daily newspapers sell commercial ad slots');
});

test('advertisements shift consumer need threshold, meal choice, and bar selection toward advertised venues',async()=>{
  const {CityEconomy}=await import('../js/city_economy.js');
  const {CitySubstances}=await import('../js/city_substances.js');
  const {recordAdvertisementImpression}=await import('../js/city_advertisement_effects.js');
  const f=fixture(),{city,company}=f;
  const adCafe={...company,id:80,type:'market',accountId:'building:80',workers:[1],inventory:{marmita:4},entity:{x:16,y:2,properties:{name:'Mercado Anunciado'}},door:{x:18.5,y:6.5},balance:50000};
  const nearCafe={...company,id:81,type:'market',accountId:'building:81',workers:[1],inventory:{marmita:4},entity:{x:4,y:2,properties:{name:'Mercado Vizinho'}},door:{x:6.5,y:6.5},balance:50000};
  const shopAd={...company,id:82,type:'pharmacy',accountId:'building:82',inventory:{remedio:4},entity:{x:8,y:2,properties:{name:'Farmácia Anunciada'}},door:{x:10.5,y:6.5},balance:50000};
  const adBar={...company,id:83,type:'bar',accountId:'building:83',width:8,depth:8,workers:[1],ownerId:1,inventory:{cerveja:5},entity:{x:14,y:2,properties:{name:'Bar Anunciado'}},door:{x:16.5,y:6.5},balance:50000};
  const nearBar={...company,id:84,type:'bar',accountId:'building:84',width:8,depth:8,workers:[1],ownerId:1,inventory:{cerveja:5},entity:{x:4,y:2,properties:{name:'Bar Próximo'}},door:{x:6.5,y:6.5},balance:50000};
  city.buildings.push(adCafe,nearCafe,shopAd,adBar,nearBar);
  for(const b of [adCafe,nearCafe,shopAd,adBar,nearBar])city.accounts.set(b.accountId,b);
  city.welfare={mealContribution:(b,c,offer)=>offer,mealAssistanceEligible:()=>false};
  city.economy=new CityEconomy(city);
  city.economy.goods.marmita={label:'Marmita',price:800};
  const customer={id:90,accountId:'citizen:90',balance:50000,entity:{x:6,y:6.5},needs:{food:50,leisure:84,comfort:84,clothing:84,energy:84,social:30,health:84}};
  city.accounts.set(customer.accountId,customer);
  city.relationships={businessPenalty:()=>0};
  city.reputation={providerPenalty:()=>0};
  city.payerFor=()=>customer.accountId;
  city.minute=1200;city.hour=20;
  assert.equal(city.economy.consumerOffer(customer,shopAd),null,'at need 84 without ads, consumer skips optional purchase');
  recordAdvertisementImpression(city,customer,adCafe.id,{weight:2});
  recordAdvertisementImpression(city,customer,shopAd.id,{weight:2});
  recordAdvertisementImpression(city,customer,adBar.id,{weight:2});
  assert(city.economy.consumerOffer(customer,shopAd),'advertising lifts purchase threshold so exposed citizen considers advertised store');
  assert(city.economy.mealScore(customer,adCafe)<city.economy.mealScore(customer,nearCafe),'advertised distant cafe outscores nearby unadvertised cafe');
  const subs=new CitySubstances(city);
  subs.routeBar(customer);
  assert.equal(customer.targetId,adBar.id,'advertised bar wins evening social selection over closer unadvertised bar');
});
