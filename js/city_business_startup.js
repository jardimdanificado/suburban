const RETAIL_STARTUP_CAPITAL=Object.freeze({market:200000,greengrocer:75000,bakery:60000,restaurant:75000});

/** Opening capital depends on the activity, including firms in rented premises. */
export function businessStartupCapital(city,type){
 if(type==='cycle_shop')return Math.ceil(Object.keys(city.buildingTypes.cycle_shop.inputs).reduce((n,good)=>n+city.economy.goods[good].price,0)*3)+city.currency.price(100000);
 if(type==='boat_shop')return Math.ceil(['canoe','launch','ferry','cargo'].reduce((n,good)=>n+city.economy.goods[good].price,0))+city.currency.price(100000);
 if(type==='bicycle_rental')return Math.ceil(city.economy.goods.bicicleta.price*3)+city.currency.price(100000);
 const base=type==='bank'?200000:type==='research_institute'?100000:20000;
 return city.currency.price(Math.max(base,RETAIL_STARTUP_CAPITAL[type]||0));
}
