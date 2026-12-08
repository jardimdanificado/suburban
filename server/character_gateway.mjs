import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {CitySimulation} from '../js/city_simulation.js';
import {World} from '../js/world.js';
import {canControl,controlledCitizen} from '../js/character_game.js';
import {acceptWebSockets} from './websocket.mjs';

const PROTOCOL_VERSION=1;
const LIVE_COMMANDS=new Set(['rest','sleep','eat','drink','exit','stop']);

function personName(person){return person?.entity?.properties?.name||`Morador ${person?.id??''}`.trim();}
function personPosition(person){return {x:Number(person?.entity?.x)||0,y:0,z:Number(person?.entity?.y)||0};}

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

  function snapshot({includeTerrain=false,radius=42}={}){
    const actor=controlled(),position=personPosition(actor),center={x:position.x,z:position.z};
    const npcs=city.citizens.filter(person=>person!==actor&&!person.entity.destroyed&&!person.dead&&nearby(personPosition(person),center)<=radius)
      .map(person=>({id:String(person.id),name:personName(person),position:personPosition(person),action:person.action||''}));
    const buildings=city.buildings.filter(building=>building.active&&!building.entity.destroyed&&nearby({x:building.entity.x,z:building.entity.y},center)<=radius*1.4)
      .map(building=>({id:String(building.id),name:personName({id:building.id,entity:building.entity}),type:building.type,
        position:{x:building.entity.x,y:0,z:building.entity.y},size:{x:building.width||4,y:building.height||4,z:building.depth||4},
        door:{x:building.door?.x||building.entity.x,y:0,z:building.door?.y||building.entity.y}}));
    const vegetation=[...city.nature.plants.values()].filter(plant=>!plant.entity.destroyed&&nearby({x:plant.x+.5,z:plant.y+.5},center)<=radius)
      .map(plant=>({id:String(plant.id),name:plant.entity.properties.name||plant.species,form:plant.form||'tree',position:{x:plant.x+.5,y:0,z:plant.y+.5},
        color:plant.entity.properties.render?.color||0x398a29,size:plant.entity.properties.render?.size||1}));
    const data={tick,city:{id:`suburban-${seed}`,seed,terrain:{preset:world.preset,size:world.width,spawn:{x:world.spawnCenter.x,y:world.spawnCenter.y}},
        clock:{day:city.day,hour:city.hour,minute:city.minute%60,elapsed:city.minute},population:city.stats().population,
        moneySupply:city.currency.supply(),treasury:city.treasury},
      player:{id:String(actor.id),name:personName(actor),money:actor.balance,position,needs:{...actor.needs},action:actor.action||'',
        task:actor.task||'',mode:city.characterGame.mode},npcs,buildings,vegetation,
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

  return {city,world,player,snapshot,command,advance(delta){city.update(Math.max(0,Math.min(.1,delta)));tick++;}};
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
        send(session,'snapshot',runtime.snapshot({includeTerrain:true}),requestId);return;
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
    for(const [session,connection]of sessions)if(connection.ready)send(session,'delta',payload);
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
