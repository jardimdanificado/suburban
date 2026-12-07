import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';

for(const [initialAge,elapsed,expected]of [[10,4.5*1440,14],[17,7*1440,18],[40,30*1440,42]]){
 test(`migration keeps biological age ${expected} across independent city clocks`,()=>{
  const origin=setup({starter:true,population:24}),destination=setup({starter:true,population:24});
  const person=origin.addCitizen(60.5,60.5,origin.citizens.length,{age:initialAge,grant:false});
  person.education={schoolId:123,roomId:'origin-classroom',attendanceMinutes:640,dailyMinutes:20,day:origin.day,learned:{maintenance:4.5},graduatedAt:null};
  person.skills.maintenance=34.5;
  origin.minute+=elapsed;assert.equal(origin.society.age(person),expected);
  const untilBirthday=person._nextBirthdayAt-origin.minute,parcel=origin.worldCitizenMigrationPackage('age-transfer',person.id);
  assert(destination.receiveWorldCitizenMigration('age-transfer',parcel));
  const arrived=destination.citizens.find(c=>c.globalId===parcel.globalId);
  assert.equal(destination.society.age(arrived),expected);
  assert.equal(arrived._nextBirthdayAt-destination.minute,untilBirthday);
  assert.equal(arrived.skills.maintenance,34.5);
  assert.equal(arrived.education.attendanceMinutes,640);assert.deepEqual(arrived.education.learned,{maintenance:4.5});
  assert.equal(arrived.education.schoolId,null);assert.equal(arrived.education.roomId,null);
  destination.minute+=untilBirthday;assert.equal(destination.society.age(arrived),expected+1);
 });
}
