import {ensurePartyUrbanPlan,urbanStrategy} from './city_urbanism.js';
import {DEVELOPMENT_SECTORS} from './city_development_incentives.js';
import {economicPolicy} from './city_economic_policies.js';
import {formatMoney as money} from './city_ui_format.js';

export function renderUrbanPlan(city,p,party=null){
 const plan=party?ensurePartyUrbanPlan(city,party,{persist:false}):urbanStrategy(city,{persist:false});if(!plan)return;
 p.kv('Plano de desenvolvimento urbano',plan.label);
 p.kv('Distância entre novos terrenos',`${plan.spacing} células`);
 p.kv('Andares de referência',plan.style==='balanced'&&plan.adaptation!=='land-scarcity'?'Variação conforme a atividade, o lote e o orçamento':`${plan.floors} · sujeitos ao lote e ao orçamento`);
 p.kv('Agricultura',plan.verticalFarms?'Prioriza andares agrícolas para cultivos compatíveis':'Prioriza fazendas ao ar livre');
 p.kv('Terrenos municipais vagos',plan.reuseVacant?'Reaproveita e subdivide lotes acessíveis':'Prioriza lotes amplos e expansão dos bairros');
 if(party){p.note('Ao assumir, o partido adapta o plano à disponibilidade de terrenos e à ocupação recebida.');return;}
 p.note(plan.reason);
 if(plan.inherited)p.kv('Cidade recebida na revisão',`${plan.inherited.vacantUrban} terrenos urbanos vagos · dispersão média ${plan.inherited.spread} células`);
 const replans=city.development.urbanReplans||[];
 p.kv('Remapeamentos realizados',replans.length);
 if(replans.length){const latest=replans.at(-1);p.kv('Último remapeamento',`Terreno ${latest.previousPlotId}: ${latest.plotIds.length} novos lotes`);}
}

export function renderDevelopmentPrograms(city,p){
 const programs=city.politics.developmentPrograms;
 p.kv('Incentivos pagos desde a implantação',money(programs?.totalSpent||0));
 p.kv('Capitalizações de novas empresas',programs?.startups||0);
 p.kv('Empresas beneficiadas',programs?.beneficiaries?.length||0);
 p.kv('Pagamentos hoje',money(programs?.day===city.day?programs.spentToday:0));
 p.note('Incentivos usam dinheiro do Tesouro, preservam a reserva social e apoiam capital inicial ou custos já pagos.');
 p.table([{label:'Setor',weight:2.5},{label:'Apoio aos custos'},{label:'Total recebido'}],Object.entries(DEVELOPMENT_SECTORS).map(([sector,spec])=>({cells:[spec.label,`${((economicPolicy(city,spec.policy)||0)*100).toFixed(0)}%`,money(programs?.bySector?.[sector]||0)]})));
}
