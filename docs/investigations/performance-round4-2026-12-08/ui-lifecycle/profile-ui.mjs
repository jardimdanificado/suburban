import {readFileSync,writeFileSync} from 'node:fs';
import {CityStateGraph,bindCityState} from '../../../../js/city_state.js';
import {CityDesktop} from '../../../../js/city_desktop.js';
import {CityFavorites} from '../../../../js/city_favorites.js';
import {ManagementCanvasUI} from '../../../../js/management_ui.js';

const noop=()=>{},width=1440,height=900;
const ctx=new Proxy({}, {get:(target,key)=>key in target?target[key]:key==='getTransform'||key==='getImageData'?undefined:key==='measureText'?s=>({width:String(s).length*7}):key==='createImageData'?(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}):key==='createLinearGradient'||key==='createRadialGradient'?()=>({addColorStop:noop}):noop});
globalThis.window={innerWidth:width,innerHeight:height,devicePixelRatio:1,matchMedia:()=>({matches:false})};
globalThis.document={activeElement:null,createElement:tag=>({tagName:tag,style:{},value:'',handlers:{},hidden:false,setAttribute:noop,addEventListener(k,v){this.handlers[k]=v;},append:noop,remove:noop,focus:noop,getContext:()=>ctx})};
const packet=JSON.parse(readFileSync('/tmp/suburban-developed-512/developed-state.json'));
for(const node of packet.nodes)if(node.kind==='Uint8Array'&&!Array.isArray(node.data))node.data=Object.values(node.data);
const state=new CityStateGraph().apply(packet),city=state.city;bindCityState(city);
const canvas={style:{},clientWidth:width,clientHeight:height,getContext:()=>ctx};
const ui=new ManagementCanvasUI(canvas),desktop=new CityDesktop({city,root:{append:noop},select:noop,camera:noop,initialModule:null,notifications:false});
desktop.favorites=new CityFavorites({city,desktop});desktop.manager.viewport(width,height);
const candidates=[
 ['city','overview'],['city','needs'],['city','analysis'],['city','services'],['city','nature'],['city','fauna'],
 ['government','overview'],['government','finance'],['government','elections'],['people','overview'],['buildings','overview'],
 ['economy','overview'],['economy','vacancies'],['economy','analysis'],
 ...['overview','shares','people','companies','locations','goods','sales','analysis'].map(view=>['market',view]),
 ...['stocks','demand','flow','analysis'].map(view=>['production',view]),
 ['urban-art','overview'],['justice','overview'],['safety','overview'],['custody','overview'],['forensics','overview'],['sanitation','facilities'],
 ['log','overview'],['custom-history','overview'],['map','overview']
];
const rows=[];
for(const [tab,view]of candidates){
 desktop.closeAll(true);const panel=desktop.openModule(tab);panel.views[tab]=view;
 const draw=()=>{ui.beginFrame(-1,-1);desktop.drawChrome(ui,{paused:false,speed:1});desktop.draw(ui);desktop.favorites.refresh();};
 try{
  for(let i=0;i<3;i++)draw();
  const cpuAt=process.threadCpuUsage(),start=performance.now(),times=[];
  for(let i=0;i<16;i++){const at=performance.now();draw();times.push(performance.now()-at);}
  const cpu=process.threadCpuUsage(cpuAt);
  rows.push({tab,view,threadCpuMeanMs:(cpu.user+cpu.system)/1000/16,wallMeanMs:(performance.now()-start)/16,maxMs:Math.max(...times),regions:ui.regions.length,times});
 }catch(error){rows.push({tab,view,error:error.stack});}
}
const result={node:process.version,minute:city.minute,people:city.citizens.length,scope:'Actual desktop/UI, fixed real developed state; Canvas and DOM writes are stubs, no simulation or renderer. CPU model cost only, not browser draw/FPS.',rows};
writeFileSync(process.argv[2]||'/tmp/suburban-ui-profile.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,rows:rows.sort((a,b)=>(b.threadCpuMeanMs||0)-(a.threadCpuMeanMs||0)).map(({times,...row})=>row)}));
