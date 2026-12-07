import test from 'node:test';
import assert from 'node:assert/strict';
import {gerarNomeModeloVeiculo} from '../js/gerador_nomes_modelos.js';
import {CityVehicles,VEHICLE_SPECS,VEHICLE_RECIPES} from '../js/city_vehicles.js';

test('vehicle model names keep their actual type and full design identifier',()=>{
  for(const [tipo,spec]of Object.entries(VEHICLE_SPECS)){
    const names=new Set();
    for(let id=0;id<1600;id++){
      const input={tipo,rotulo:spec.label,codigo:'12-007',assinatura:`factory:${id}:revision:2`};
      const name=gerarNomeModeloVeiculo(input);assert.equal(name,gerarNomeModeloVeiculo(input));
      assert(name.startsWith(spec.label+' '));assert(name.endsWith(' 12-007'));
      assert.doesNotMatch(name,/motor|elétric|eletric|turbo|veloz|rápid|potente|garant|undefined|null|NaN/iu);
      assert.doesNotMatch(name,/\b([\p{L}]+) d[oa] \1\b/iu);
      names.add(name);
    }
    assert(names.size>=190,`${tipo}: ${names.size}`);
  }
  assert.throws(()=>gerarNomeModeloVeiculo({tipo:'automovel',rotulo:'Automóvel',codigo:1}),RangeError);
});

test('model registration preserves producer, revision, component provenance and stable model identity',()=>{
  const city={minute:99,random(){throw Error('Model names must not consume simulation randomness');}};
  const vehicles=new CityVehicles(city),factory={id:17,accountId:'factory:17',partDesign:3,entity:{properties:{name:'Oficina da Praça'}}};
  vehicles.placeDisplay=()=>{};
  vehicles.registerUnits(factory,'bicicleta',2);
  const first=vehicles.units.get(1),model=vehicles.model(first),name=model.name;
  assert.equal(model.brand,'Oficina da Praça');assert.equal(model.manufacturerId,17);assert.equal(model.signature,'17:bicicleta:3');
  assert.match(name,/^Bicicleta .+ 3$/u);assert.equal(model.createdAt,99);
  assert.deepEqual(model.components,Object.entries(VEHICLE_RECIPES.bicicleta).map(([good,quantity])=>({good,quantity,producerId:17,design:1})));
  vehicles.registerUnits(factory,'bicicleta',1);assert.equal(vehicles.units.get(3).modelId,first.modelId);assert.equal(model.name,name);
  factory.partDesign=4;vehicles.registerUnits(factory,'bicicleta',1);
  assert.notEqual(vehicles.units.get(4).modelId,first.modelId);assert.match(vehicles.model(vehicles.units.get(4)).name,/ 4$/u);assert.equal(model.name,name);
});
