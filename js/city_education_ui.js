import {isSchoolAge,EDUCATION_RULES} from './city_education.js';
import {SKILLS} from './city_economy.js';
import {interventionButton} from './city_context_actions.js';

export function renderStudentEducation(ui,p,c){
 const city=ui.city,e=c.education;
 if(!isSchoolAge(city,c)&&!e)return;
 p.heading('FORMAÇÃO ESCOLAR');
 if(!city.society.isAdult(c))p.note('Crianças ganham um ano a cada dia. A maioridade chega aos 18 anos.');
 const school=city.building(e?.schoolId);
 p.kv('Situação',e?.graduatedAt!=null?'Idade escolar concluída':school?'Matriculado':city.society.age(c)<6?'Ainda não tem idade escolar':'Aguardando vaga em escola');
 if(school)p.button(school.entity.properties.name,()=>ui.openBuilding(school.id));
 if(e){
  p.kv('Aulas presenciais',`${e.attendanceMinutes||0} minutos no total`);
  p.kv('Presença hoje',`${e.day===city.day?e.dailyMinutes||0:0} / ${EDUCATION_RULES.dailyMinutes} minutos`);
  if(e.vocationalSkill)p.kv('Formação prática',SKILLS[e.vocationalSkill]||e.vocationalSkill);
  for(const [skill,gain]of Object.entries(e.learned||{}))p.kv(`Aprendeu: ${SKILLS[skill]||skill}`,`+${gain.toFixed(1)} pontos`);
 }
 p.note('Aulas das 08h às 14h. Presença e professores remunerados desenvolvem comunicação, gestão e uma habilidade profissional.');
}

export function renderSchool(ui,p,b){
 const city=ui.city,status=city.education.status(b);
 p.heading('ESCOLA PÚBLICA');
 p.kv('Matrículas / vagas físicas',`${status.enrolled} / ${status.nominalCapacity}`);
 p.kv('Alunos presentes / vagas com professor',`${status.present} / ${status.capacity}`);
 p.kv('Professores presentes e pagos',status.team);
 p.note(status.reason);
 p.note('Ensino gratuito dos 6 aos 17 anos. Cada professor atende até 12 alunos; cada sala recebe até quatro.');
 const students=city.citizens.filter(c=>!c.entity.destroyed&&c.education?.schoolId===b.id);
 p.table([{label:'Aluno',weight:2},{label:'Idade'},{label:'Aulas hoje'}],students.map(c=>({cells:[c.entity.properties.name,`${city.society.age(c)} anos`,`${c.education.day===city.day?c.education.dailyMinutes:0} min`],click:()=>ui.openCitizen(c.id)})));
}

export function renderEducation(ui,p){
 const city=ui.city,children=city.citizens.filter(c=>isSchoolAge(city,c)),sites=city.buildings.filter(b=>b.type==='school'&&!b.entity.destroyed);
 const enrolled=children.filter(c=>sites.some(b=>b.active&&b.id===c.education?.schoolId)).length;
 p.heading('EDUCAÇÃO E FORMAÇÃO');
 p.metrics([['EM IDADE ESCOLAR',children.length],['MATRICULADOS',enrolled],['SEM VAGA',children.length-enrolled]]);
 p.note('Um dia equivale a um ano durante a infância. Após os 18 anos, cada ano leva 12 dias.');
 p.note('Alunos precisam chegar à sala; professores precisam trabalhar e receber salário. Habilidades aprendidas permanecem na vida adulta.');
 for(const b of sites){const status=city.education.status(b);p.record(b.entity.properties.name,`${status.enrolled}/${status.nominalCapacity} matrículas · ${status.team} professores presentes · ${status.reason}`,()=>ui.openBuilding(b.id));}
 const pending=city.development.projects.filter(project=>project.type==='school'&&!project.cancelled&&project.status!=='completed');
 for(const project of pending)p.record('Escola em construção',project.name||project.id,()=>ui.openContract(project.id));
 interventionButton(ui,p,'CONTRATAR ESCOLA PÚBLICA',()=>{const result=city.politics.executePlayerAction('divineGovernment',null,{type:'publicWork',payload:{buildingType:'school'}});ui.notice=result?.description||city.lastError||'A contratação não pôde ser aplicada.';});
}
