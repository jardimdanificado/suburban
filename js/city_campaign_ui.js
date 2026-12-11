import {CAMPAIGN_FORMATS,campaignFormat,campaignFormatOrDefault,campaignMaterialData} from './city_campaign_formats.js';
import {createCampaignCanvas} from './city_campaign_composition.js';
import {campaignMaterialKey} from './city_campaign_identity.js';
import {campaignPreviewPortrait} from './city_campaign_renderer.js';

const statusLabels={assigned:'Equipe a caminho',active:'Em execução',completed:'Concluído',interrupted:'Interrompido'};
export const campaignMissionLabel=mission=>campaignFormatOrDefault(mission.campaignFormat,mission.kind).label;
export const campaignMissionStatus=mission=>statusLabels[mission.status]||mission.status;

/** A window owns one preview; changing candidate, format or side replaces its cached image. */
export function renderCampaignStudio(ui,p,election,nomination,{formatId=null}={}){
  const selected=campaignFormat(formatId||ui.campaignPreviewFormat)||campaignFormat('santinho');
  if(!formatId)ui.selectControl(p,'Material da identidade eleitoral',CAMPAIGN_FORMATS.map(f=>[f.id,f.label]),selected.id,value=>{ui.campaignPreviewFormat=value;ui.campaignPreviewSide='front';});
  const data=campaignMaterialData(ui.city,election,nomination,{campaignFormat:selected.id});
  renderCampaignMaterialPreview(ui,p,data,{formatId:selected.id});
  p.kv('Material por contrato',`${selected.quantity} ${ui.city.economy.goods[selected.good]?.label||selected.good}`);
  return selected;
}

/** Render the preserved contents of an actual printed copy as well as a studio draft. */
export function renderCampaignMaterialPreview(ui,p,data,{formatId=null}={}){
  const selected=campaignFormat(formatId||data.campaignFormat)||campaignFormatOrDefault(null,data.kind||'pamphlet');
  const side=selected.sides===2&&ui.campaignPreviewSide==='back'?'back':'front';
  if(selected.sides===2)p.buttons([{label:'FRENTE',selected:side==='front',click:()=>{ui.campaignPreviewSide='front';}},{label:selected.id==='folder'?'INTERIOR':'VERSO',selected:side==='back',click:()=>{ui.campaignPreviewSide='back';}}]);
  p.note(selected.description);
  const aspect=selected.width/selected.height,
    height=Math.min(310,p.w*.8),width=Math.min(p.w,height*aspect),drawHeight=width/aspect;
  if(p.visible(drawHeight)&&p.ui?.ctx&&typeof document!=='undefined'){
    const photo=campaignPreviewPortrait(ui.city,data),key=campaignMaterialKey(data,photo.version,{format:selected,side,width:512,height:512});
    let preview=ui.campaignPreview;
    if(preview?.key!==key){
      preview={key,canvas:null};ui.campaignPreview=preview;
      const refresh=()=>{if(ui.campaignPreview===preview)preview.canvas=createCampaignCanvas(data,{format:selected,side,portrait:photo.portrait,onReady:refresh,longEdge:768});};
      refresh();
    }
    if(preview.canvas){const ctx=p.ui.ctx;ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(preview.canvas,p.x+(p.w-width)/2,p.y,width,drawHeight);ctx.restore();}
  }
  p.y+=drawHeight+8;
  p.kv(selected.fold?'Formato aberto':'Formato acabado',`${selected.width} × ${selected.height} cm${selected.sides===2?' · frente e verso':''}${selected.fold?' · uma dobra':''}`);
  return selected;
}

export function renderCampaignProduction(ui,p,election,{candidateId=null}={}){
  const city=ui.city,materials=city.politics.campaigns.getMaterials(),rows=materials.missions.filter(m=>m.electionId===election.id&&(candidateId==null||m.candidateId===candidateId));
  if(!rows.length){p.note('Nenhum material contratado nesta campanha.');return;}
  const active=rows.filter(m=>['assigned','active'].includes(m.status)),completed=rows.filter(m=>m.status==='completed');
  p.metrics([['CONTRATOS EM EXECUÇÃO',active.length],['CONTRATOS CONCLUÍDOS',completed.length]]);
  const formats=new Map();
  for(const row of rows){const label=campaignMissionLabel(row),entry=formats.get(label)||{count:0,spent:0};entry.count++;entry.spent+=row.paid||0;formats.set(label,entry);}
  p.table([{label:'Material',weight:2},{label:'Contratos'}],[...formats].map(([label,row])=>({cells:[label,row.count]})));
  for(const mission of rows.slice(-8).reverse())p.record(`${campaignMissionLabel(mission)} · ${campaignMissionStatus(mission)}`,`${mission.quantity} ${city.economy.goods[mission.good]?.label||mission.good}${mission.reason?` · ${mission.reason}`:''}`,()=>mission.eventId&&ui.openEvent(mission.eventId));
}
