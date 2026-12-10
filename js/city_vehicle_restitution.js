const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const vehicleFor=(city,record)=>city.vehicles?.units.get(record.details?.vehicleId);

export function dispatchVehicleRestitution(justice){
  const city=justice.city;
  for(const record of justice.cases){
    if(!['bicycleTheft','vehicleReceiving'].includes(record.type)||record.status!=='convicted'||record.vehicleRecoverySource==='owner')continue;
    const vehicle=vehicleFor(city,record),owner=city.society.citizen(record.victimId);
    const recovery=record.vehicleRecovery??={status:'awaiting-officer',vehicleId:record.details?.vehicleId,ownerId:record.victimId};
    if(recovery.status==='in-progress'){
      const previous=city.society.citizen(recovery.mission?.officerId);
      if(!previous||previous.entity.destroyed||previous.custody||previous.jobId!==recovery.mission.stationId){
        if(previous)pauseVehicleRestitution(justice,previous,'agente indisponível');
        if(vehicle?.policeRecoveryOfficerId===recovery.mission.officerId)vehicle.policeRecoveryOfficerId=null;
        recovery.mission.status='interrupted';recovery.status='awaiting-officer';if(previous)previous.policeRestitution=null;
      }
    }
    if(['returned','in-progress'].includes(recovery.status))continue;
    if(!vehicle?.active||vehicle.scrapped){recovery.waitingReason='veículo indisponível';continue;}
    if(!owner||owner.entity.destroyed||vehicle.ownerAccountId!==owner.accountId){recovery.waitingReason='proprietário legal indisponível ou alterado';continue;}
    if(recovery.status==='awaiting-stop'){
      const previous=recovery.mission,officer=city.society.citizen(previous?.officerId);
      const officerReturning=officer?.policeRestitution?.kind==='vehicle'&&officer.policeRestitution.caseId===record.id&&!officer.entity.destroyed&&!officer.custody;
      if(vehicle.driverId||officerReturning){recovery.waitingReason=vehicle.driverId?'Aguardando a bicicleta parar após a interceptação policial':'Agente retornando à delegacia antes de nova abordagem';continue;}
      recovery.status='awaiting-officer';
    }
    const otherRecovery=justice.cases.find(other=>other!==record&&other.details?.vehicleId===vehicle.id&&other.vehicleRecovery?.status==='in-progress');if(otherRecovery){recovery.waitingReason=`recuperação já atribuída ao caso #${otherRecovery.id}`;continue;}
    if(!vehicle.theft&&!vehicle.policeRecoveryOfficerId&&!recovery.mission){recovery.status='returned';recovery.returnedAt=city.minute;recovery.waitingReason=null;record.vehicleRecoveredAt??=city.minute;record.vehicleRecoverySource??='police-arrest';continue;}
    if(vehicle.mechanicId||vehicle.washerId||vehicle.washJobId||vehicle.paintJobId||vehicle.serviceBodyId||vehicle.policeRecoveryOfficerId){recovery.waitingReason='veículo em serviço ou reservado';continue;}
    const driver=vehicle.driverId?city.society.citizen(vehicle.driverId):null,interceptGoal=driver?.mobilityTrip?.goal;
    if(vehicle.driverId&&(!driver||!interceptGoal)){recovery.status='awaiting-stop';recovery.waitingReason='Bicicleta ocupada sem destino alcançável; aguardando parada';continue;}
    let assignment;
    for(const station of justice.activeBuildings('police_station')){
      const officer=(station.workers||[]).map(id=>city.society.citizen(id)).find(c=>c&&!c.entity.destroyed&&c.jobId===station.id&&c.task==='work'&&c.indoorLocation?.buildingId===station.id&&!c.indoorLocation.path?.length&&!c.path.length&&!c.policeAudit&&!c.policePatrol&&!c.policeResponse&&!c.policeInvestigation&&!c.policeRestitution&&!c.custodyEscort&&!c.custody&&!c.funeralBodyId&&!c.deliveryId&&!city.urgentNeed?.(c));
      if(officer){assignment={station,officer};break;}
    }
    if(!assignment){recovery.waitingReason='aguardando policial disponível na delegacia';continue;}
    const {station,officer}=assignment;
    if(city.findPath(station.door,interceptGoal||vehicle)===null){recovery.waitingReason=driver?'sem rota até o destino atual do ciclista':'sem rota até o veículo';continue;}
    const mission={kind:'vehicle',caseId:record.id,stationId:station.id,officerId:officer.id,vehicleId:vehicle.id,ownerId:owner.id,phase:driver?'intercept':'to-vehicle',targetDriverId:driver?.id??null,interceptGoal:interceptGoal?{...interceptGoal}:null,interceptUntil:driver?city.minute+180:null,startedAt:city.minute,status:'in-progress'};
    recovery.status='in-progress';recovery.waitingReason=null;recovery.mission=mission;officer.policeRestitution=mission;officer.task='police-restitution';officer.path=[];officer.targetId=null;officer.action=`Indo recuperar o veículo do caso #${record.id}`;
    city.log(driver?`A polícia iniciou a interceptação física da bicicleta furtada #${vehicle.id}; a equipe segue o destino atual do ciclista.`:`A polícia iniciou a recuperação física do veículo do caso #${record.id}.`,'justice',[officer.id,owner.id,...(driver?[driver.id]:[])],{kind:driver?'vehicle-restitution-interception-dispatched':'vehicle-restitution-dispatched',caseId:record.id,vehicleId:vehicle.id,buildingId:station.id,targetDriverId:driver?.id??null,interceptGoal:interceptGoal?{...interceptGoal}:null});
  }
}

export function pauseVehicleRestitution(justice,officer,reason){
  const mission=officer.policeRestitution;if(mission?.kind!=='vehicle')return;
  const city=justice.city,record=justice.cases.find(r=>r.id===mission.caseId),vehicle=city.vehicles?.units.get(mission.vehicleId);
  if(vehicle?.policeRecoveryOfficerId===officer.id){vehicle.policeRecoveryOfficerId=null;vehicle.status='Recuperação policial interrompida';mission.phase='to-vehicle';}
  mission.waitingReason=reason;if(record?.vehicleRecovery)record.vehicleRecovery.waitingReason=reason;
}

export function updateVehicleRestitution(justice,officer){
  const city=justice.city,mission=officer.policeRestitution,record=justice.cases.find(r=>r.id===mission?.caseId),recovery=record?.vehicleRecovery,vehicle=city.vehicles?.units.get(mission?.vehicleId),station=city.building(mission?.stationId),owner=city.society.citizen(mission?.ownerId);
  if(!mission||!recovery)return false;
  if(!station||!station.active||station.entity.destroyed||officer.entity.destroyed||officer.jobId!==station.id||officer.custody){pauseVehicleRestitution(justice,officer,'agente ou delegacia indisponível');recovery.status='awaiting-officer';officer.policeRestitution=null;officer.task=null;officer.targetId=null;officer.path=[];return false;}
  if(city.urgentNeed?.(officer)){pauseVehicleRestitution(justice,officer,'necessidade urgente do agente');return false;}
  if(mission.lastPaidMinute!==city.minute){mission.lastPaidMinute=city.minute;if(!city.payWage(officer,station)){pauseVehicleRestitution(justice,officer,'aguardando verba salarial');mission.payBlockedMinute=city.minute;officer.path=[];return false;}}
  if(mission.payBlockedMinute===city.minute)return false;
  officer.task='police-restitution';mission.waitingReason=null;recovery.waitingReason=null;
  if(officer.indoorLocation){if(officer.indoorLocation.path?.length)return true;return justice.leaveRestitutionInterior(officer,city.building(officer.indoorLocation.buildingId),mission);}
  if(mission.phase==='to-vehicle'&&vehicle?.driverId){const driver=city.society.citizen(vehicle.driverId),goal=driver?.mobilityTrip?.goal;if(driver&&goal){mission.phase='intercept';mission.targetDriverId=driver.id;mission.interceptGoal={...goal};mission.interceptUntil=city.minute+180;officer.path=[];officer.action='Bicicleta voltou a circular; seguindo o destino do ciclista';}else{recovery.waitingReason=mission.waitingReason='veículo ocupado sem destino para interceptação';return false;}}
  if(mission.phase==='intercept'){
    const driver=city.society.citizen(vehicle?.driverId),goal=driver?.mobilityTrip?.goal;
    if(!driver){mission.phase='to-vehicle';mission.interceptGoal=null;mission.targetDriverId=null;officer.path=[];}
    else{
      mission.targetDriverId=driver.id;
      if(goal&&(goal.x!==mission.interceptGoal?.x||goal.y!==mission.interceptGoal?.y)){mission.interceptGoal={...goal};officer.path=[];}
      if(city.minute>=(mission.interceptUntil??Infinity)){mission.status='interrupted';mission.phase='return';mission.waitingReason='ciclista não parou durante a janela de interceptação';recovery.status='awaiting-stop';recovery.waitingReason=mission.waitingReason;officer.path=[];officer.action='Intercepção encerrada; retornando enquanto aguarda uma parada';}
      else if(officer.path.length)return true;
      else if(mission.interceptGoal&&distance(officer.entity,mission.interceptGoal)>1.2)return route(city,officer,mission.interceptGoal,recovery,mission,'sem rota até o destino do ciclista');
      else{mission.waitingReason='aguardando a bicicleta parar no destino do ciclista';recovery.waitingReason=mission.waitingReason;officer.action='Aguardando a bicicleta estacionar para a apreensão';return false;}
    }
  }
  if(officer.path.length)return true;
  if(mission.phase==='return'){
    if(distance(officer.entity,station.door)>1.2)return route(city,officer,station.door,recovery,mission,'sem rota de retorno à delegacia');
    mission.status='completed';mission.returnedAt=city.minute;officer.policeRestitution=null;officer.task='work';officer.targetId=station.id;officer.action='Retornou após devolver o veículo';return true;
  }
  if(!vehicle?.active||vehicle.scrapped||!owner||owner.entity.destroyed||vehicle.ownerAccountId!==owner.accountId){pauseVehicleRestitution(justice,officer,'veículo ou proprietário indisponível');recovery.status='awaiting-officer';mission.status='interrupted';mission.phase='return';return false;}
  if(mission.phase==='to-vehicle'){
    if(vehicle.driverId||vehicle.mechanicId||vehicle.washerId||vehicle.washJobId||vehicle.paintJobId||vehicle.serviceBodyId||vehicle.policeRecoveryOfficerId&&vehicle.policeRecoveryOfficerId!==officer.id){recovery.waitingReason=mission.waitingReason='veículo em uso ou reservado';return false;}
    if(distance(officer.entity,vehicle)>1.2)return route(city,officer,vehicle,recovery,mission,'sem rota até o veículo');
    vehicle.policeRecoveryOfficerId=officer.id;vehicle.policeRecoveryOffset={x:vehicle.x-officer.entity.x,y:vehicle.y-officer.entity.y};vehicle.possessorAccountId=null;vehicle.theft=null;city.vehicles.freeParking?.(vehicle);vehicle.status='Sendo levado pela polícia';mission.phase='to-owner';recovery.seizedAt=city.minute;
    city.log(`O agente recolheu o veículo do caso #${record.id}.`,'justice',[officer.id,owner.id],{kind:'vehicle-seized-for-return',caseId:record.id,vehicleId:vehicle.id,position:{x:vehicle.x,y:vehicle.y}});return true;
  }
  const building=owner.indoorLocation&&city.building(owner.indoorLocation.buildingId),destination=building?.door||owner.entity;
  if(distance(officer.entity,destination)>1.2)return route(city,officer,destination,recovery,mission,'sem rota até o proprietário');
  // The vehicle followed the officer's physical movement; delivery never relocates it.
  if(distance(vehicle,destination)>2.5){recovery.waitingReason=mission.waitingReason='aguardando chegada física do veículo';return false;}
  vehicle.policeRecoveryOfficerId=null;vehicle.status='Devolvido ao proprietário';vehicle.possessionHistory??=[];vehicle.possessionHistory.push({minute:city.minute,accountId:owner.accountId,reason:'Restituição policial presencial',caseId:record.id});
  recovery.status='returned';recovery.returnedAt=city.minute;record.vehicleRecoveredAt=city.minute;record.vehicleRecoverySource='police-delivery';mission.phase='return';
  city.log(`A polícia devolveu o veículo do caso #${record.id} ao proprietário${building?' na entrada do prédio':''}.`,'justice',[officer.id,owner.id],{kind:'vehicle-restitution-delivered',caseId:record.id,vehicleId:vehicle.id,position:{x:vehicle.x,y:vehicle.y}});return true;
}

function route(city,officer,goal,recovery,mission,reason){
  const path=city.findPath(officer.entity,goal);if(path===null){recovery.waitingReason=mission.waitingReason=reason;return false;}officer.path=path;return true;
}
