import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {CitySimulation} from '../js/city_simulation.js';
import {World} from '../js/world.js';
import {canControl,controlledCitizen} from '../js/character_game.js';
import {terrainCornerHeight,terrainSurfaceElevation} from '../js/road_terrain_geometry.js';
import {wornGarment,wornLowerGarment,wornHeadwear,wornFootwear,wornHandwear} from '../js/city_clothing.js';
import {citizenHair} from '../js/city_hair.js';
import {initializeBodyMetrics,bodyFatAmount} from '../js/city_body_metrics.js';
import {HOUSE_STYLES} from '../js/city_culture.js';
import {pocket} from '../js/city_supplies.js';
import {PLAYER_ACTIONS} from '../js/character_player_actions.js';
import {acceptWebSockets} from './websocket.mjs';

const PROTOCOL_VERSION=1;
// Living-as-a-citizen actions routed to character_game gameAction(); options
// travel unchanged ({action, options:{...sim keys}}). PLAYER_ACTIONS from
// character_player_actions.js (buy/economy/family…) pass through the same way.
const LIVE_COMMANDS=new Set(['rest','sleep','sleep-here','eat','drink','enter','exit','stop','work','apply','home','sell','gather','raw-water','service','attack','talk','walk','explore-room',...PLAYER_ACTIONS]);

function personName(person){return person?.entity?.properties?.name||`Morador ${person?.id??''}`.trim();}
function hexInt(value,fallback=0x8d806e){
  if(typeof value==='number'&&Number.isFinite(value))return value>>>0;
  if(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value))return parseInt(value.slice(1),16);
  return fallback;
}
function garmentOf(garment){return garment?{piece:garment.piece||'',color:hexInt(garment.color)}:null;}

/** Create the authoritative city and control a real Suburban citizen in play mode. */
export function createSuburbanRuntime({seed=1337,population=128,terrain=0,size=128,citizenId=null}={}){
  if(!Number.isInteger(seed)||seed<1||seed>2147483647)throw new RangeError('Semente inválida.');
  if(!Number.isInteger(population)||population<8||population>2000)throw new RangeError('População deve ficar entre 8 e 2000.');
  if(!Number.isInteger(terrain)||terrain<0||terrain>5)throw new RangeError('Terreno inválido.');
  let nextId=1;
  const world=new World(terrain,seed,size);
  const city=new CitySimulation({world,population,seed,settlementPreset:'growing',startFoundingWorks:true,
    createEntity:data=>({id:nextId++,destroyed:false,...data})});
  city.initialize();
  const player=city.citizens.find(person=>person.id===citizenId&&canControl(city,person))
    ||city.citizens.find(person=>canControl(city,person));
  if(!player||!city.gameAction('start',{citizenId:player.id}))throw new Error('Não foi possível assumir um cidadão desta cidade.');
  let tick=0;
  const controlled=()=>controlledCitizen(city);
  const nearby=(point,center)=>Math.hypot(point.x-center.x,point.z-center.z);
  function personPosition(person){
    const indoor=person?.indoorLocation;
    if(indoor?.position){
      const building=city.building(indoor.buildingId);
      const base=building?.terrain?.base??terrainSurfaceElevation(world,indoor.position.x,indoor.position.y);
      return {x:Number(indoor.position.x)||0,y:base+(Number(indoor.position.z)||0),z:Number(indoor.position.y)||0};
    }
    const x=Number(person?.entity?.x)||0,y=Number(person?.entity?.y)||0;
    return {x,y:terrainSurfaceElevation(world,x,y),z:y};
  }
  const appearanceSigs=new Map();

  function appearanceOf(person){
    initializeBodyMetrics(person,person.bodyMetricsSeed||0);
    const hair=citizenHair(person);
    return {
      heightCm:Math.round(person.bodyHeightCm||170),weightKg:Math.round((person.bodyWeightKg||65)*10)/10,
      fat:Math.round(bodyFatAmount(person)*100)/100,
      skin:hexInt(person.entity?.properties?.render?.color??person.skinColor,0xc78f70),
      hair:{style:hair.style,color:hexInt(hair.color,0x38251c)},
      top:garmentOf(wornGarment(person)),lower:garmentOf(wornLowerGarment(person)),
      headwear:person.equipment?.cesta?{piece:'cesta',color:0xb8874f}:garmentOf(wornHeadwear(person)),
      footwear:garmentOf(wornFootwear(person)),handwear:garmentOf(wornHandwear(person)),
    };
  }
  // Appearance rides the wire in dedicated `appearances` messages, when it
  // changed (clothes/hair/body), so snapshot/delta stay below ~64KiB.
  function appearanceIfChanged(person){
    const appearance=appearanceOf(person),signature=JSON.stringify(appearance);
    if(appearanceSigs.get(person.id)===signature)return null;
    appearanceSigs.set(person.id,signature);
    return appearance;
  }
  function appearancesList(){
    return city.citizens.filter(person=>!person.entity.destroyed&&!person.dead).map(person=>{
      const appearance=appearanceOf(person);
      appearanceSigs.set(person.id,JSON.stringify(appearance));
      return {id:String(person.id),appearance};
    });
  }
  function buildingStyle(building){
    const style=HOUSE_STYLES[building.architecture]||HOUSE_STYLES.modern;
    return style?{wall:hexInt(style.wall),roof:hexInt(style.roof),trim:hexInt(style.trim??style.wall),roofKind:style.roofKind||'flat'}:null;
  }

  function snapshot({includeTerrain=false,radius=42,appearanceMode='changed'}={}){
    const pickAppearance=person=>appearanceMode==='none'?null:appearanceMode==='all'?appearanceOf(person):appearanceIfChanged(person);
    const actor=controlled(),position=personPosition(actor),center={x:position.x,z:position.z};
    const npcs=city.citizens.filter(person=>person!==actor&&!person.entity.destroyed&&!person.dead&&nearby(personPosition(person),center)<=radius)
      .map(person=>({id:String(person.id),name:personName(person),position:personPosition(person),action:person.action||'',appearance:pickAppearance(person)}));
    const buildings=city.buildings.filter(building=>building.active&&!building.entity.destroyed&&nearby({x:building.entity.x,z:building.entity.y},center)<=radius*1.4)
      .map(building=>{const baseY=building.terrain?.base??terrainSurfaceElevation(world,building.entity.x+(building.width||4)/2,building.entity.y+(building.depth||4)/2);
        return {id:String(building.id),name:personName({id:building.id,entity:building.entity}),type:building.type,floors:building.floors||1,
        color:hexInt(building.color,0xcbb691),architecture:building.architecture||'',style:buildingStyle(building),rotation:building.rotation||0,
        condition:Math.round(building.condition??100),constructionKind:building.constructionKind||'building',
        position:{x:building.entity.x,y:baseY,z:building.entity.y},size:{x:building.width||4,y:(building.floors||1)*1.8,z:building.depth||4},
        door:{x:building.door?.x||building.entity.x,y:terrainSurfaceElevation(world,building.door?.x||building.entity.x,building.door?.y||building.entity.y),z:building.door?.y||building.entity.y}};});
    const vegetation=[...city.nature.plants.values()].filter(plant=>!plant.entity.destroyed&&nearby({x:plant.x+.5,z:plant.y+.5},center)<=radius)
      .map(plant=>({id:String(plant.id),name:plant.entity.properties.name||plant.species,form:plant.form||'tree',position:{x:plant.x+.5,y:terrainSurfaceElevation(world,plant.x+.5,plant.y+.5),z:plant.y+.5},
        color:plant.entity.properties.render?.color||0x398a29,size:plant.entity.properties.render?.size||1,
        foods:Object.keys(city.nature.products(plant)).filter(good=>city.nature.productsForFood(good)&&city.nature.stock(plant,good)>0)}));
    const actorPocket=pocket(actor);
    const actorHome=city.housing.home(actor);
    const employer=city.building(actor.jobId);
    const inventoryEntries=Object.entries(actor.inventory||{}).filter(([,qty])=>qty>0).sort((a,b)=>b[1]-a[1]).slice(0,12);
    const data={tick,city:{id:`suburban-${seed}`,seed,terrain:{preset:world.preset,size:world.width,spawn:{x:world.spawnCenter.x,y:world.spawnCenter.y}},
        clock:{day:city.day,hour:city.hour,minute:city.minute%60,elapsed:city.minute},population:city.stats().population,
        moneySupply:city.currency.supply(),treasury:city.treasury},
      player:{id:String(actor.id),name:personName(actor),money:actor.balance,position,needs:{...actor.needs},action:actor.action||'',
        inventory:Object.fromEntries(inventoryEntries),provisions:actor.provisions||0,
        pocket:{water:actorPocket.water||0,contamination:Math.round(actorPocket.waterContamination||0),meals:(actorPocket.food||[]).length},
        job:employer?{buildingId:employer.id,name:personName({id:employer.id,entity:employer.entity}),type:employer.type}:null,
        home:actorHome?{id:actorHome.id,buildingId:actorHome.buildingId}:null,
        indoor:actor.indoorLocation?{buildingId:actor.indoorLocation.buildingId,floor:actor.indoorLocation.floor||0,roomType:actor.indoorLocation.roomType||''}:null,
        appearance:pickAppearance(actor),task:actor.task||'',mode:city.characterGame.mode},npcs,buildings,vegetation,
      events:city.getEvents({limit:12}).map(event=>({id:event.id,minute:event.minute,message:event.message,category:event.category}))};
    if(includeTerrain)data.city.terrain.tiles=Array.from(world.map);
    return data;
  }

  function command(name,payload={}){
    if(name==='move'){
      const direction=payload.direction;
      if(!direction||!Number.isFinite(direction.x)||!Number.isFinite(direction.z)||Math.abs(direction.x)>1||Math.abs(direction.z)>1)
        return {ok:false,message:'Movimento requer direção x/z entre -1 e 1.'};
      const length=Math.hypot(direction.x,direction.z)||1;
      const ok=city.gameAction('input',{x:direction.x/length,y:direction.z/length,run:payload.run===true});
      return {ok:!!ok,message:ok?'':city.lastError};
    }
    if(name==='interact'){
      const target=city.society.citizen(Number(payload.target_id));
      if(!target)return {ok:false,message:'Morador não encontrado nesta cidade.'};
      const ok=city.gameAction('talk',{citizenId:target.id});
      return {ok:!!ok,message:ok?`Você começou a conversar com ${personName(target)}.`:city.lastError};
    }
    if(name==='action'&&LIVE_COMMANDS.has(payload.action)){
      const ok=city.gameAction(payload.action,payload.options||{});
      return {ok:!!ok,message:ok?'':city.lastError};
    }
    return {ok:false,message:'Comando não disponível.'};
  }

  function terrainPayload(){
    return {size:world.width,preset:world.preset,spawn:{x:world.spawnCenter.x,y:world.spawnCenter.y},tiles:Array.from(world.map)};
  }

  // Corner-height grid (size+1)^2 as little-endian int16 centimetres in
  // base64: matches terrainCornerHeight relief on the client mesh/physics.
  function terrainHeightsPayload(){
    const size=world.width,buffer=Buffer.alloc((size+1)*(size+1)*2);
    let offset=0;
    for(let y=0;y<=size;y++)for(let x=0;x<=size;x++){
      buffer.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(terrainCornerHeight(world,x,y)*100))),offset);offset+=2;
    }
    return {size,corners_b64:buffer.toString('base64')};
  }

  return {city,world,player,snapshot,terrainPayload,terrainHeightsPayload,appearancesList,command,advance(delta){city.update(Math.max(0,Math.min(.1,delta)));tick++;}};
}

export function createCharacterGateway({port=8788,seed=1337,population=128,terrain=0,size=128,tickMs=33,snapshotMs=165,log=console.log}={}){
  const runtime=createSuburbanRuntime({seed,population,terrain,size});
  const sessions=new Map();
  let controller=null,lastUpdate=performance.now(),lastSnapshot=0;
  const httpServer=createServer((_request,response)=>{
    response.writeHead(200,{'content-type':'application/json; charset=utf-8'});
    response.end(JSON.stringify({status:'ok',server:'suburban-character-gateway',protocol:PROTOCOL_VERSION,seed,population:runtime.city.citizens.length}));
  });
  const send=(session,type,payload,request_id)=>session.sendJson({v:PROTOCOL_VERSION,type,...(request_id?{request_id}:{}),payload});
  const error=(session,request_id,code,message)=>send(session,'error',{code,message},request_id);
  function sendAppearances(session,list){
    for(let offset=0;offset<list.length;offset+=48)send(session,'appearances',{citizens:list.slice(offset,offset+48)});
  }
  // Move changed appearances out of a delta into appearances messages.
  function extractAppearances(payload){
    const changed=[];
    if(payload.player?.appearance){changed.push({id:payload.player.id,appearance:payload.player.appearance});payload.player.appearance=null;}
    for(const npc of payload.npcs||[])if(npc.appearance){changed.push({id:npc.id,appearance:npc.appearance});npc.appearance=null;}
    return changed;
  }
  acceptWebSockets(httpServer,{maxPayload:8192,onConnection(session){
    const connection={ready:false};sessions.set(session,connection);
    session.on('close',()=>{sessions.delete(session);if(controller===session){controller=null;runtime.command('move',{direction:{x:0,z:0}});}});
    session.on('message',raw=>{
      let message;try{message=JSON.parse(raw);}catch{error(session,null,'invalid_json','Mensagem JSON inválida.');return;}
      const requestId=message?.request_id,payload=message?.payload||{};
      if(message?.v!==PROTOCOL_VERSION){error(session,requestId,'unsupported_version','Use o protocolo v1.');return;}
      if(message.type==='hello'){
        if(controller&&controller!==session){error(session,requestId,'session_busy','A cidade já tem um jogador conectado.');return;}
        if(payload.player_id&&payload.player_id!=='auto'&&payload.player_id!==String(runtime.player.id)){
          error(session,requestId,'unknown_player','O cidadão solicitado não está ativo nesta cidade.');return;
        }
        controller=session;connection.ready=true;
        // Wire format keeps each message small: snapshot without the tile
        // array, then dedicated terrain/heights/appearance messages.
        // Godot's WebSocketPeer drops single messages above ~64KiB.
        send(session,'snapshot',runtime.snapshot({appearanceMode:'none'}),requestId);
        send(session,'terrain',runtime.terrainPayload());
        send(session,'terrain_heights',runtime.terrainHeightsPayload());
        sendAppearances(session,runtime.appearancesList());
        return;
      }
      if(!connection.ready){error(session,requestId,'hello_required','Envie hello antes de comandos.');return;}
      if(message.type!=='command'){error(session,requestId,'unknown_type','Tipo de mensagem desconhecido.');return;}
      const result=runtime.command(message.command,payload);
      if(!result.ok){error(session,requestId,'action_rejected',result.message);return;}
      if(message.command==='interact'||message.command==='action')send(session,'event',{event:'action_result',ok:true,message:result.message||'Ação aplicada à simulação.'},requestId);
    });
  }});
  const timer=setInterval(()=>{
    const now=performance.now(),delta=(now-lastUpdate)/1000;lastUpdate=now;
    runtime.advance(delta);
    if(now-lastSnapshot<snapshotMs)return;
    lastSnapshot=now;
    const payload=runtime.snapshot();
    const changed=extractAppearances(payload);
    for(const [session,connection]of sessions)if(connection.ready){
      send(session,'delta',payload);
      if(changed.length)sendAppearances(session,changed);
    }
  },tickMs);
  timer.unref?.();
  httpServer.closeClients=()=>{for(const session of sessions.keys()){session.close(1001,'Servidor encerrando');session.socket.destroy();}};
  httpServer.stop=()=>{clearInterval(timer);httpServer.closeClients();httpServer.close();};
  httpServer.runtime=runtime;
  httpServer.once('listening',()=>log(`Suburban character gateway: ws://127.0.0.1:${httpServer.address().port} · ${runtime.city.citizens.length} moradores · seed ${seed}`));
  return httpServer;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const value=(name,fallback)=>{const index=process.argv.indexOf(`--${name}`);return index>=0?Number(process.argv[index+1]):fallback;};
  const port=value('port',8788);
  const server=createCharacterGateway({port,seed:value('seed',1337),population:value('population',128),terrain:value('terrain',0)});
  server.on('error',error=>{console.error(error.message);process.exitCode=1;});
  server.listen(port,'127.0.0.1');
  const stop=()=>server.stop();process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
