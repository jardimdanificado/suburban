import {pathToFileURL} from 'node:url';
const root=process.argv[2]||process.cwd();
const THREE=await import(pathToFileURL(process.env.SUBURBAN_BENCH_THREE||(()=>{throw Error('Set SUBURBAN_BENCH_THREE to a local Three.js 0.160.0 module');})()));
const {syncCampaignDecorations}=await import(pathToFileURL(root+'/js/city_campaign_renderer.js'));
const noop=()=>{};
globalThis.document={createElement(){const canvas={width:0,height:0};const context=new Proxy({canvas,font:'16px sans-serif',measureText:s=>({width:s.length*8}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get(t,p){return p in t?t[p]:noop;}});canvas.getContext=()=>context;return canvas;}};
const gpu={target:null,autoClear:true,toneMapping:0,toneMappingExposure:1,shadowMap:{},renders:0,readbacks:0,
getRenderTarget(){return this.target;},getActiveCubeFace(){return 0;},getActiveMipmapLevel(){return 0;},getViewport(v){return v.set(0,0,800,600);},getScissor(v){return v.set(0,0,800,600);},getScissorTest(){return false;},setRenderTarget(t){this.target=t;},setViewport:noop,setScissor:noop,setScissorTest:noop,render(){this.renders++;},readRenderTargetPixels(){this.readbacks++;}};
const models={ready:true,outfits:new Map([['idle:0:camisa estampada',{body:new THREE.BoxGeometry(.2,1,.2),clothes:new THREE.BoxGeometry(.3,.5,.2)}]]),headwear:new Map(),artworkPrintMaterial(){return{map:null};}};
const d={id:1,kind:'banner',height:0,candidateId:1,candidatePose:{clip:'idle',frame:0},candidateName:'Candidate',candidateAppearance:{id:1,bodyHeightCm:170,bodyWeightKg:70},partyId:1,partyNumber:1,flag:{background:'#000000',foreground:'#ffffff'}};
const e={id:1,x:10,y:10,properties:{campaignDecoration:d}},renderer={renderer:gpu,cityCitizenModels:models,scene:new THREE.Scene(),cityDevelopment:{city:{society:{citizen:()=>null}}},renderedMinTx:0,renderedMaxTx:20,renderedMinTy:0,renderedMaxTy:20};
const rows=[];function run(label,min,max){renderer.renderedMinTx=min;renderer.renderedMaxTx=max;syncCampaignDecorations(renderer,THREE,[e],{});rows.push({label,readbacks:gpu.readbacks,cache:renderer.campaignPortraits?.size||0,existingMesh:renderer.campaignMeshes.size});}
run('first visible',0,20);run('same view',0,20);run('camera away',50,70);run('camera returned',0,20);run('away again',50,70);run('returned again',0,20);
console.log(JSON.stringify({rows,description:'Real renderer control flow and Three.js geometry, mocked GPU boundary; no GPU timing measured.'}));
