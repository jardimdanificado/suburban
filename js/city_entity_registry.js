// The rendering registry owns active representations, not historical objects.
// A retired entity can still be reached through a citizen, case, property or
// shipment. Those owners keep its identity in checkpoints and graph deltas.
const registries = new WeakMap();
const lifecycles = new WeakMap();
const destroyedValue=Symbol('destroyed');
function readDestroyed(){return this[destroyedValue];}
function writeDestroyed(value){
  const previous=this[destroyedValue];this[destroyedValue]=value;
  notifyRegistries(this,value,previous);
}
function notifyRegistries(entity,value,previous){
  const lifecycle=lifecycles.get(entity);
  if(!lifecycle)return;
  for(const ref of lifecycle.registries){
    const owner=ref.deref();
    if(owner)owner.changed(entity,value,previous);else lifecycle.registries.delete(ref);
  }
}
const destroyedProperty={enumerable:true,configurable:true,get:readDestroyed,set:writeDestroyed};

// Install the shared accessor before decoding positions. Replacing an existing
// data field with a per-entity getter makes all coordinate reads more costly.
export function allocateWorkerEntity(){
  const entity={id:undefined};
  Object.defineProperty(entity,'destroyed',destroyedProperty);
  entity.x=0;entity.y=0;entity.properties=undefined;
  Object.defineProperty(entity,destroyedValue,{value:false,writable:true});
  return entity;
}

function watchEntity(entity,registry){
  let lifecycle=lifecycles.get(entity);
  if(!lifecycle){
    const descriptor=Object.getOwnPropertyDescriptor(entity,'destroyed');
    // Preserve accessors owned by another subsystem.
    if(descriptor?.get!==readDestroyed){
      if(descriptor&&(!descriptor.configurable||descriptor.get||descriptor.set))return false;
      let current=entity.destroyed;
      Object.defineProperty(entity,'destroyed',{
        enumerable:true,configurable:true,get:()=>current,
        set(value){const previous=current;current=value;notifyRegistries(entity,value,previous);},
      });
    }
    lifecycle={registries:new Set()};
    lifecycles.set(entity,lifecycle);
  }
  // Multiple encoders can share entities through distinct root arrays. Their
  // observers must coexist without keeping abandoned arrays alive.
  lifecycle.registries.add(new WeakRef(registry));
  return true;
}

export function bindEntityRegistry(entities,owner) {
  let registry = registries.get(entities);
  if (registry) {
    if(owner!==undefined&&registry.owner!==owner){registry.owner=owner;registry.reset();}
    return registry;
  }
  const known = new WeakSet(), retired = new Set(), unobservable=new Set();
  let present = new WeakSet();
  let scanned = 0;
  registry = {
    owner,
    revision: 0,
    add(entity) {
      present.add(entity);
      if (known.has(entity)) {
        if(entity.destroyed)retired.add(entity);
        if(!lifecycles.has(entity))unobservable.add(entity);
        return entity;
      }
      known.add(entity);
      registry.revision++;
      if(entity.destroyed)retired.add(entity);
      if(!watchEntity(entity,registry))unobservable.add(entity);
      return entity;
    },
    changed(entity,value,previous){
      if(!Object.is(previous,value))registry.revision++;
      if(value&&present.has(entity))retired.add(entity);
      else if(!value){
        retired.delete(entity);
        if(!present.has(entity)){present.add(entity);entities.push(entity);}
      }
    },
    reset() {
      // A read mirror can later become authoritative again after worker
      // fallback. Array replacement by apply must reset the append cursor.
      present=new WeakSet();retired.clear();unobservable.clear();scanned=0;
      for(;scanned<entities.length;scanned++)registry.add(entities[scanned]);
      registry.revision++;
    },
    flush() {
      if(scanned>entities.length)registry.reset();
      for (; scanned < entities.length; scanned++) registry.add(entities[scanned]);
      // Service queues may already own the descriptor when a running local
      // city is first attached. Reconcile only those foreign properties until
      // their owner restores ordinary data; never overwrite its callbacks.
      for(const entity of unobservable){
        if(entity.destroyed)registry.changed(entity,entity.destroyed,false);
        if(watchEntity(entity,registry)||entity.destroyed)unobservable.delete(entity);
      }
      if (!retired.size) return;
      let write = 0;
      for (const entity of entities) {
        if (!retired.has(entity)) entities[write++] = entity;
        else {present.delete(entity);unobservable.delete(entity);}
      }
      entities.length = scanned = write;
      retired.clear();
    },
  };
  registries.set(entities, registry);
  registry.flush();
  return registry;
}

export function resetEntityRegistry(entities) { registries.get(entities)?.reset(); }
