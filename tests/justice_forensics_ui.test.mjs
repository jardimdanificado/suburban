import test from 'node:test';
import assert from 'node:assert/strict';
import {CityFauna} from '../js/city_fauna.js';
import {CityJustice} from '../js/city_justice.js';
import {renderForensics} from '../js/city_justice_ui.js';
import {CityStateGraph} from '../js/city_state.js';

function fixture(){
  const city={minute:4000,buildings:[],citizens:[],life:{deathCount:0},world:{map:new Uint8Array(4),revision:0},society:{citizen:()=>null},log(){}};
  city.justice=new CityJustice(city);
  return city;
}

function addBody(city,name,changes={}){
  const id=city.justice.bodies.length+1;
  const body={id,citizenId:id,name,status:'waiting',diedAt:3000,autopsy:null,crematedAt:null,carcassFood:100,entity:{x:id,y:id,destroyed:false},...changes};
  city.justice.bodies.push(body);city.life.deathCount++;
  return body;
}

function report(){
  return {cause:'inanição',completedAt:3900,estimatedDeathMinute:3000,deathWindow:{from:2900,to:3100},evidenceIntegrity:100,suspicious:false};
}

function devour(city,body){
  const fauna=new CityFauna(city),eater={hunger:0};
  for(let i=0;i<4;i++)assert.equal(fauna.feedOnCarcass(eater,body),true);
  assert.equal(body.consumedByFauna,true);
}

function render(city){
  const output={headings:[],notes:[],tables:[],metrics:[]};let section=null;
  const panel={
    heading(title){section=title;output.headings.push(title);},
    note(text){output.notes.push(text);},
    table(columns,rows){output.tables.push({section,columns,rows});},
    metrics(rows){output.metrics.push(...rows);},
  };
  renderForensics({city,view:()=> 'reports'},panel);
  return output;
}

function table(output,section){
  const match=output.tables.find(entry=>entry.section===section);
  assert.ok(match,`Expected table in ${section}`);
  return match.rows.map(row=>row.cells);
}

function metric(output,label){
  const row=output.metrics.find(entry=>entry[0]===label);
  assert.ok(row,`Expected metric ${label}`);
  return row[1];
}

function footer(output){
  const note=output.notes.find(text=>text.includes('cremação(ões) concluídas'));
  assert.ok(note,'Expected funeral totals even when no bodies remain active');
  return note;
}

test('forensics separates scavenged corpses from cremations and explains their missing reports',()=>{
  const city=fixture(),first=addBody(city,'Pessoa devorada A'),second=addBody(city,'Pessoa devorada B');
  devour(city,first);devour(city,second);
  addBody(city,'Pessoa com laudo',{status:'cremation-wait',autopsy:report()});
  const output=render(city),totals=footer(output);
  assert.equal(metric(output,'ÓBITOS REGISTRADOS'),3);
  assert.equal(metric(output,'CORPOS SOB CUIDADO'),1);
  assert.equal(metric(output,'LAUDOS CONCLUÍDOS'),1);
  assert.ok(totals.includes('0 cremação(ões) concluídas'),totals);
  assert.ok(totals.includes('2 corpo(s) devorado(s) por animais'),totals);
  const missing=table(output,'ÓBITOS SEM LAUDO');
  assert.deepEqual(missing.map(cells=>cells[0]).sort(),['Pessoa devorada A','Pessoa devorada B']);
  for(const cells of missing)assert.ok(cells.includes('Corpo devorado por animais antes da autópsia'));
  const reports=table(output,'LAUDOS PERICIAIS');
  assert.equal(reports.length,1);assert.equal(reports[0][0],'Pessoa com laudo');assert.equal(reports[0][1],'inanição');
});

test('a completed cremation preserves its report and remains counted without any active bodies',()=>{
  const city=fixture();
  addBody(city,'Pessoa cremada',{status:'cremated',crematedAt:3990,autopsy:report(),entity:{x:1,y:1,destroyed:true}});
  const output=render(city),totals=footer(output);
  assert.equal(metric(output,'CORPOS SOB CUIDADO'),0);
  assert.equal(metric(output,'LAUDOS CONCLUÍDOS'),1);
  assert.ok(totals.includes('1 cremação(ões) concluídas'),totals);
  assert.ok(!totals.includes('devorado'),totals);
  assert.ok(!output.headings.includes('ÓBITOS SEM LAUDO'));
  assert.equal(table(output,'LAUDOS PERICIAIS')[0][0],'Pessoa cremada');
});

test('all scavenged bodies remain explained and a preexisting report is preserved',()=>{
  const city=fixture(),without=addBody(city,'Sem perícia'),withReport=addBody(city,'Periciado antes de devorado',{autopsy:report()});
  devour(city,without);devour(city,withReport);
  const output=render(city),totals=footer(output);
  assert.equal(metric(output,'CORPOS SOB CUIDADO'),0);
  assert.equal(metric(output,'LAUDOS CONCLUÍDOS'),1);
  assert.ok(totals.includes('0 cremação(ões) concluídas'),totals);
  assert.ok(totals.includes('2 corpo(s) devorado(s) por animais'),totals);
  assert.deepEqual(table(output,'ÓBITOS SEM LAUDO').map(cells=>cells[0]),['Sem perícia']);
  assert.equal(table(output,'LAUDOS PERICIAIS')[0][0],'Periciado antes de devorado');
});

test('worker snapshots preserve the distinction between scavenging and actual cremation',()=>{
  const city=fixture(),body=addBody(city,'Corpo devorado');devour(city,body);
  addBody(city,'Cremação registrada',{status:'cremated',crematedAt:3990,autopsy:report(),entity:{x:2,y:2,destroyed:true}});
  const sender=new CityStateGraph(),receiver=new CityStateGraph(),copy=receiver.apply(structuredClone(sender.encode({city}))).city;
  const output=render(copy),totals=footer(output);
  assert.ok(totals.includes('1 cremação(ões) concluídas'),totals);
  assert.ok(totals.includes('1 corpo(s) devorado(s) por animais'),totals);
  assert.equal(table(output,'ÓBITOS SEM LAUDO')[0][0],'Corpo devorado');
  assert.equal(table(output,'LAUDOS PERICIAIS')[0][0],'Cremação registrada');
  assert.equal(copy.justice.bodies[0].crematedAt,null);
});
