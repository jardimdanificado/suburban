import test from 'node:test';
import assert from 'node:assert/strict';
import {CityBank} from '../js/city_bank.js';
import {CityWelfare} from '../js/city_welfare.js';

function fixture(){
 const people=[1,2,3].map(id=>({id,accountId:`citizen:${id}`,balance:0,entity:{destroyed:false},businessIds:[],creditAllowed:false,savingsRate:0}));
 const accounts=new Map(people.map(c=>[c.accountId,c])),transfers=[];
 const city={citizens:people,buildings:[],accounts,society:{isAdult:c=>c.id!==3},welfare:{policy:{cashTarget:6000}},
  transfer(from,to,amount,reason){const a=accounts.get(from),b=accounts.get(to);if(!a||!b||a.balance<amount)return false;a.balance-=amount;b.balance+=amount;transfers.push([from,to,amount,reason]);return true;}};
 const bank=new CityBank(city);city.bank=bank;bank.policy.cashReserve=1000;
 const add=(bankId,person,balance)=>{const d={bankId,clientId:person.accountId,balance,interestEarned:0},key=`deposit:${bankId}:${person.accountId}`;bank.deposits.set(key,d);accounts.set(key,d);return d;};
 return {city,bank,people,accounts,transfers,add};
}

test('benefits use combined savings after withdrawals and refresh them on every pass',()=>{
 const {city,bank,people,accounts,add}=fixture(),[a,b]=people;
 const treasury={balance:10000};accounts.set('treasury',treasury);
 Object.defineProperty(city,'treasury',{get:()=>treasury.balance});
 city.currency={price:n=>n};city.economy={refillPopularRefectory(){}};city.water={hourly(){}};
 city.politics={policy:{economicPolicies:{socialDividendShare:0}}};
 city.childrenOf=()=>[];city.welfare=new CityWelfare(city);
 for(const c of people)c.needs={food:50,health:50};
 const deposit=add(11,a,1800);add(12,a,900);add(11,b,1100);
 city.welfare.hourly();
 assert.deepEqual([a.balance,b.balance,city.welfare.spentToday],[1000,2400,1400]);
 deposit.balance=0;
 city.welfare.hourly();
 assert.deepEqual([a.balance,b.balance,city.welfare.spentToday],[1600,2400,2000]);
 bank.savings=()=>0;
 city.welfare.hourly();
 assert.deepEqual([a.balance,b.balance],[2500,2500]);
});

test('household withdrawals preserve per-client Map order, cash reserve limits and inactive-bank savings',()=>{
 const {bank,people,transfers,add}=fixture(),[a,b,child]=people;
 const first=add(11,a,300),other=add(11,b,1800),second=add(12,a,1200),minor=add(11,child,900);
 bank.householdFinance();
 assert.deepEqual(transfers.map(t=>t.slice(0,3)),[
  ['deposit:11:citizen:1','citizen:1',300],['deposit:12:citizen:1','citizen:1',700],['deposit:11:citizen:2','citizen:2',1000],
 ]);
 assert.deepEqual(people.map(c=>c.balance),[1000,1000,0]);
 assert.deepEqual([first.balance,other.balance,second.balance,minor.balance],[0,800,500,900]);
 assert.equal(bank.deposits.get('deposit:12:citizen:1'),second,'index retains the real account records');
});

test('withdrawals observe balance changes made earlier in the same household pass',()=>{
 const {city,bank,people,transfers,add}=fixture(),[a,b]=people;
 add(11,a,300);const future=add(12,b,800),transfer=city.transfer;
 city.transfer=(...args)=>{const result=transfer(...args);if(result&&args[1]===a.accountId)future.balance=500;return result;};
 bank.householdFinance();
 assert.deepEqual(people.map(c=>c.balance),[300,500,0]);
 assert.deepEqual(transfers.map(t=>t[2]),[300,500]);assert.equal(future.balance,0);
});

test('household finance leaves managed, destroyed and underage clients untouched',()=>{
 const {bank,people,transfers,add}=fixture(),[managed,destroyed,child]=people;
 managed.playerManaged=true;destroyed.entity.destroyed=true;
 const deposits=people.map(person=>add(11,person,1500));
 bank.householdFinance();
 assert.deepEqual(transfers,[]);assert.deepEqual(people.map(person=>person.balance),[0,0,0]);
 assert.deepEqual(deposits.map(deposit=>deposit.balance),[1500,1500,1500]);
});

test('household deposit grouping is rebuilt for replacement Maps and changed client ownership',()=>{
 const {bank,people,accounts,add}=fixture(),[a,b]=people;
 const d=add(11,a,600);bank.householdFinance();assert.equal(a.balance,600);
 a.balance=0;d.balance=800;d.clientId=b.accountId;
 bank.deposits=new Map([['changed',d]]);accounts.delete('deposit:11:citizen:1');accounts.set('deposit:11:citizen:2',d);
 bank.householdFinance();assert.equal(a.balance,0);assert.equal(b.balance,800);assert.equal(d.balance,0);
});

test('custom withdrawals retain the live scan when an earlier client changes future deposits',()=>{
 const {bank,people,add}=fixture(),[a,b]=people;
 const first=add(11,a,300),future=add(12,a,400),calls=[];
 bank.withdraw=(_bank,clientId,amount)=>{calls.push([clientId,amount]);if(calls.length===1)future.clientId=b.accountId;return true;};
 bank.householdFinance();
 assert.deepEqual(calls,[[a.accountId,300],[b.accountId,400]]);
 assert.equal(first.balance,300);assert.equal(future.balance,400);
});

test('custom deposits keep newly created accounts visible to the next client in the same pass',()=>{
 const {city,bank,people,add}=fixture(),[a,b]=people;
 city.buildings=[{id:11,type:'bank',active:true,entity:{destroyed:false},workers:[a.id],wage:5,balance:20000}];
 a.balance=2000;a.savingsRate=.5;
 bank.deposit=()=>{add(11,b,700);return true;};
 bank.householdFinance();
 assert.equal(b.balance,700);
 assert.equal(bank.deposits.get('deposit:11:citizen:2').balance,0);
});

test('custom lending keeps newly created accounts visible to later clients in the same pass',()=>{
 const {city,bank,people,add}=fixture(),[a,b]=people;
 city.buildings=[{id:11,type:'bank',active:true,entity:{destroyed:false},workers:[a.id],wage:5,balance:20000}];
 a.creditAllowed=true;
 bank.lendMicrocredit=()=>{add(11,b,700);return false;};
 bank.householdFinance();
 assert.equal(b.balance,700);assert.equal(bank.deposits.get('deposit:11:citizen:2').balance,0);
});

test('household finance still deposits into the preferred bank after withdrawals',()=>{
 const {city,bank,people,accounts,transfers,add}=fixture(),[a,b]=people;
 city.buildings=[11,12].map(id=>({id,type:'bank',active:true,entity:{destroyed:false},workers:[a.id],wage:5,balance:20000}));
 city.relationships={businessPenalty:(c,bank)=>bank.id===(c.id===1?12:11)?0:1};city.accountName=id=>id;
 a.balance=2000;a.savingsRate=.5;b.playerManaged=true;
 add(11,a,300);
 bank.householdFinance();
 const account=bank.deposits.get('deposit:12:citizen:1');assert.equal(account.balance,500);assert.equal(accounts.get('deposit:12:citizen:1'),account);assert.equal(a.balance,1500);
 assert.deepEqual(transfers.map(t=>t.slice(0,3)),[['citizen:1','deposit:12:citizen:1',500]]);
});
