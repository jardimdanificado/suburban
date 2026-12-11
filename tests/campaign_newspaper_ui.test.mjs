import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPartyMedia} from '../js/city_party_media.js';

test('the campaign press desk orders the real candidate program in a private newspaper',()=>{
  const representative={id:1,political:{partyId:3},entity:{properties:{name:'Ana'}}},host={id:5,type:'newsroom',active:true,accountId:'business:5',entity:{properties:{name:'Jornal da Vila'}}},official={...host,id:6,officialJournal:true},nomination={citizenId:2,partyId:3,name:'João Silva'},calls=[],buttons=[],controls=[];
  const city={mayorCampaign:{partyId:3},citizens:[representative],buildings:[host,official],currency:{price:value=>value},politics:{active:{id:9,status:'campaign',candidates:[nomination]},eligible:()=>true}};
  const ui={city,selectControl(p,label,options){controls.push({label,options});},openPanel:route=>calls.push(route)},page=new Proxy({button(label,click){buttons.push({label,click});}},{get:(target,key)=>target[key]||(()=>{})});
  renderPartyMedia(ui,page,(action,options)=>calls.push({action,options}));
  const hire=buttons.find(row=>row.label==='ENCOMENDAR ANÚNCIO DO PROGRAMA');assert(hire);hire.click();
  assert.deepEqual(calls[0],{action:'partyMedia',options:{command:'newspaper',citizenId:2,buildingId:5}});
  assert.deepEqual(controls.find(row=>row.label==='Jornal para o anúncio').options,[[5,'Jornal da Vila']]);
  buttons.find(row=>row.label==='VER EXEMPLARES DESTE JORNAL').click();assert.equal(calls[1].publicationOwner,host.accountId);
});
