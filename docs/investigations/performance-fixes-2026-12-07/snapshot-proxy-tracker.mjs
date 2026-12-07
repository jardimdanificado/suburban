export function createTracker(){
 const rawToProxy=new WeakMap(),proxyToRaw=new WeakMap(),dirty=new Set(),wrappers=new WeakMap(),typedOwners=new WeakMap();
 let sets=0,reads=0;
 const raw=value=>proxyToRaw.get(value)||value;
 const immutable=(value,seen=new WeakSet())=>{if(proxyToRaw.has(value))return true;value=raw(value);if(!value||typeof value!=='object'||seen.has(value))return true;seen.add(value);if(!Object.isFrozen(value))return false;for(const k of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,k);if(d?.value&&typeof d.value==='object'&&!immutable(d.value,seen))return false;}return true;};
 const mark=value=>{dirty.add(wrap(value));sets++;};
 const method=(target,key,fn)=>{let cache=wrappers.get(target);if(!cache)wrappers.set(target,cache=new Map());if(!cache.has(key))cache.set(key,fn);return cache.get(key);};
 function wrap(value){
  if(!value||typeof value!=='object')return value;
  if(proxyToRaw.has(value))return value;
  if(Object.isFrozen(value)){
   if(!immutable(value))throw Error(`unsafe frozen mutable child: ${value.constructor?.name}`);
   return value;
  }
  let proxy=rawToProxy.get(value);if(proxy)return proxy;
  proxy=new Proxy(value,{
   get(target,key,receiver){
    reads++;
    if(key==='constructor')return target.constructor;
    if(target instanceof Map){
     if(key==='size')return target.size;
     if(key==='get')return method(target,key,k=>wrap(target.get(raw(k))));
     if(key==='has')return method(target,key,k=>target.has(raw(k)));
     if(key==='set')return method(target,key,(k,v)=>{k=raw(k);v=raw(v);if(!target.has(k)||target.get(k)!==v){target.set(k,v);mark(target);}return proxy;});
     if(key==='delete')return method(target,key,k=>{const done=target.delete(raw(k));if(done)mark(target);return done;});
     if(key==='clear')return method(target,key,()=>{if(target.size){target.clear();mark(target);}});
     if(key==='forEach')return method(target,key,(fn,thisArg)=>target.forEach((v,k)=>fn.call(thisArg,wrap(v),wrap(k),proxy)));
     if(key===Symbol.iterator||key==='entries')return method(target,key,function*(){for(const [k,v]of target)yield [wrap(k),wrap(v)];});
     if(key==='keys')return method(target,key,function*(){for(const k of target.keys())yield wrap(k);});
     if(key==='values')return method(target,key,function*(){for(const v of target.values())yield wrap(v);});
    }
    if(target instanceof Set){
     if(key==='size')return target.size;
     if(key==='has')return method(target,key,k=>target.has(raw(k)));
     if(key==='add')return method(target,key,k=>{k=raw(k);if(!target.has(k)){target.add(k);mark(target);}return proxy;});
     if(key==='delete')return method(target,key,k=>{const done=target.delete(raw(k));if(done)mark(target);return done;});
     if(key==='clear')return method(target,key,()=>{if(target.size){target.clear();mark(target);}});
     if(key==='forEach')return method(target,key,(fn,thisArg)=>target.forEach(v=>fn.call(thisArg,wrap(v),wrap(v),proxy)));
     if(key===Symbol.iterator||key==='keys'||key==='values')return method(target,key,function*(){for(const v of target)yield wrap(v);});
     if(key==='entries')return method(target,key,function*(){for(const v of target)yield [wrap(v),wrap(v)];});
    }
    if(ArrayBuffer.isView(target)){
     if(key==='buffer')throw Error('unsafe raw ArrayBuffer alias');
     const result=Reflect.get(target,key,target);
     if(typeof result==='function')return method(target,key,(...args)=>{
      const mutating=['set','fill','copyWithin','reverse','sort'].includes(key);if(mutating)mark(target);
      const result=Reflect.apply(target[key],target,args.map(raw));
      if(key==='subarray')throw Error('unsafe typed-array view alias');
      return result===target?proxy:wrap(result);
     });
     return result;
    }
    const result=Reflect.get(target,key,receiver),d=Object.getOwnPropertyDescriptor(target,key);
    if(d&&!d.configurable&&'value'in d&&!d.writable)return result;
    return wrap(result);
   },
   set(target,key,value){
    value=raw(value);const old=Reflect.get(target,key,proxy);const descriptor=Object.getOwnPropertyDescriptor(target,key);const done=descriptor?.set?(descriptor.set.call(proxy,value),true):Reflect.set(target,key,value,target);if(done&&!Object.is(old,value))mark(target);return done;
   },
   deleteProperty(target,key){const had=Reflect.has(target,key),done=Reflect.deleteProperty(target,key);if(done&&had)mark(target);return done;},
   defineProperty(target,key,descriptor){const done=Reflect.defineProperty(target,key,descriptor);if(done)mark(target);return done;},
   setPrototypeOf(target,proto){const done=Reflect.setPrototypeOf(target,proto);if(done)mark(target);return done;}
  });
  rawToProxy.set(value,proxy);proxyToRaw.set(proxy,value);return proxy;
 }
 return {wrap,raw,dirty,clear(){dirty.clear();sets=reads=0;},stats:()=>({sets,reads,dirty:dirty.size})};
}

export function materialize(value,tracker,seen=new Map()){
 value=tracker.raw(value);if(!value||typeof value!=='object')return value;if(seen.has(value))return seen.get(value);
 if(ArrayBuffer.isView(value)){const out=value.slice();seen.set(value,out);return out;}
 if(value instanceof ArrayBuffer)return value.slice(0);
 if(value instanceof Date)return new Date(value);
 if(value instanceof Map){const out=new Map();seen.set(value,out);for(const[k,v]of value)out.set(materialize(k,tracker,seen),materialize(v,tracker,seen));return out;}
 if(value instanceof Set){const out=new Set();seen.set(value,out);for(const v of value)out.add(materialize(v,tracker,seen));return out;}
 const out=Array.isArray(value)?[]:{};seen.set(value,out);for(const key of Object.keys(value))out[key]=materialize(value[key],tracker,seen);return out;
}
