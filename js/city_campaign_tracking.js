const values=collection=>collection instanceof Map?[...collection.values()]:Array.isArray(collection)?collection:[];
const time=(row,keys)=>{for(const key of keys)if(Number.isFinite(row?.[key]))return row[key];return -Infinity;};
const newest=(rows,readTime)=>rows.sort((a,b)=>readTime(b)-readTime(a)||String(b.id??b.key??'').localeCompare(String(a.id??a.key??'')));
const printedAt=doc=>time(doc?.campaignMaterial,['printedAt'])!==-Infinity?doc.campaignMaterial.printedAt:time(doc,['createdAt']);

/** Nominations retain their own data; a citizen appearing twice is listed once. */
export function campaignCandidates(election){
  const seen=new Set();return [...values(election?.candidates),...values(election?.councilCandidates)].filter(row=>{
    if(row?.citizenId==null||seen.has(row.citizenId))return false;seen.add(row.citizenId);return true;
  });
}

export function campaignInstallationActive(city,decoration){
  return !!decoration?.entity&&!decoration.entity.destroyed&&decoration.until>(city?.minute??0);
}

/** Derive the campaign dossier without creating simulation state or changing saved objects. */
export function campaignTracking(city,election,candidateId=null){
  const matches=row=>election?.id!=null&&row?.electionId===election.id&&(candidateId==null||row.candidateId===candidateId),
    materials=city?.politics?.campaigns?.materials,
    missions=newest(values(materials?.missions).filter(matches),m=>time(m,['completedAt','interruptedAt','startedAt'])),
    installations=newest(values(materials?.decorations).filter(matches),d=>time(d,['installedAt'])),
    documents=values(city?.publications?.documents).filter(Boolean),
    copies=newest(documents.filter(doc=>doc.good!=='jornais'&&matches(doc.campaignMaterial)),printedAt),
    buildings=values(city?.buildings).filter(Boolean),byBuilding=new Map(buildings.map(b=>[b.id,b])),ads=new Map();
  for(const building of buildings)for(const order of values(building.campaignAdOrders)){
    if(!matches(order))continue;
    const key=`order:${order.id}`;
    ads.set(key,{key,building,order,documents:[],entry:null,materialData:order.campaignMaterial||null,status:order.status});
  }
  // Scan oldest first so each row keeps the original printed text and snapshot.
  const newspapers=documents.filter(doc=>doc.good==='jornais').sort((a,b)=>time(a,['createdAt'])-time(b,['createdAt']));
  for(const doc of newspapers)for(const entry of values(doc.entries).filter(Boolean)){
    const identity={electionId:entry.electionId??entry.campaignMaterial?.electionId,candidateId:entry.candidateId??entry.campaignMaterial?.candidateId};
    if(!matches(identity)||entry.adOrderId==null&&entry.paidAmount==null&&entry.sponsorAccountId==null)continue;
    const key=entry.adOrderId!=null?`order:${entry.adOrderId}`:`edition:${doc.editionKey??`document:${doc.id}`}:${identity.candidateId}`;
    let row=ads.get(key);
    if(!row){row={key,building:byBuilding.get(doc.producerId??entry.campaignMaterial?.producerId)||null,order:null,documents:[],entry:null,materialData:null,status:'published'};ads.set(key,row);}
    if(!row.documents.includes(doc))row.documents.push(doc);
    if(!row.entry){row.entry=entry;row.materialData=entry.campaignMaterial||row.materialData;}
    row.status='published';
  }
  const advertisements=newest([...ads.values()],row=>time(row.order,['publishedAt','cancelledAt','requestedAt'])!==-Infinity?time(row.order,['publishedAt','cancelledAt','requestedAt']):time(row.entry,['writtenAt']));
  for(const row of advertisements)newest(row.documents,doc=>time(doc,['createdAt']));
  const summary={
    activeContracts:missions.filter(m=>['assigned','active'].includes(m.status)).length,
    completedContracts:missions.filter(m=>m.status==='completed').length,
    installed:installations.filter(d=>campaignInstallationActive(city,d)).length,
    producedCopies:copies.length,
    distributedCopies:missions.reduce((sum,m)=>sum+(Number.isFinite(m.distributedCount)?Math.max(0,m.distributedCount):0),0),
    queuedAds:advertisements.filter(row=>row.status==='queued').length,
    publishedAds:advertisements.filter(row=>row.status==='published').length,
  };
  return {missions,installations,copies,advertisements,summary};
}
