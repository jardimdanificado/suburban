import {marketKind} from '../js/city_wealth.js';

const tradeCounters=()=>({transactions:0,amount:0,buyers:new Set(),sellers:new Set(),units:{}});
const counters=()=>({consumer:tradeCounters(),wholesale:tradeCounters(),wages:{payments:0,amount:0,recipients:new Set()}});
const goodsDelta=(current,previous)=>Object.fromEntries(Object.entries(current).map(([good,quantity])=>[good,quantity-(previous[good]||0)]).filter(([,quantity])=>quantity!==0));
const tradeReport=trade=>({...trade,buyers:trade.buyers.size,sellers:trade.sellers.size,units:{...trade.units}});
const addTrade=(trade,buyer,seller,amount,good,quantity)=>{trade.transactions++;trade.amount+=amount;trade.buyers.add(buyer);trade.sellers.add(seller);if(good&&quantity>0)trade.units[good]=(trade.units[good]||0)+quantity;};

/** Observe successful payments without relying on the bounded commercial journal. */
export function observeEconomicFlow(city){
  const original=city.transfer,startedAt=city.minute,initialProduced={...city.economy.produced},initialConsumed={...city.economy.consumed},initialDeliveries=city.logistics.delivered||0,total=counters();
  let period=counters(),previousAt=startedAt,previousProduced=initialProduced,previousConsumed=initialConsumed,previousDeliveries=initialDeliveries;
  city.transfer=function(from,to,amount,reason,details={}){
    const source=this.accounts.get(from),seller=this.accounts.get(to),result=original.call(this,from,to,amount,reason,details);
    if(!result||!(amount>0)||from===to)return result;
    const kind=marketKind(reason),meal=/^(Serviço: Alimentação|Serviço: Refeição na feira de rua|Alimento para levar)/.test(reason);
    if(reason!=='Salário'&&!meal&&kind!=='retail'&&kind!=='wholesale')return result;
    const payer=source?.seller?source.payerAccountId||from:from;
    const project=this.development.projects.find(p=>p.feeAccountId===payer||p.materialAccountId===payer),job=this.sanitation.jobs.find(j=>j.accountId===payer),buyerId=project?.accountId||job?.payerId||payer,buyer=this.accounts.get(buyerId);
    if(!buyer||!seller||buyer.externalMoney||seller.externalMoney)return result;
    const household=!!buyer.entity?.properties?.citizen,business=!!seller.entity?.properties?.cityBuilding||meal&&(this.buildings||[]).some(b=>b.accountId===to&&b.active&&!b.entity.destroyed);
    for(const current of [period,total]){
      if(reason==='Salário'&&seller.entity?.properties?.citizen){current.wages.payments++;current.wages.amount+=amount;current.wages.recipients.add(to);}
      const good=details.good||(source?.seller?source.good:null),quantity=details.quantity??(source?.seller?source.quantity:null);
      if(household&&business&&(meal||kind==='retail'&&!/^Compra de participação/.test(reason)))addTrade(current.consumer,buyerId,to,amount,good,quantity);
      if(!household&&business&&kind==='wholesale')addTrade(current.wholesale,buyerId,to,amount,good,quantity);
    }
    return result;
  };
  function report(current,fromMinute,produced,consumed,deliveries){return {fromMinute,toMinute:city.minute,consumer:tradeReport(current.consumer),wholesale:tradeReport(current.wholesale),wages:{...current.wages,recipients:current.wages.recipients.size},produced:goodsDelta(city.economy.produced,produced),consumed:goodsDelta(city.economy.consumed,consumed),deliveries:(city.logistics.delivered||0)-deliveries};}
  return {
    snapshot(){
      const result={period:report(period,previousAt,previousProduced,previousConsumed,previousDeliveries),cumulative:report(total,startedAt,initialProduced,initialConsumed,initialDeliveries)};
      period=counters();previousAt=city.minute;previousProduced={...city.economy.produced};previousConsumed={...city.economy.consumed};previousDeliveries=city.logistics.delivered||0;
      return result;
    },
    restore(){city.transfer=original;}
  };
}
