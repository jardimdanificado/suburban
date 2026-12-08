// Small WebGL boundary for atlas lifecycle and contact-buffer assertions.
export function terrainTrackRenderer() {
  const targets=[],draws=[],clears=[];
  class Attribute {
    constructor(array,itemSize){this.array=array;this.itemSize=itemSize;}
    setUsage(){return this;}
    setX(i,x){this.array[i]=x;}
    setXY(i,...v){this.array.set(v,i*2);}
    setXYZW(i,...v){this.array.set(v,i*4);}
  }
  class Geometry {
    constructor(){this.attributes={};}
    setAttribute(k,v){this.attributes[k]=v;}
    getAttribute(k){return this.attributes[k];}
    setIndex(v){this.index=v;}
    dispose(){this.disposed=true;}
  }
  class Scene {constructor(){this.children=[];}add(o){this.children.push(o);}remove(o){this.children=this.children.filter(c=>c!==o);}}
  class Target {
    constructor(width,height,options){Object.assign(this,{width,height,options,texture:{},disposed:false});targets.push(this);}
    clone(){return new Target(this.width,this.height,{...this.options});}
    dispose(){this.disposed=true;}
  }
  class Vector {constructor(x=0,y=0){this.set(x,y);}set(x,y){Object.assign(this,{x,y});}}
  class Color {constructor(value=0){this.value=value;}clone(){return new Color(this.value);}}
  const THREE={Scene,Vector2:Vector,Color,Camera:class{},DataTexture:class{},WebGLRenderTarget:Target,
    ShaderMaterial:class{constructor(o){Object.assign(this,o);}},InstancedBufferGeometry:Geometry,
    Float32BufferAttribute:Attribute,InstancedBufferAttribute:Attribute,Mesh:class{constructor(geometry,material){Object.assign(this,{geometry,material});}},
    RGBAFormat:'RGBA',RedFormat:'R',NearestFilter:'nearest',DynamicDrawUsage:'dynamic',NoBlending:'none',CustomBlending:'custom',MaxEquation:'max',OneFactor:'one'};
  let target=null,color=new Color(0x123456),alpha=.7;
  const renderer={capabilities:{maxTextureSize:16384,isWebGL2:true},autoClear:true,shadowMap:{autoUpdate:true,needsUpdate:true},
    getRenderTarget:()=>target,setRenderTarget(v){target=v;},getClearColor:()=>color,getClearAlpha:()=>alpha,
    setClearColor(v,a){color=v instanceof Color?v:new Color(v);if(a!==undefined)alpha=a;},clear(){clears.push(target);},
    render(scene){const mesh=scene.children[0],count=mesh.geometry.instanceCount;
      draws.push({target,pass:mesh.material.uniforms.permanentPass?.value??'paint',blending:mesh.material.blending,count,
        attributes:Object.fromEntries(Object.entries(mesh.geometry.attributes).filter(([k])=>k!=='position').map(([k,v])=>[k,Array.from(v.array.slice(0,count*v.itemSize))]))});}};
  return {THREE,renderer,targets,draws,clears};
}
