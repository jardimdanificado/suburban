import {businessFloors} from './city_business_heights.js';
import {canFarmVertically} from './city_farm_layout.js';
import {terrainWalkable,ROAD_TILES,tileAt} from './city_terrain.js?v=entrance-retaining-clearance-1';

export const URBAN_PLANS=Object.freeze({
 compact:Object.freeze({label:'Cidade compacta e vertical',spacing:3,floors:4,verticalFarms:true,reuseVacant:true}),
 balanced:Object.freeze({label:'Bairros de uso equilibrado',spacing:3,floors:3,verticalFarms:true,reuseVacant:true}),
 dispersed:Object.freeze({label:'Bairros amplos com agricultura vertical',spacing:6,floors:2,verticalFarms:true,reuseVacant:false}),
});
const groundOnly=new Set(['farm','quarry','iron_mine','bauxite_mine','clay_pit','sand_pit','forestry','fiber_farm','herb_farm','rubber_grove','charcoal','park','bike_rack']);
const available=plot=>plot.ownerId==='treasury'&&!plot.buildingId&&!plot.projectId&&!plot.landingReserved;

/** A party keeps its doctrine; each administration adapts execution to inherited land and buildings. */
export function ensurePartyUrbanPlan(city,party,{persist=true}={}){
 if(!party)return null;
 let doctrine=party.urbanPlan;
 if(!URBAN_PLANS[party.urbanPlan?.style]){
  const ideology=party.ideology||{},density=(ideology.green||0)*.7-(ideology.economy||0)*.2-(ideology.liberty||0)*.15;
  const style=density>.38?'compact':density<.08?'dispersed':'balanced';
  doctrine={version:1,style,adoptedAt:city.minute||0};
  if(persist)party.urbanPlan=doctrine;
 }
 return {...URBAN_PLANS[doctrine.style],...doctrine};
}
function inheritedCity(city){
 const plots=city.development?.plots||[],buildings=(city.buildings||[]).filter(building=>!building.entity?.destroyed),center=city.world.spawnCenter||city.spawn||{x:0,y:0};
 let samples=0,buildable=0;const step=Math.max(1,Math.ceil(Math.max(city.world.width,city.world.height)/32));
 for(let y=1;y<city.world.height-1;y+=step)for(let x=1;x<city.world.width-1;x+=step){samples++;if(terrainWalkable(city.world,x,y)&&!ROAD_TILES.has(tileAt(city.world,x,y)))buildable++;}
 const developableArea=samples?Math.floor(buildable/samples*city.world.width*city.world.height):0;
 const developedArea=plots.filter(plot=>plot.buildingId||plot.projectId).reduce((area,plot)=>area+plot.width*plot.depth,0);
 const vacant=plots.filter(available),vacantUrban=vacant.filter(plot=>!['farm','quarry'].includes(plot.type)).length;
 const spread=buildings.length?buildings.reduce((sum,building)=>sum+Math.hypot(building.entity.x+building.width/2-center.x,building.entity.y+building.depth/2-center.y),0)/buildings.length:0;
 const population=(city.citizens||[]).filter(citizen=>!citizen.entity?.destroyed).length;
 return {population,developableArea,developedArea,vacantUrban,spread:Math.round(spread*10)/10,landPressure:developableArea<Math.max(96,population*8)||vacantUrban<2&&developedArea>developableArea*.35};
}
export function urbanStrategy(city,{persist=true}={}){
 const politics=city.politics;
 if(!politics)return {style:'balanced',...URBAN_PLANS.balanced,reason:'Cadastro inicial de terrenos.',adaptation:'initial',inherited:null};
 if(persist)for(const party of politics.parties||[])ensurePartyUrbanPlan(city,party);
 const mayor=city.society?.citizen(city.economy?.mayorId),party=politics.partyOfId?.(city.economy?.mayorId)||(politics.parties||[]).find(party=>party.id===mayor?.political?.partyId),plan=ensurePartyUrbanPlan(city,party,{persist});
 if(!plan)return {style:'balanced',...URBAN_PLANS.balanced,reason:'Cadastro inicial de terrenos.',adaptation:'initial',inherited:null};
 const hour=Math.floor((city.minute||0)/60),previous=politics.urbanPlan;
 if(previous?.partyId===party.id&&previous.style===plan.style&&previous.reviewedHour===hour)return previous;
 const inherited=inheritedCity(city),scarce=inherited.landPressure;
 const strategy={...plan,partyId:party.id,reviewedHour:hour,updatedAt:city.minute||0,inherited,adaptation:scarce?'land-scarcity':plan.style==='compact'&&inherited.spread>20?'infill':'doctrine',reason:scarce?'Pouco terreno disponível: reaproveitar áreas vagas e aumentar os andares antes de expandir.':plan.style==='compact'&&inherited.spread>20?'Cidade recebida dispersa: ocupar vazios e aproximar os novos serviços.':'Novas obras seguem o plano urbano do partido e preservam a cidade existente.'};
 if(scarce){strategy.spacing=3;strategy.floors=Math.max(4,plan.floors);strategy.verticalFarms=true;strategy.reuseVacant=true;}
 if(persist)politics.urbanPlan=strategy;return strategy;
}
export function preferVerticalFarm(city,crop){return canFarmVertically(crop)&&urbanStrategy(city).verticalFarms;}
export function urbanBusinessFloors(city,type,seed=0,fallback=businessFloors(type,seed)){
 if(groundOnly.has(type))return 1;
 if(!city.politics?.parties?.length)return fallback;
 const strategy=urbanStrategy(city);
 if(strategy.style==='balanced'&&strategy.adaptation!=='land-scarcity')return fallback;
 return strategy.style==='dispersed'&&strategy.adaptation!=='land-scarcity'?Math.min(2,fallback):Math.max(fallback,strategy.floors);
}
export function urbanPlotSizes(city,fallback){
 if(!city.politics?.parties?.length)return fallback;
 const strategy=urbanStrategy(city);
 return strategy.style==='compact'||strategy.adaptation==='land-scarcity'?[[4,4],[6,4],[4,6],[6,6],[8,8],[10,10],[12,12]]:strategy.style==='dispersed'?[[8,8],[10,10],[12,12],[16,12],[20,16],[6,6]]:fallback;
}

/** Only empty municipal titles can be repartitioned; every replacement still passes terrain and access validation. */
export function replanMunicipalPlots(city,{limit=1}={}){
 const dev=city.development,strategy=urbanStrategy(city);if(!dev||!strategy.reuseVacant)return [];
 const tower=city.buildings?.some(building=>building.type==='farm_tower'&&building.active&&!building.entity?.destroyed&&city.buildings.some(farm=>farm.type==='farm'&&farm.active&&!farm.entity?.destroyed&&farm.officeTenantOf===building.id&&canFarmVertically(farm.crop))),rural=dev.plots.filter(plot=>available(plot)&&plot.type==='farm').length;
 const candidates=dev.plots.filter(plot=>available(plot)&&plot.width>=10&&plot.depth>=8&&plot.urbanPlanStyle!==strategy.style&&plot.type!=='quarry'&&(plot.type!=='farm'||tower&&rural>1));
 const remapped=[];
 for(const source of candidates.slice(0,Math.max(0,limit))){
  if(source.type==='farm'&&dev.plots.filter(plot=>available(plot)&&plot.type==='farm').length<=1)continue;
  const originalIndex=dev.plots.indexOf(source),nextId=dev.nextPlotId,children=[],side=strategy.style==='compact'||strategy.adaptation==='land-scarcity'?4:6,stride=side+strategy.spacing;
  dev.removePlot(source);
  let valid=true;
  partition:for(let y=source.y;y+side<=source.y+source.depth;y+=stride)for(let x=source.x;x+side<=source.x+source.width;x+=stride){const child=dev.createPlot(x,y,side,side);if(!child){valid=false;break partition;}children.push(child);}
  if(!valid||children.length<2){for(const child of children)dev.removePlot(child);dev.plots.splice(originalIndex,0,source);dev.indexPlotForOverlap(source);dev.nextPlotId=nextId;continue;}
  for(const child of children){child.previousPlotId=source.id;child.urbanPlanStyle=strategy.style;}
  const row={minute:city.minute,partyId:strategy.partyId,style:strategy.style,previousPlotId:source.id,plotIds:children.map(plot=>plot.id),recoveredArea:children.reduce((sum,plot)=>sum+plot.width*plot.depth,0)};
  dev.urbanReplans??=[];dev.urbanReplans.push(row);if(dev.urbanReplans.length>64)dev.urbanReplans.shift();remapped.push(row);
  city.structureRevision=(city.structureRevision||0)+1;
  city.log?.(`Plano urbano remapeou o terreno municipal vago ${source.id} em ${children.length} lotes acessíveis.`, 'land',[],{kind:'urban-land-replanned',...row});
 }
 return remapped;
}
export function urbanismHourly(city){
 const strategy=urbanStrategy(city),dev=city.development;if(!dev||!city.politics?.parties?.length||city.mayorCampaign?.mode==='play')return strategy;
 const review=`${strategy.partyId}:${strategy.style}:${city.day}`;
 if(dev.lastUrbanReplan!==review){dev.lastUrbanReplan=review;replanMunicipalPlots(city);}
 return strategy;
}
