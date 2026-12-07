// Fixed frames from existing citizen animations form each printed photograph.
// Curated for visible faces, upright torsos and distinct gestures. Omit backward,
// crouched, prop-dependent poses and near-duplicates within the same gesture.
export const CAMPAIGN_PORTRAIT_POSES=Object.freeze([
  ['idle',[0]],
  ['acenar',[0,2,5]],
  ['aplaudir',[2]],
  ['comemorar',[0,1,2,3]],
  ['conversar',[0,1,2]],
  ['dancar_samba',[0,3,5,7,8,9]],
  ['dancar_salsa',[0,1,2,4,5,7,8,9]],
  ['dancar_rumba',[0,1,2,3,4,5,6,7,8,9]],
  ['dancar_hiphop',[0,1,2,3,4,5,6,8]],
  ['dancar_macarena',[0,1,2,3,4,5,6,7]]
].flatMap(([clip,frames])=>frames.map(frame=>Object.freeze({clip,frame}))));

export function campaignPortraitPose(decoration={}){
  const saved=decoration.candidatePose,known=CAMPAIGN_PORTRAIT_POSES.find(pose=>pose.clip===saved?.clip&&pose.frame===saved?.frame);
  if(known)return known;
  // Stable for old saves too; printing another material can use another pose.
  const identity=[decoration.candidateId,decoration.partyId,decoration.electionId,decoration.id??decoration.missionId].join(':');
  let seed=2166136261;
  for(let i=0;i<identity.length;i++)seed=Math.imul(seed^identity.charCodeAt(i),16777619)>>>0;
  return CAMPAIGN_PORTRAIT_POSES[seed%CAMPAIGN_PORTRAIT_POSES.length];
}
