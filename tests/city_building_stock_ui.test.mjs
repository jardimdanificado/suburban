import test from 'node:test';
import assert from 'node:assert/strict';
import {CityUI} from '../js/city_ui.js';

function renderStock(garments){
  const records=[],opened=[],city={economy:{businesses:[]}},
    building={id:1,type:'pharmacy',width:4,depth:4,floors:1,units:[],entity:{x:1,y:1,properties:{name:'Farmácia'}},
      inventory:{roupas:garments.length},inventoryCapacity:30,garments},
    ui={city,detailTab:'stock',dossierTabs(){},camera(){},openBuilding:id=>opened.push(id)},
    panel={heading(){},note(){},button(){},kv(){},meter(){},record:(title,detail,click)=>records.push({title,detail,click})};
  CityUI.prototype.building.call(ui,panel,building);
  return {records,opened};
}

function uniform(extra={}){
  return {piece:'macacão',style:'uniforme',brandId:1,brandName:'Farmácia',color:'#3570ad',condition:95,dirt:0,uniformCompanyId:1,...extra};
}

test('building stock renders uniforms without washing history and preserves the brand link',()=>{
  const garment=uniform(),before=structuredClone(garment);
  const {records,opened}=renderStock([garment]);
  assert.equal(records.length,1);
  assert.match(records[0].title,/macacão · uniforme · limpa/u);
  assert.match(records[0].detail,/condição 95%.*donos: Farmácia · lavagens: nenhuma/u);
  records[0].click();assert.deepEqual(opened,[garment.brandId]);
  assert.deepEqual(garment,before);
});

test('building stock shows each garment washing date and method with an empty-history fallback',()=>{
  const garments=[uniform({washingHistory:[]}),uniform({washingHistory:[{minute:1500,method:'lavanderia'},{minute:3000,method:'brechó'}]})],
    before=structuredClone(garments),{records}=renderStock(garments);
  assert.equal(records.length,2);
  assert.match(records[0].detail,/lavagens: D2 01:00 · lavanderia.*D3 02:00 · brechó/u);
  assert.match(records[1].detail,/lavagens: nenhuma/u);
  assert.deepEqual(garments,before);
});
