import {economicPolicy} from './city_economic_policies.js';
/** Means-tested transfers use existing treasury funds and a daily envelope. */
export class CityWelfare {
  constructor(city) {
    this.city = city; this.policy = { enabled: true, dailyBudget: Math.max(100000,(city.initialPopulation||0)*600), householdFloor: 2500, cashTarget: 6000, reserve: 500000 };
    this.day = city.day; this.spentToday = 0; this.totalPaid = 0; this.paid = new Map();
  }
  conditions() {
    const city=this.city;
    if(this._conditionsMinute===city.minute)return this._conditions;
    const people=city.citizens.filter(c=>!c.entity.destroyed),adults=people.filter(c=>city.society.isAdult(c)),foods=city.workMeals.foodGoods();
    const stock=city.buildings.filter(b=>b.active&&!b.entity.destroyed).reduce((n,b)=>n+foods.reduce((s,g)=>s+(b.inventory[g]||0),0),0)+people.reduce((n,c)=>n+c.provisions*3+(c.pocket?.food||[]).reduce((sum,m)=>sum+Object.values(m.inputs).reduce((a,q)=>a+q,0),0),0);
    const hungry=people.filter(c=>c.needs.food<30).length,homeless=adults.filter(c=>!c.homeUnitId).length;
    this._conditionsMinute=city.minute;
    return this._conditions={population:people.length,hungry,homeless,foodDays:stock/Math.max(1,people.length*6),cleanliness:city.sanitation.cleanliness().score,reserve:city.fiscal?.reserve()??city.currency.price(Math.max(this.policy.reserve,people.length*3000)),crisis:hungry>=Math.max(3,people.length*.1)||homeless>=Math.max(5,adults.length*.2)};
  }
  restockPublicMeals() {
    this.city.economy.refillPopularRefectory();
  }
  subsistenceFloor(c){
    const city=this.city,dependents=city.childrenOf(c.id).filter(child=>!child.entity.destroyed&&!city.society.isAdult(child)).length,factor=1+dependents*.5;
    return Math.ceil(Math.max(city.currency.price(this.policy.householdFloor)*factor,(city.fiscal?.foodCost()||city.currency.price(800))*3*factor));
  }
  mealAssistanceEligible(c){
    const city=this.city,payer=city.accounts.get(city.payerFor(c)),cash=payer?.balance||0,floor=this.subsistenceFloor(c);
    return cash<=floor||cash+city.bank.savings(payer?.accountId||city.payerFor(c))<=floor*2;
  }
  mealContribution(holder,citizen,offer){
    if(!offer||!citizen||!['popular_refectory','townhall'].includes(holder.type))return offer;
    const city=this.city,payer=city.accounts.get(city.payerFor(citizen)),cash=payer?.balance||0,floor=this.subsistenceFloor(citizen);
    if(this.mealAssistanceEligible(citizen))return offer;
    const cost=Object.entries(offer.inputs||{}).reduce((n,[good,q])=>n+(city.economy.goods[good]?.price||0)*q,0),price=Math.ceil(cost*1.5);return {...offer,price:Math.min(price,Math.max(0,cash-floor))};
  }
  distributeSurplusDividend(deposits) {
    const city = this.city, share = economicPolicy(city,'socialDividendShare');
    if (!this.policy.enabled || this.dividendDay === city.day || !share || share <= 0) return 0;
    const reserve = city.fiscal?.reserve() ?? city.currency.price(this.policy.reserve);
    const surplus = Math.max(0, city.treasury - Math.ceil(reserve * 1.5));
    const pool = Math.floor(surplus * share);
    if (pool < 1) return 0;
    deposits??=city.bank.savingsByClient?.();
    const cap = city.currency.price(this.policy.cashTarget), maxAssets = cap * 3;
    const eligible = city.citizens
      .filter(c => !c.entity.destroyed && city.society.isAdult(c))
      .map(c => ({ c, assets: c.balance + (deposits ? deposits.get(c.accountId)??0 : city.bank.savings(c.accountId)) }))
      .filter(row => row.assets < maxAssets)
      .sort((a,b) => a.assets - b.assets || a.c.id - b.c.id);
    if (!eligible.length) return 0;
    this.dividendDay = city.day;
    let remaining = pool, paidTotal = 0;
    for (let i = 0; i < eligible.length && remaining > 0; i++) {
      const { c } = eligible[i], perHead = Math.ceil(remaining / (eligible.length - i)), amount = Math.min(cap, perHead, remaining, Math.max(0, city.treasury - Math.ceil(reserve * 1.25)));
      if (amount <= 0) break;
      if (city.transfer('treasury', c.accountId, amount, 'Dividendo social de superávit municipal')) {
        remaining -= amount; paidTotal += amount;
        c.benefitsReceived = (c.benefitsReceived || 0) + amount;
      }
    }
    if (paidTotal > 0) this.totalPaid += paidTotal;
    return paidTotal;
  }
  hourly() {
    const city = this.city;
    if (this.day !== city.day) { this.day = city.day; this.spentToday = 0; this.paid.clear(); }
    // Credit goes to people with income; assistance reaches households without sufficient means.
    city.fiscal?.hourly();
    city.bank.householdFinance();
    if (!this.policy.enabled) { this.restockPublicMeals(); city.water.hourly(); return; }
    // Finance has settled. Benefits and dividends change cash only.
    const socialSkill=city.politics?.secretaries?.find(row=>row.officeId==='social_defense')?.skill||0;
    const adults=[];
    if(this.spentToday<this.policy.dailyBudget)for(const c of city.citizens){
      if(c.entity.destroyed||!city.society.isAdult(c))continue;
      const urgency=Number(c.needs.food<30)*3+Number(!c.homeUnitId)*(1+socialSkill/100)+Number(c.needs.health<30)*.5;
      adults.push({c,urgency});
    }
    adults.sort((a,b)=>b.urgency-a.urgency||a.c.balance-b.c.balance||a.c.id-b.c.id);
    const deposits=adults.length?city.bank.savingsByClient?.():null;
    for (let index=0;index<adults.length&&this.spentToday<this.policy.dailyBudget;index++) {
      const {c}=adults[index];
      const target = this.subsistenceFloor(c);
      const savings = deposits ? deposits.get(c.accountId)??0 : city.bank.savings(c.accountId);
      const already = this.paid.get(c.id) || 0;
      const envelope=Math.max(0,this.policy.dailyBudget-this.spentToday),share=Math.ceil(envelope/Math.max(1,adults.length-index));
      const amount = Math.min(Math.max(0,target-c.balance-savings), Math.max(0,target-already), share, Math.max(0,city.treasury));
      if (amount <= 0 || !city.transfer('treasury',c.accountId,amount,'Benefício municipal de subsistência',{essential:true})) continue;
      this.spentToday += amount; this.totalPaid += amount; this.paid.set(c.id,already+amount);
      c.benefitsReceived = (c.benefitsReceived || 0) + amount;
    }
    // Subsistence transfers take priority over optional replenishment. Both
    // meal and water purchases may be marked essential, but must not consume
    // the cash needed for residents' benefits before this pass can run.
    this.distributeSurplusDividend(deposits);
    this.restockPublicMeals();
    city.water.hourly();
  }
}
