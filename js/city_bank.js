import {economicPolicy} from './city_economic_policies.js';
import {ensureExternalAccount} from './city_currency.js';
import {officeFloors,rentOffice} from './city_offices.js';
/** Deposits have full reserves; business credit uses bank capital and recorded development refinancing. */
export class CityBank {
  constructor(city) {
    this.city = city; this.deposits = new Map(); this.loans = []; this.nextId = 1;
    this.policy = { creditEnabled: true, loanRate: .001, savingsRate: .0005, cashReserve: 10000 };
  }
  initializePrivateBanks(){
    const city=this.city;if(city.foundingPrivateBanks===false||this.privateBanksInitialized)return;this.privateBanksInitialized=true;
    const tower=city.buildings.find(b=>b.type==='office_tower'&&b.active&&!b.entity.destroyed);if(!tower)return;
    const founders=city.citizens.filter(c=>!c.playerManaged&&!c.entity.destroyed&&city.society.isAdult(c)&&!city.politics.officeHolder(c)&&!c.businessIds.length).sort((a,b)=>(b.skills.management||0)-(a.skills.management||0)||a.id-b.id);
    for(let i=0;i<2;i++){
      const founder=founders[i],floor=officeFloors(city,tower).find(f=>!f.tenantId&&f.units.length&&f.units.every(u=>u.forRent));if(!founder||!floor)break;
      ensureExternalAccount(city,'founding-bank-investors','Investidores privados fundadores');
      const capital=city.currency.price(1500000),before=founder.balance;
      if(!city.transfer('founding-bank-investors',founder.accountId,capital,'Aporte privado externo de fundação bancária',{bankIndex:i}))continue;
      const bank=rentOffice(city,tower.id,floor.floor,'bank',founder.id);
      if(!bank){city.transfer(founder.accountId,'founding-bank-investors',capital,'Estorno de aporte bancário');continue;}
      city.transfer(founder.accountId,bank.accountId,Math.max(0,founder.balance-before),'Integralização de capital bancário privado',{buildingId:bank.id});
      bank.foundingPrivateBank=true;
      city.log(`${bank.entity.properties.name} iniciou operações com capital privado externo, sem consumir o tesouro.`,'business',[founder.id],{kind:'private-bank-founded',buildingId:bank.id,amount:capital});
    }
  }
  liquidityReserve(bank){const daily=Math.max((bank.workers?.length||0)*bank.wage*480+(bank.officeLease?.rent||0),bank.fiscalDailyExpenses||0);return Math.ceil(Math.max(this.city.currency.price(20000),daily*economicPolicy(this.city,'creditReserveDays')));}
  // One-service-at-a-time eligibility: same conjunction as available(), so
  // callers that only test membership (deposit, lend, lending for business)
  // skip rebuilding the whole businesses list per attempt.
  canServe(bank) {
    if(!bank||bank.type!=='bank'||!bank.active||bank.entity.destroyed||bank.balance<bank.wage)return false;
    const staffed=bank.workers.length||this.city.economy.citizen(bank.ownerId),selfService=this.city.fiscal?.municipal(bank)&&bank.balance>=this.city.currency.price(20000);
    return staffed||selfService;
  }
  // canServe already checks type, activity and destruction. Scan live buildings
  // directly instead of first allocating the complete private-business list.
  available(candidates=this.city.buildings) { return candidates.filter(b => this.canServe(b)); }
  developmentBanks(){
    const city=this.city,banks=city.economy.businesses.filter(b=>b.type==='bank');
    if(this.lastDevelopmentPreparation!==city.minute){
      this.lastDevelopmentPreparation=city.minute;
      for(const bank of banks){
        const reserve=Math.max(city.currency.price(20000),bank.workers.length*bank.wage*480),missing=Math.max(0,reserve-bank.balance);
        if(missing&&bank.municipal&&city.treasury>=city.welfare.conditions().reserve+missing)city.transfer('treasury',bank.accountId,missing,'Capital operacional do banco municipal para atender crédito produtivo',{buildingId:bank.id});
        else if(missing&&bank.ownerId){const owner=city.society.citizen(bank.ownerId);if(owner&&owner.balance>=missing+city.currency.price(15000))city.transfer(owner.accountId,bank.accountId,missing,'Aporte do proprietário para atendimento bancário',{buildingId:bank.id});}
      }
      if(banks.some(b=>!b.workers.length&&!city.economy.citizen(b.ownerId)&&b.balance>=b.wage))city.economy.hire();
    }
    return this.available();
  }
  savings(clientId) {
    let total=0;
    for(const d of this.deposits.values())if(d.clientId===clientId)total+=d.balance;
    return total;
  }
  savingsByClient() {
    if(this.savings!==CityBank.prototype.savings)return null;
    const totals=new Map();
    for(const d of this.deposits.values())totals.set(d.clientId,(totals.get(d.clientId)??0)+d.balance);
    return totals;
  }
  deposit(bank, clientId, amount) {
    const city = this.city, client = city.accounts.get(clientId);
    if (!this.canServe(bank) || !client || !Number.isSafeInteger(amount) || amount <= 0) return false;
    const key = `deposit:${bank.id}:${clientId}`;
    let account = this.deposits.get(key);
    if (!account) {
      account = { name: `Poupança de ${city.accountName(clientId)}`, balance: 0, bankId: bank.id, clientId, interestEarned: 0 };
      this.deposits.set(key,account); city.accounts.set(key,account);
    }
    return city.transfer(clientId,key,amount,'Depósito em poupança');
  }
  withdraw(bank, clientId, amount) {
    if (!bank || !this.city.accounts.has(clientId) || !Number.isSafeInteger(amount) || amount <= 0) return false;
    return this.city.transfer(`deposit:${bank.id}:${clientId}`,clientId,amount,'Resgate de poupança');
  }
  lend(bank, clientId, amount) {
    const city = this.city, client = city.accounts.get(clientId);
    if (!this.policy.creditEnabled || !this.canServe(bank) || !client || client.entity?.destroyed || !city.society.isAdult(client) || !Number.isSafeInteger(amount) || amount <= 0 || this.loans.some(l => l.clientId === clientId && l.status !== 'paid')) return false;
    const income = client.jobId ? (city.building(client.jobId)?.wage || 0)*240 : client.businessIds?.length ? 20000 : 0;
    const reserve = this.liquidityReserve(bank);
    const socialFactor=1+city.relationships.personalOpinion(city.relationships.businessPerson(bank),client)/100;
    if (amount > income*economicPolicy(city,'householdDebtLimit')*city.reputation.creditFactor(client)*socialFactor || amount > Math.max(0,bank.balance-reserve)*.6 || !city.transfer(bank.accountId,clientId,amount,'Empréstimo bancário',{loanId:this.nextId})) return false;
    const loan = { id: this.nextId++, bankId: bank.id, clientId, principal: amount, remaining: amount, interest: 0, rate: economicPolicy(city,'creditLoanRate') * (1.5 - city.reputation.score(client, 'credit') / 100), dailyPayment: Math.ceil(amount/30), dueDay: city.day+1, missed: 0, status: 'active', startedAt: city.minute, paid: 0 };
    this.loans.push(loan);
    city.history.record('credit', `Crédito aprovado por ${bank.entity.properties.name}.`, [clientId,bank.accountId], { amount, rate:loan.rate, loanId:loan.id });
    return loan;
  }
  lendMicrocredit(bank, clientId, amount) {
    const city = this.city, client = city.accounts.get(clientId);
    const cap = city.currency.price(economicPolicy(city,'microcreditCap'));
    if (!this.policy.creditEnabled || !this.canServe(bank) || !client || client.entity?.destroyed || client.creditAllowed === false || !city.society.isAdult(client) || !Number.isSafeInteger(amount) || amount <= 0 || cap <= 0 || this.loans.some(l => l.clientId === clientId && l.status !== 'paid')) return false;
    const reserve = this.liquidityReserve(bank), available = Math.floor(Math.max(0, bank.balance - reserve) * .4);
    const approved = Math.min(amount, cap, available);
    if (approved < 1 || city.reputation.creditFactor(client) < .5 || !city.transfer(bank.accountId, clientId, approved, 'Microcrédito produtivo bancário', { loanId: this.nextId })) return false;
    const rate = economicPolicy(city,'creditLoanRate') * .5;
    const loan = { id: this.nextId++, bankId: bank.id, clientId, purpose: 'microcredit', principal: approved, remaining: approved, interest: 0, rate, dailyPayment: Math.ceil(approved/45), dueDay: city.day+1, missed: 0, status: 'active', startedAt: city.minute, paid: 0 };
    this.loans.push(loan);
    city.history.record('credit', `Microcrédito produtivo aprovado por ${bank.entity.properties.name}.`, [clientId,bank.accountId], { amount: approved, rate, loanId: loan.id, purpose: 'microcredit' });
    return loan;
  }
  repay(bank,clientId,loanId,amount){
    const loan=this.loans.find(l=>l.id===loanId&&l.bankId===bank?.id&&l.clientId===clientId&&!['paid','written-off','foreclosed'].includes(l.status));
    if(!this.canServe(bank)||!loan||!Number.isSafeInteger(amount)||amount<1||amount>loan.remaining+loan.interest)return false;
    if(!this.city.transfer(clientId,bank.accountId,amount,'Amortização voluntária de empréstimo',{loanId:loan.id}))return false;
    const interest=Math.min(amount,loan.interest),principal=amount-interest;
    loan.interest-=interest;loan.remaining-=principal;loan.paid+=amount;
    this.city.recordBusinessRevenue(bank,interest);this.repayDevelopment(bank,principal,loan);
    if(loan.remaining+loan.interest===0){loan.status='paid';loan.missed=0;const plan=this.recoveryPlans().find(p=>p.loanId===loan.id&&['active','protection','under-review'].includes(p.status));if(plan){plan.status='completed';plan.completedAt=this.city.minute;}}
    this.city.history.record('credit','Amortização voluntária de dívida.',[clientId,bank.accountId],{loanId:loan.id,amount});return true;
  }
  mortgage(bank,buyer,amount,{homeId}={}){
    const city=this.city,home=city.housing.homes.get(homeId),units=home&&city.housing.units(home),value=home&&city.housing.price(home);
    if(!this.policy.creditEnabled||!this.canServe(bank)||!buyer||buyer.entity.destroyed||buyer.creditAllowed===false||!city.society.isAdult(buyer)||!home||city.housing.isSocial(home)||!units?.length||units.some(u=>!u.forSale||u.tenantId)||!Number.isSafeInteger(amount)||amount<=0||amount>Math.floor(value*.75))return null;
    if(this.loans.some(l=>l.clientId===buyer.accountId&&l.collateralHomeId===homeId&&!['paid','written-off'].includes(l.status))||this.loans.filter(l=>l.clientId===buyer.accountId&&l.purpose==='mortgage'&&!['paid','written-off','foreclosed'].includes(l.status)).length>=3)return null;
    const reserve=this.liquidityReserve(bank),cash=Math.max(0,bank.balance-reserve);
    if(amount>cash||!city.transfer(bank.accountId,buyer.accountId,amount,'Financiamento imobiliário para aquisição de imóvel',{homeId,loanId:this.nextId}))return null;
    const loan={id:this.nextId++,bankId:bank.id,clientId:buyer.accountId,purpose:'mortgage',collateralHomeId:homeId,collateralHomeIds:[homeId],principal:amount,remaining:amount,interest:0,rate:.00015,installments:1440,dailyPayment:Math.ceil(amount/1440),dueDay:city.day+1,missed:0,status:'active',startedAt:city.minute,paid:0};
    this.loans.push(loan);city.history.record('credit','Financiamento imobiliário aprovado com o imóvel como garantia.',[buyer.accountId,bank.accountId],{loanId:loan.id,homeId,amount,collateralValue:value,downPayment:Math.max(0,value-amount)});return loan;
  }
  cancelMortgage(loan){
    const bank=this.city.building(loan?.bankId);if(!bank||loan.purpose!=='mortgage'||!this.city.transfer(loan.clientId,bank.accountId,loan.remaining+loan.interest,'Cancelamento de financiamento imobiliário'))return false;
    loan.remaining=0;loan.interest=0;loan.status='paid';loan.cancelled=true;return true;
  }
  businessRefusal(reason,proposal){this.lastBusinessRefusal={minute:this.city.minute,type:proposal?.type,crop:proposal?.crop??null,reason};return false;}
  recoveryPlans(){this.reorganizationPlans??=[];this.nextReorganizationId??=this.reorganizationPlans.reduce((n,p)=>Math.max(n,p.id+1),1);return this.reorganizationPlans;}
  businessLoan(business){
    const city=this.city,owner=city.society.citizen(business?.ownerId);if(!business||!owner)return null;
    const projects=city.development.projects.filter(p=>p.buildingId===business.id||p.plotId===business.plotId);
    return this.loans.filter(l=>l.purpose==='business'&&l.clientId===owner.accountId&&l.businessType===business.type&&!['paid','written-off','foreclosed'].includes(l.status))
      .sort((a,b)=>Number(projects.some(p=>p.id===b.projectId))-Number(projects.some(p=>p.id===a.projectId))||b.missed-a.missed||b.startedAt-a.startedAt)[0]||null;
  }
  fileRecoveryPlan(businessId,requesterId=null){
    const city=this.city,business=city.building(businessId),owner=business&&city.society.citizen(business.ownerId),loan=business&&this.businessLoan(business),plans=this.recoveryPlans();
    if(!business||!business.active||business.entity.destroyed||!owner||requesterId!=null&&requesterId!==owner.id)return city.fail('Somente a empresa ativa e seu responsável podem requerer recuperação judicial.');
    if(!loan)return city.fail('A empresa não possui financiamento empresarial em aberto que possa ser incluído no plano.');
    if(plans.some(p=>p.businessId===business.id&&['protection','under-review','active'].includes(p.status)))return city.fail('A empresa já tem um processo de recuperação em andamento.');
    const last=plans.filter(p=>p.businessId===business.id).sort((a,b)=>b.filedAt-a.filedAt)[0];if(last&&city.minute<(last.cooldownUntil||last.filedAt+30*1440))return city.fail('A empresa precisa aguardar 30 dias antes de apresentar outro plano.');
    const distress=(business.financialDistressDays||0)>=2,arrears=loan.missed>=2||loan.status==='arrears';
    if(!distress&&!arrears)return city.fail('O pedido exige ao menos dois dias de dificuldade financeira ou parcelas em atraso.');
    const bank=city.building(loan.bankId),plan={id:this.nextReorganizationId++,businessId:business.id,businessName:business.entity.properties.name,ownerId:owner.id,ownerAccountId:owner.accountId,loanId:loan.id,bankId:loan.bankId,creditorAccountId:bank?.accountId??null,filedAt:city.minute,status:'protection',voteAt:city.minute+1440,protectionUntil:city.minute+3*1440,originalTerms:{rate:loan.rate,installments:loan.installments,dailyPayment:loan.dailyPayment},proposedTerms:{installments:360,rate:Math.min(loan.rate,.00025)},votes:[],reason:null};
    plans.push(plan);loan.recoveryPlanId=plan.id;
    const event=city.history.record('credit',`${plan.businessName} pediu recuperação judicial para reorganizar o financiamento empresarial.`,[business.accountId,owner.accountId,bank?.accountId].filter(Boolean),{kind:'business-recovery-filed',recoveryPlanId:plan.id,businessId:business.id,loanId:loan.id,amount:loan.remaining+loan.interest});
    plan.eventId=event.id;city.log(`${plan.businessName} pediu recuperação judicial; a cobrança da dívida ficará suspensa enquanto o tribunal analisa o plano.`,'credit',[owner.id],{kind:'business-recovery-filed',recoveryPlanId:plan.id,businessId:business.id,loanId:loan.id});return plan;
  }
  advanceRecoveryPlans(){
    const city=this.city,plans=this.recoveryPlans();
    for(const loan of this.loans.filter(l=>l.purpose==='business'&&l.missed>=3&&l.status==='arrears')){
      const business=city.economy.businesses.find(b=>b.active&&!b.entity.destroyed&&city.society.citizen(b.ownerId)?.accountId===loan.clientId&&b.type===loan.businessType);
      if(business&&!plans.some(p=>p.businessId===business.id&&['protection','under-review','active'].includes(p.status)))this.fileRecoveryPlan(business.id,business.ownerId);
    }
    for(const plan of plans){
      if(plan.status==='protection'&&city.minute>=plan.voteAt)plan.status='under-review';
      if(plan.status==='under-review'){
        const court=city.justice.activeBuildings('courthouse').find(b=>city.justice.staffed(b)>0),business=city.building(plan.businessId),loan=this.loans.find(l=>l.id===plan.loanId);
        if(court&&business?.active&&!business.entity.destroyed&&loan&&loan.remaining+loan.interest>0){
          const viable=(business.workers.length>0||Object.values(business.inventory||{}).some(n=>n>0)||(business.lastSaleAt!=null&&city.minute-business.lastSaleAt<=30*1440));
          plan.votes=[{creditorAccountId:plan.creditorAccountId,yes:viable,minute:city.minute}];plan.courtId=court.id;plan.heardAt=city.minute;
          if(viable){plan.status='active';plan.approvedAt=city.minute;loan.status='restructured';loan.rate=plan.proposedTerms.rate;loan.installments=plan.proposedTerms.installments;loan.dailyPayment=Math.ceil((loan.remaining+loan.interest)/loan.installments);loan.missed=0;loan.dueDay=city.day+1;
            city.history.record('credit','O tribunal homologou o plano de recuperação judicial; parcelas foram reprogramadas para 360 dias com juros reduzidos.',[business.accountId,plan.ownerAccountId,plan.creditorAccountId].filter(Boolean),{kind:'business-recovery-approved',recoveryPlanId:plan.id,businessId:business.id,loanId:loan.id,installments:loan.installments,rate:loan.rate});city.log(`O tribunal homologou a recuperação judicial de ${business.entity.properties.name}; o financiamento ganhou prazo maior e juros menores.`,'credit',[plan.ownerId],{kind:'business-recovery-approved',recoveryPlanId:plan.id,businessId:business.id,loanId:loan.id});
          }else{plan.status='rejected';plan.reason='A empresa não demonstrou atividade suficiente para sustentar o plano.';plan.cooldownUntil=city.minute+30*1440;loan.recoveryPlanId=null;}
        }else if(city.minute>=plan.protectionUntil){plan.status='rejected';plan.reason=court?'A empresa encerrou as atividades antes da homologação.':'Não havia tribunal com equipe disponível dentro do prazo de proteção.';plan.cooldownUntil=city.minute+30*1440;if(loan)loan.recoveryPlanId=null;}
      }
    }
  }
  initialChainCredit(proposal){
    if(!proposal?.initialChain||!this.city.buildingTypes[proposal.type])return false;
    const target=proposal.type==='research_institute'?this.city.politics.getResearch().demand().required:1;
    return this.city.economy.businesses.filter(b=>b.type===proposal.type&&(proposal.type!=='farm'||b.crop===proposal.crop)&&(proposal.type!=='quarry'||this.city.economy.quarryStatus(b).remaining>0)).length<target;
  }
  completionFundingNeed(proposal){
    if(!proposal?.completionDraw||!proposal.projectId)return 0;
    const p=this.city.development.projects.find(p=>p.id===proposal.projectId&&!p.cancelled&&p.status!=='completed');
    if(!p||p.type!==proposal.type||!(p.productionChain||this.loans.some(l=>l.projectId===p.id&&l.initialChain)||this.initialChainCredit(proposal)))return 0;
    return Math.max(0,this.city.development.materialBudget(p).target-(this.city.accounts.get(p.materialAccountId)?.balance||0));
  }
  refinanceDevelopment(bank,amount,proposal){
    if(amount<=0)return 0;
    if(!bank.municipal)return this.businessRefusal('Bancos privados financiam com capital próprio; refinanciamento do tesouro é reservado ao banco público.',proposal);
    const city=this.city,reserve=city.welfare.conditions().reserve;
    if(city.treasury<reserve+amount)return this.businessRefusal('Tesouro sem caixa para refinanciar o banco após preservar a reserva social.',proposal);
    if(!city.transfer('treasury',bank.accountId,amount,'Refinanciamento bancário de cadeias iniciais',{buildingId:bank.id,businessType:proposal.type,crop:proposal.crop}))return false;
    this.developmentLines??=[];let line=this.developmentLines.find(l=>l.bankId===bank.id);
    if(!line){line={bankId:bank.id,principal:0,remaining:0,repaid:0,startedAt:city.minute};this.developmentLines.push(line);}
    line.principal+=amount;line.remaining+=amount;return amount;
  }
  repayDevelopment(bank,amount,loan){
    const line=this.developmentLines?.find(l=>l.bankId===bank.id);if(!line||!loan?.publicRefinanceRemaining)return;
    const payment=Math.min(amount,line.remaining,loan.publicRefinanceRemaining,bank.balance);if(payment<=0)return;
    if(this.city.transfer(bank.accountId,'treasury',payment,'Amortização do refinanciamento produtivo',{loanId:loan.id,buildingId:bank.id})){line.remaining-=payment;line.repaid+=payment;loan.publicRefinanceRemaining-=payment;}
  }
  lendForBusiness(bank, founder, amount, proposal) {
    const city=this.city,reject=reason=>this.businessRefusal(reason,proposal);
    if(!this.policy.creditEnabled)return reject('Crédito desativado na política bancária.');
    if(!this.canServe(bank))return reject('Banco sem atendimento ou sem caixa operacional.');
    if(!founder||founder.entity?.destroyed||!city.society.isAdult(founder)||founder.creditAllowed===false)return reject('Empreendedor indisponível ou sem autorização para crédito.');
    if(!Number.isSafeInteger(amount)||amount<=0||!Number.isSafeInteger(proposal?.budget)||amount>proposal.budget)return reject('Orçamento empresarial inválido.');
    if(!city.buildingTypes[proposal.type])return reject('Tipo de empreendimento não disponível para crédito empresarial.');
    const completionNeed=this.completionFundingNeed(proposal),completion=completionNeed>0&&amount<=completionNeed;
    const initial=this.initialChainCredit(proposal)||completion;
    if(!initial&&proposal.score<60)return reject('Demanda insuficiente para crédito empresarial comum.');
    const activeBusinessLoans=this.loans.filter(l=>l.clientId===founder.accountId&&l.purpose==='business'&&!['paid','written-off'].includes(l.status));
    const existing=activeBusinessLoans[0];
    const topUp=initial&&existing&&proposal.projectId===existing.projectId&&(completion||!existing.startupTopUpUsed)&&city.development.projects.some(p=>p.id===proposal.projectId&&!p.cancelled&&p.status!=='completed'&&(completion||!p.materialAccountId));
    if(topUp&&existing.bankId!==bank.id)return reject('Complemento precisa ser contratado no banco do empréstimo original.');
    if(!topUp&&(activeBusinessLoans.some(l=>l.missed>0||['arrears','foreclosed'].includes(l.status))||activeBusinessLoans.length>=4))return reject('Empreendedor já atingiu o limite de financiamentos empresariais ou possui parcelas em atraso.');
    const operatingReserve=this.liquidityReserve(bank);
    const foodShopExistsOrPlanned=city.buildings.some(b=>['market','greengrocer'].includes(b.type)&&b.active&&!b.entity.destroyed)||city.development?.projects?.some(p=>['market','greengrocer'].includes(p.type)&&!p.cancelled&&p.status!=='completed');
    const firstFoodShopPending=!['market','greengrocer'].includes(proposal.type)&&!foodShopExistsOrPlanned&&city.economy.demands?.some(d=>['market','greengrocer'].includes(d.type)&&d.score>=30);
    const reserve=operatingReserve+(firstFoodShopPending?city.currency.price(230000):0),cash=Math.max(0,bank.balance-reserve);
    let refinance=0;
    const canRefinance=(initial||proposal.score>=60)&&proposal.allowPublicRefinance!==false&&!firstFoodShopPending;
    if(initial&&amount>cash&&(proposal.allowPublicRefinance===false||firstFoodShopPending))return reject('O banco preserva a liquidez necessária para a primeira loja de alimentos e não possui caixa livre para esta abertura sem aporte do tesouro.');
    if(canRefinance&&amount>cash&&(initial||bank.municipal)){refinance=this.refinanceDevelopment(bank,amount-cash,proposal);if(refinance===false)return false;}
    const riskFactor=Math.max(.65,Math.min(1,city.reputation.creditFactor(founder)*(1+city.relationships.personalOpinion(city.relationships.businessPerson(bank),founder)/100)));
    if(!refinance&&!initial&&amount>cash*.9*riskFactor)return reject('Caixa ou limite de risco insuficiente no crédito comum.');
    if(!city.transfer(bank.accountId,founder.accountId,amount,'Crédito empresarial para atender demanda',{loanId:topUp?existing.id:this.nextId,businessType:proposal.type,initialChain:initial}))return reject('Transferência de crédito indisponível.');
    if(topUp){existing.principal+=amount;existing.remaining+=amount;existing.initialChain=true;existing.startupTopUpUsed=true;existing.completionDraws=(existing.completionDraws||0)+(completion?1:0);existing.graceDays=14;existing.operatingStartedAt=null;existing.installments=240;existing.dailyPayment=Math.ceil(existing.remaining/240);existing.publicRefinance=(existing.publicRefinance||0)+refinance;existing.publicRefinanceRemaining=(existing.publicRefinanceRemaining||0)+refinance;existing.rate=Math.min(existing.rate,.00025);existing.status='active';existing.missed=0;existing.dueDay=city.day+1;this.lastBusinessRefusal=null;city.history.record('credit',completion?'Complemento auditado pelo custo atual dos materiais da obra.':'Complemento único do financiamento para concluir a cadeia inicial.',[founder.accountId,bank.accountId],{loanId:existing.id,projectId:proposal.projectId,amount,publicRefinance:refinance});return existing;}
    const installments=initial?240:180;
    const loan={id:this.nextId++,bankId:bank.id,clientId:founder.accountId,purpose:'business',businessType:proposal.type,crop:proposal.crop??null,initialChain:initial,graceDays:initial?14:0,operatingStartedAt:null,publicRefinance:refinance,publicRefinanceRemaining:refinance,principal:amount,remaining:amount,interest:0,rate:Math.min(this.policy.loanRate,initial?.00025:.0005),installments,dailyPayment:Math.ceil(amount/installments),dueDay:city.day+1,missed:0,status:'active',startedAt:city.minute,paid:0};
    this.loans.push(loan);this.lastBusinessRefusal=null;
    city.history.record('credit',`Crédito aprovado para ${city.buildingTypes[proposal.type].label}: ${initial?'cadeia inicial, orçamento integral e carência após a abertura':'financiamento empresarial'}.`,[founder.accountId,bank.accountId],{amount,loanId:loan.id,rate:loan.rate,initialChain:initial,graceDays:loan.graceDays,installments,publicRefinance:refinance});return loan;
  }
  cancelBusinessLoan(loan) {
    const bank=this.city.accounts.get(`business:${loan.bankId}`);
    if(!bank || !this.city.transfer(loan.clientId,bank.accountId,loan.remaining,'Estorno de abertura de empresa'))return false;
    this.repayDevelopment(bank,loan.remaining,loan);loan.remaining=0;loan.interest=0;loan.status='paid';loan.cancelled=true;return true;
  }
  householdFinance() {
    const city = this.city, banks = this.available();
    // Keep live records in Map order: withdrawals change their balances, and
    // standard deposits only add accounts for the current citizen. Rebuild on
    // every pass; custom banking methods retain the original live Map walk.
    const standardMethods=['withdraw','deposit','lend','lendMicrocredit'].every(name=>this[name]===CityBank.prototype[name]);
    const depositsByClient=standardMethods?new Map():null;
    if(depositsByClient)for(const deposit of this.deposits.values()){
      let rows=depositsByClient.get(deposit.clientId);
      if(!rows)depositsByClient.set(deposit.clientId,rows=[]);
      rows.push(deposit);
    }
    for (const c of city.citizens.filter(c => !c.playerManaged && !c.entity.destroyed && city.society.isAdult(c))) {
      const preferredBanks=banks.length>1?banks.slice().sort((a,b)=>city.relationships.businessPenalty(c,a)-city.relationships.businessPenalty(c,b)):banks;
      for (const deposit of depositsByClient?(depositsByClient.get(c.accountId)||[]):this.deposits.values()) if (deposit.clientId === c.accountId && deposit.balance > 0 && c.balance < this.policy.cashReserve) this.withdraw({id:deposit.bankId},c.accountId,Math.min(deposit.balance,this.policy.cashReserve-c.balance));
      if (!banks.length) continue;
      if (c.balance < city.welfare.policy.cashTarget && c.creditAllowed !== false) {
        const needed = city.welfare.policy.cashTarget - c.balance;
        for (const bank of preferredBanks) if ((c.jobId || c.businessIds.length) ? this.lend(bank,c.accountId,needed) : this.lendMicrocredit(bank,c.accountId,needed)) break;
      }
      const amount = Math.floor(Math.max(0,c.balance-this.policy.cashReserve)*(c.savingsRate ?? .2));
      if (amount > 0) this.deposit(preferredBanks[0],c.accountId,amount);
    }
  }
  daily() {
    const city = this.city;
    this.advanceRecoveryPlans();
    for (const loan of this.loans.filter(l => !['paid','written-off','foreclosed'].includes(l.status) && l.dueDay <= city.day)) {
      const protection=this.recoveryPlans().find(p=>p.loanId===loan.id&&['protection','under-review'].includes(p.status)&&city.minute<p.protectionUntil);
      if(protection){loan.dueDay=city.day+1;continue;}
      if((loan.purpose==='business'||loan.propertyDevelopment)&&loan.projectId){const project=city.development.projects.find(p=>p.id===loan.projectId);if(project && !project.cancelled && project.status!=='completed'){loan.dueDay=city.day+1;continue;}}
      if(loan.initialChain&&loan.operatingStartedAt==null){const project=city.development.projects.find(p=>p.id===loan.projectId);if(project?.status==='completed'){loan.operatingStartedAt=project.completedAt??city.minute;loan.dueDay=city.day+(loan.graceDays||14);continue;}}
      const bank = city.building(loan.bankId), client = city.accounts.get(loan.clientId);
      if (!bank || !client) continue;
      const interest = Math.ceil(loan.remaining*loan.rate); loan.interest += interest;
      // Preserve a basic subsistence reserve; arrears do not create currency.
      const due = Math.min(loan.dailyPayment+loan.interest,loan.remaining+loan.interest);
      const protectedCash=client.entity?.properties.citizen?city.welfare.subsistenceFloor(client):city.currency.price(1500);
      const payment = Math.min(Math.max(0,client.balance-protectedCash),due);
      if (payment && city.transfer(loan.clientId,bank.accountId,payment,'Parcela de empréstimo',{loanId:loan.id})) {
        const paidInterest = Math.min(payment,loan.interest);
        loan.interest -= paidInterest; loan.remaining -= payment-paidInterest; loan.paid += payment; city.recordBusinessRevenue(bank,paidInterest);this.repayDevelopment(bank,payment-paidInterest,loan);
      }
      if (payment >= due) city.reputation.observe(loan.clientId,'credit',1,'parcela paga no prazo',{loanId:loan.id,amount:payment});
      else city.reputation.observe(loan.clientId,'credit',-.75,'parcela incompleta ou em atraso',{loanId:loan.id,due,amount:payment});
      loan.missed = payment < due ? loan.missed+1 : 0;
      loan.status = loan.remaining+loan.interest === 0 ? 'paid' : loan.missed >= 3 ? 'arrears' : 'active';
      const recovery=this.recoveryPlans().find(p=>p.loanId===loan.id&&p.status==='active');
      if(recovery&&loan.status==='paid'){recovery.status='completed';recovery.completedAt=city.minute;}
      else if(recovery&&loan.missed>=14){recovery.status='failed';recovery.failedAt=city.minute;recovery.reason='A empresa deixou de cumprir o plano por 14 dias consecutivos.';recovery.cooldownUntil=city.minute+30*1440;loan.recoveryPlanId=null;loan.rate=recovery.originalTerms.rate;loan.installments=recovery.originalTerms.installments;loan.dailyPayment=recovery.originalTerms.dailyPayment;city.log(`O plano de recuperação de ${city.building(recovery.businessId)?.entity.properties.name||'uma empresa'} foi encerrado por novo inadimplemento.`,'credit',[recovery.ownerId],{kind:'business-recovery-failed',recoveryPlanId:recovery.id,loanId:loan.id});}
      if(loan.purpose==='mortgage'&&loan.missed>=7&&loan.remaining+loan.interest>0){
        const homes=(loan.collateralHomeIds||[loan.collateralHomeId]).map(id=>city.housing.homes.get(id)).filter(Boolean),units=homes.flatMap(home=>city.housing.units(home));
        for(const u of units){u.ownerId=bank.accountId;u.forSale=!u.tenantId;u.forRent=true;}
        const collateralValue=homes.reduce((sum,home)=>sum+city.housing.price(home),0),recovery=Math.min(loan.remaining+loan.interest,collateralValue),loss=Math.max(0,loan.remaining+loan.interest-recovery);bank.totalExpenses=(bank.totalExpenses||0)+loss;
        loan.remaining=0;loan.interest=0;loan.status='foreclosed';city.log(`O banco retomou ${homes.length?city.building(homes[0].buildingId)?.entity.properties.name||'o imóvel':'a garantia imobiliária'} após inadimplência prolongada.`, 'credit',[loan.clientId],{kind:'mortgage-foreclosure',loanId:loan.id,homeIds:loan.collateralHomeIds||[loan.collateralHomeId],recoveredValue:recovery,loss});
      }
      if (loan.status === 'paid') city.history.record('credit','Empréstimo quitado.',[loan.clientId,bank.accountId],{loanId:loan.id,amount:loan.paid});
      loan.dueDay = city.day+1;
    }
    for (const [key,deposit] of this.deposits) {
      const bank = city.building(deposit.bankId);
      if (!bank?.active || !deposit.balance) continue;
      const interest = Math.min(Math.floor(deposit.balance*this.policy.savingsRate),Math.max(0,bank.balance-bank.workers.length*bank.wage*480));
      if (interest > 0 && city.transfer(bank.accountId,key,interest,'Rendimento de poupança')) { deposit.interestEarned += interest; bank.totalExpenses += interest; }
    }
  }
  closeClient(c, heir) {
    const city=this.city;
    for (const [key,deposit] of this.deposits) if (deposit.clientId === c.accountId && deposit.balance) this.city.transfer(key,c.accountId,deposit.balance,'Resgate de poupança do espólio');
    for (const loan of this.loans.filter(l => l.clientId === c.accountId && !['paid','written-off'].includes(l.status))) {
      const bank = this.city.building(loan.bankId);
      const due = loan.remaining+loan.interest, amount = Math.min(c.balance,due);
      if (bank && amount && this.city.transfer(c.accountId,bank.accountId,amount,'Liquidação de dívida do espólio',{loanId:loan.id})) {
        const interest = Math.min(amount,loan.interest); loan.interest -= interest; loan.remaining -= amount-interest; city.recordBusinessRevenue(bank,interest);this.repayDevelopment(bank,amount-interest,loan);
      }
      loan.status = loan.remaining+loan.interest ? 'written-off' : 'paid';
      if (bank && loan.status === 'written-off') bank.totalExpenses += loan.remaining+loan.interest;
      this.city.history.record('credit','Encerramento do contrato por saída ou falecimento.',[c.accountId,bank?.accountId],{loanId:loan.id,unpaid:loan.remaining+loan.interest});
    }
  }
}
