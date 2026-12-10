import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherAtMinute,updateCityWeather,weatherLabel} from '../js/city_weather.js';
import {CitySanitation} from '../js/city_sanitation.js';
import {CityStateGraph} from '../js/city_state.js';

const DAY=1440;
function rainyMinute(seed,day=0){
  for(let minute=day*DAY+480;minute<(day+1)*DAY;minute+=5)if(weatherAtMinute(seed,minute).rain>.4)return minute;
  assert.fail(`No heavy rain found for seed ${seed}, day ${day}`);
}
function nextRainyMinute(seed,after){
  for(let minute=after+5;minute<after+DAY*40;minute+=5)if(weatherAtMinute(seed,minute).rain>.4)return minute;
  assert.fail(`No later heavy rain found after minute ${after}`);
}
function nextRainEventMinute(seed,after){
  const previousEvent=weatherAtMinute(seed,after).eventId;
  for(let minute=after+5;minute<after+DAY*40;minute+=5){const weather=weatherAtMinute(seed,minute);if(weather.rain>.4&&weather.eventId!==previousEvent)return minute;}
  assert.fail(`No later rain event found after minute ${after}`);
}
function fixture({minute=rainyMinute(1337),buildings=[],citizens=[],stains=[],art=[]}={}){
  const world={width:32,height:32,revision:0,topologyRevision:0,map:new Uint8Array(1024),getTile:()=>0};
  const city={minute,initialSeed:1337,seed:1337,world,buildings,citizens,structureRevision:0,justice:{art,artRevision:0},gigs:{jobs:[]},building:id=>buildings.find(building=>building.id===id)||null,skybridgeLinksForRevision:()=>[]};
  city.sanitation=new CitySanitation(city);
  for(const stain of stains)city.sanitation.stains.set(stain.id,stain);
  return city;
}
function citizen(id,x,y,extra={}){return {id,entity:{x,y,destroyed:false},needs:{hygiene:40},dirtSources:{terra:0,barro:40,areia:20,sangue:10,tinta:10,bosta:10},dirtZones:{feet:40,legs:20,arms:10,head:0,seat:0,back:0,side:0,torso:10},wardrobe:[{dirt:20}],wearingIndex:0,...extra};}

test('weather is deterministic, starts with a pre-noon first-day front, and covers its named phases',()=>{
  const seed=1337,day=[];for(let minute=480;minute<900;minute++)day.push(weatherAtMinute(seed,minute));
  assert.deepEqual(day,Array.from({length:day.length},(_,i)=>weatherAtMinute(seed,480+i)));
  const firstRain=day.findIndex(weather=>weather.condition==='drizzle');
  assert(firstRain>0&&firstRain<360,'day one gets a rain front before noon');
  assert(day.slice(0,firstRain).some(weather=>weather.condition==='cloudy'));
  assert(day.some(weather=>weather.condition==='rain'));
  assert(day.some(weather=>weather.condition==='clearing'));
  assert(weatherLabel({condition:'drizzle'}).includes('Garoa'));
  assert.deepEqual(weatherAtMinute(seed,firstRain+480),weatherAtMinute(seed,firstRain+480));
});

test('weather fronts vary by day without sharing or advancing the city random stream',()=>{
  const kinds=new Set();let wetDays=0,cloudyDays=0;
  for(let day=0;day<24;day++){
    let sawRain=false,sawCloud=false;
    for(let minute=day*DAY;minute<(day+1)*DAY;minute+=15){const weather=weatherAtMinute(90210,minute);kinds.add(weather.condition);sawRain||=weather.rain>0;sawCloud||=weather.clouds>.5;}
    if(sawRain)wetDays++;if(sawCloud&&!sawRain)cloudyDays++;
  }
  assert(kinds.has('clear')&&kinds.has('cloudy')&&kinds.has('drizzle')&&kinds.has('rain')&&kinds.has('clearing'));
  assert(wetDays>=4&&wetDays<=13);assert(cloudyDays>=2);
  assert.deepEqual(weatherAtMinute(42,1080),weatherAtMinute(42,1080));
});

test('rain washes exposed citizens, preserves proportional dirt zones, and cleans garments once per event',()=>{
  const c=citizen(1,7,7),city=fixture({citizens:[c]});c.wardrobe[0].dirt=60;city.minute=rainyMinute(1337);const before={...c.dirtSources},zoneSum=Object.values(c.dirtZones).reduce((n,v)=>n+v,0),hygiene=c.needs.hygiene;
  updateCityWeather(city);
  assert(c.dirtSources.barro<before.barro);assert(c.dirtSources.areia<before.areia);
  assert(c.dirtSources.sangue<before.sangue);
  assert((before.sangue-c.dirtSources.sangue)/before.sangue<(before.barro-c.dirtSources.barro)/before.barro);
  assert(c.dirtSources.tinta<before.tinta&&before.tinta-c.dirtSources.tinta>.05);
  assert(c.dirtSources.bosta<before.bosta&&before.bosta-c.dirtSources.bosta>.02);
  const washedTotal=Object.values(c.dirtSources).reduce((n,v)=>n+v,0);
  assert(Math.abs(Object.values(c.dirtZones).reduce((n,v)=>n+v,0)-zoneSum*washedTotal/Object.values(before).reduce((n,v)=>n+v,0))<.02);
  assert(c.needs.hygiene>hygiene&&c.needs.hygiene<=100);
  assert.equal(c.wardrobe[0].dirt,40);
  const first={...city.weather};updateCityWeather(city);assert.deepEqual(city.weather,first,'same minute is idempotent');
  city.minute+=5;updateCityWeather(city);assert.equal(c.wardrobe[0].dirt,40,'same front cannot clean garments twice');
  city.minute=nextRainEventMinute(1337,city.minute);updateCityWeather(city);assert.equal(c.wardrobe[0].dirt,20,'another rain event cleans another twenty points');
});

test('roof coverage blocks rain at ground level, while a nearby open citizen and stain still get washed',()=>{
  const roof={id:3,entity:{x:2,y:2,destroyed:false},width:4,depth:4,floors:2,rotation:0,terrain:{base:1}};
  const covered=citizen(1,3,3),open=citizen(2,9,9),stain={id:'open',scope:'street',kind:'mud',x:9,y:9,amount:3,radius:.5},under={id:'covered',scope:'street',kind:'mud',x:3,y:3,amount:3,radius:.5};
  const city=fixture({buildings:[roof],citizens:[covered,open],stains:[stain,under]});city.minute=rainyMinute(1337);const beforeOpen=open.dirtSources.barro;
  updateCityWeather(city);
  assert.equal(covered.dirtSources.barro,40);assert(open.dirtSources.barro<beforeOpen);
  assert.equal(under.amount,3);assert(stain.amount<3);
});

test('rain washes exposed animals, benches, and dropped items',()=>{
  const animal={id:31,entity:{x:12,y:12,destroyed:false},altitude:0,dirtSources:{barro:40}};
  const bench={id:32,x:13,y:12,dirtSources:{areia:40}};
  const item={id:33,x:14,y:12,dirtSources:{terra:40}};
  const city=fixture();city.fauna={animals:new Map([[animal.id,animal]])};city.furniture={benches:[bench]};city.playerGroundItems=[item];city.minute=rainyMinute(1337);
  updateCityWeather(city);
  assert(animal.dirtSources.barro<40);assert(bench.dirtSources.areia<40);assert(item.dirtSources.terra<40);
});

test('rain washes building grime from exposed roofs and improves facade cleanliness',()=>{
  const building={id:34,entity:{x:12,y:12,destroyed:false},width:4,depth:4,floors:1,terrain:{base:1},cleanliness:70,frontageCleanliness:40,dirtSources:{barro:40}};
  const city=fixture({buildings:[building]});city.minute=rainyMinute(1337);
  updateCityWeather(city);
  assert(building.dirtSources.barro<40);assert(building.frontageCleanliness>40);assert.equal(building.cleanliness,70,'roof washing leaves indoor bathroom cleanliness alone');
});

test('rain never touches stains already reserved by paid cleaning',()=>{
  const reserved={id:'reserved',scope:'street',kind:'mud',x:9,y:9,amount:3,radius:.5,jobId:17};
  const city=fixture({stains:[reserved]});city.minute=rainyMinute(1337);const revision=city.sanitation.stainRevision;
  updateCityWeather(city);
  assert.equal(reserved.amount,3);assert.equal(reserved.jobId,17);assert.equal(city.sanitation.stainRevision,revision);
});

test('rain wears only exposed, unpaid current graffiti layers and records removed layers',()=>{
  const layer={id:2,kind:'graffiti',message:'camada recente',rainWear:.995},older={id:1,kind:'graffiti',message:'camada antiga',rainWear:0};
  const piece={id:12,kind:'graffiti',entity:{x:9,y:9,destroyed:false},support:{kind:'street-graffiti',surface:'wall',position:{x:9,y:9}},layers:[older,layer],materialUsed:'fezes',commercial:false};
  const paid={id:13,kind:'graffiti',entity:{x:10,y:10,destroyed:false},support:{kind:'street-graffiti',surface:'wall',position:{x:10,y:10}},layers:[{id:3,kind:'graffiti',message:'paga',rainWear:.995}],materialUsed:'fezes',commercial:false};
  const city=fixture({art:[piece,paid]});city.gigs.jobs.push({kind:'art-cleaning',artId:13,status:'open'});city.minute=rainyMinute(1337);
  updateCityWeather(city);
  assert.equal(piece.layers.length,1);assert.equal(piece.layers[0],older,'rain reveals the older layer');
  assert.equal(piece.removedLayers[0].id,2);assert.equal(piece.removedLayers[0].removalMethod,'rain');assert.equal(piece.removedLayers[0].removedAt,city.minute);
  assert.equal(piece.entity.destroyed,false);assert(city.justice.artRevision>0);
  assert.equal(paid.layers.length,1);assert.equal(paid.layers[0].rainWear,.995,'paid cleaning work protects the current layer');
  const onlyLayer={id:14,kind:'graffiti',entity:{x:15,y:15,destroyed:false},support:{kind:'street-graffiti',surface:'wall',position:{x:15,y:15}},layers:[{id:4,kind:'graffiti',message:'última',rainWear:.995}],materialUsed:'fezes',commercial:false};city.justice.art.push(onlyLayer);city.minute=nextRainyMinute(1337,city.minute);updateCityWeather(city);
  assert.equal(onlyLayer.entity.destroyed,true);assert.equal(onlyLayer.cleanedByRain,true);assert.equal(onlyLayer.removedLayers[0].removalMethod,'rain');
});

test('weather state, rainfall history, and clothing event guards survive city graph snapshots',()=>{
  const garment={dirt:15,lastRainCleanedEventId:'rain:1'},layer={id:1,kind:'graffiti',message:'registro',rainWear:.2},piece={id:1,layers:[layer],entity:{destroyed:false}};
  const city={world:{map:new Uint8Array(4),revision:0},citizens:[{id:7,wardrobe:[garment]}],events:[],ledger:[],weather:{condition:'rain',clouds:.97,rain:.7,wetness:.8,windX:.2,windY:-.1,eventId:'rain:1',day:1,lastMinute:650},sanitation:{stains:new Map([['s',{id:'s',amount:.4}]])},justice:{art:[piece],artRevision:3}};
  const sender=new CityStateGraph(),receiver=new CityStateGraph(),root={city};
  const mirror=receiver.apply(structuredClone(sender.encode(root)));
  assert.deepEqual(mirror.city.weather,city.weather);assert.deepEqual(mirror.city.citizens[0].wardrobe[0],garment);assert.deepEqual(mirror.city.justice.art[0].layers[0],layer);
  city.weather.wetness=.4;garment.dirt=10;layer.rainWear=.5;
  receiver.apply(structuredClone(sender.encode(root)));
  assert.equal(mirror.city.weather.wetness,.4);assert.equal(mirror.city.citizens[0].wardrobe[0].dirt,10);assert.equal(mirror.city.justice.art[0].layers[0].rainWear,.5);
});
