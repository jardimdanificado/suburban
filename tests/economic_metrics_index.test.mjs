import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {collectEconomicTaxes,setEconomicPolicy} from '../js/city_economic_policies.js';

function disableOtherTaxes(city){
  for(const key of ['wealthRate','propertyRate','landRate','vehicleRate','incomeRate','dividendRate','rentIncomeRate','inheritanceRate','nationalTransferPerResident'])setEconomicPolicy(city,key,0);
}

function countArrayReads(rows){
  let reads=0;
  const counted=new Proxy(rows,{get(target,key,receiver){if(typeof key==='string'&&/^\d+$/.test(key))reads++;return Reflect.get(target,key,receiver);}});
  return {counted,reads:()=>reads};
}

function countDepositReads(deposits){
  let reads=0;
  const values=deposits.values.bind(deposits);
  deposits.values=function*(){for(const deposit of values()){reads++;yield deposit;}};
  return ()=>reads;
}

test('daily tax assessment traverses standard loan and deposit ledgers once',()=>{
  const city=setup({starter:true,population:24}),person=city.citizens.find(c=>city.society.isAdult(c)),business=city.economy.businesses.find(b=>b.type!=='bank');
  disableOtherTaxes(city);
  city.bank.loans=[
    {clientId:person.accountId,remaining:12000,interest:300,status:'active'},
    {clientId:person.accountId,remaining:99999,interest:999,status:'paid'},
    {clientId:person.accountId,remaining:88888,interest:888,status:'written-off'},
    {clientId:business.accountId,remaining:45000,interest:500,status:'restructured'},
    {clientId:'unrelated-account',remaining:1000,interest:5,status:'foreclosed'},
  ];
  const loanCounter=countArrayReads(city.bank.loans);city.bank.loans=loanCounter.counted;
  city.bank.deposits.set('perf-person',{clientId:person.accountId,balance:23000});
  city.bank.deposits.set('perf-other',{clientId:'unrelated-account',balance:70000});
  const expectedDepositCount=city.bank.deposits.size,depositReads=countDepositReads(city.bank.deposits);

  collectEconomicTaxes(city);

  assert.equal(loanCounter.reads(),loanCounter.counted.length,'all loan records should be read once total');
  assert.equal(depositReads(),expectedDepositCount,'all deposit records should be read once total');
});

test('custom bank savings overrides retain their per-person behavior',()=>{
  const city=setup({starter:true,population:24}),adults=city.citizens.filter(c=>!c.entity.destroyed&&city.society.isAdult(c));
  disableOtherTaxes(city);
  setEconomicPolicy(city,'wealthRate',.08);
  setEconomicPolicy(city,'wealthExemption',0);
  adults[0].balance=0;
  let calls=0,customAmount=0;
  city.bank.savings=accountId=>{calls++;return accountId===adults[0].accountId?customAmount:0;};
  const originalValues=city.bank.deposits.values;
  city.bank.deposits.values=()=>{throw new Error('custom savings must not scan the standard deposit ledger');};

  collectEconomicTaxes(city);
  const firstAssessment=city.fiscal.taxDebts[`${adults[0].accountId}:wealth`].assessed;
  assert.equal(calls,adults.length);
  customAmount=12345;city.minute+=1440;
  collectEconomicTaxes(city);

  assert.equal(calls,adults.length*2);
  assert(city.fiscal.taxDebts[`${adults[0].accountId}:wealth`].assessed>firstAssessment);
  city.bank.deposits.values=originalValues;
});
