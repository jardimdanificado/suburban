import test from 'node:test';
import assert from 'node:assert/strict';
import { CityDesktop, CITY_WINDOWS } from '../js/city_desktop.js';
import { MapEditor } from '../js/map_editor.js';
import { ManagementCanvasUI } from '../js/management_ui.js';
import { UIPage } from '../js/city_ui_widgets.js';
import { setup } from './helpers/city.mjs';

function harness(width=1440) {
  const ctx=new Proxy({canvas:{width:0,height:0},getImageData:()=>({data:new Uint8ClampedArray(0)}),getTransform:()=>({transformPoint:point=>point})}, {get:(target,key)=>key in target?target[key]:key==='measureText'?s=>({width:String(s).length*7}):()=>{}});
  globalThis.window={innerWidth:width,innerHeight:900,devicePixelRatio:1,location:{search:''}};
  globalThis.document={createElement:()=>({style:{},value:'',setAttribute(){},addEventListener(){},append(){},remove(){},getContext:()=>ctx})};
  const city=setup({starter:true});
  const ui=new ManagementCanvasUI({style:{},clientWidth:width,clientHeight:900,getContext:()=>ctx});
  const desktop=new CityDesktop({city,root:{append(){}},select:entity=>desktop.setSelection(entity),camera(){}});
  const draw=()=>{ui.beginFrame();desktop.drawChrome(ui);desktop.draw(ui);};
  const click=label=>{draw();const tab=ui.regions.findLast(r=>r.label?.toLocaleLowerCase('pt-BR')===label.toLocaleLowerCase('pt-BR'));assert(tab,`Visible control: ${label}`);assert.equal(ui.hitTest(tab.x+tab.w/2,tab.y+tab.h/2),tab);ui.clickAt(tab.x+tab.w/2,tab.y+tab.h/2);};
  return {city,desktop,ui,draw,click};
}

test('visible tabs switch content in the same module window',()=>{
  const h=harness(),state=h.desktop.active,count=h.desktop.manager.windows.length;
  h.click('NECESSIDADES');
  assert.equal(state.view(),'needs');assert.equal(h.desktop.active,state);
  h.click('ATIVIDADE');assert.equal(state.view(),'activity');
  assert.equal(h.desktop.manager.windows.length,count);
});

test('generic tab icons are measured and forwarded to the shared canvas tab renderer',()=>{
  const calls=[],ui={width:400,ctx:{fillRect(){}},textWidth:text=>String(text).length*7,tab:(...args)=>calls.push(args)};
  const page=new UIPage(ui,0,0,400,0,300);
  page.links([{label:'Cidade',icon:'city',selected:true,click(){}}]);
  assert.equal(calls.length,1);assert.equal(calls[0][6].icon,'city');
  assert(calls[0][2]>=7*'Cidade'.length+40);
});

test('government sections and their subviews reuse the government window',()=>{
  const h=harness(),state=h.desktop.openDestination('government','elections',{politicsTab:'approval'}),count=h.desktop.manager.windows.length;
  h.click('DESDE A POSSE');assert.equal(state.approvalView,'changes');
  h.click('POLÍTICA');
  state.openPanel({politicsTab:'council'});assert.equal(state.politicsTab,'council');
  state.openPanel({councilView:'members'});assert.equal(state.councilView,'members');
  h.click('TESOURO');assert.equal(state.view(),'finance');assert.doesNotThrow(h.draw);
  assert.equal(h.desktop.openDestination('government','contracts'),state);
  assert.equal(state.view(),'contracts');assert.equal(h.desktop.manager.windows.length,count);
});

test('detaching preserves the current nested tab and gives it independent navigation',()=>{
  const h=harness(),source=h.desktop.openDestination('government','elections',{politicsTab:'approval',approvalView:'changes'});
  source.query='governo';source.search.value=source.query;source.scrolls['government:elections']=24;
  const count=h.desktop.manager.windows.length;h.click('Abrir aba atual em outra janela');
  const detached=h.desktop.active;
  assert.notEqual(detached,source);assert.equal(h.desktop.manager.windows.length,count+1);
  assert.equal(detached.politicsTab,'approval');assert.equal(detached.approvalView,'changes');assert.equal(detached.query,'governo');
  assert.equal(detached.scrolls['government:elections'],source.scrolls['government:elections']);
  detached.openPanel({approvalView:'promise'});
  assert.equal(detached.approvalView,'promise');assert.equal(source.approvalView,'changes');
  detached.filters.government='other';assert.notEqual(source.filters.government,'other');
  assert.equal(h.desktop.manager.windows.length,count+1);
});

test('citizen dossier tabs stay together and can be explicitly detached',()=>{
  const h=harness();h.desktop.setSelection(h.city.citizens[0].entity);
  const state=h.desktop.active,count=h.desktop.manager.windows.length;
  state.openPanel({detailTab:'skills'});assert.equal(h.desktop.active,state);
  assert.equal(h.desktop.manager.windows.length,count);
  const detached=state.openCurrentInWindow();assert.equal(detached.selected,state.selected);
  assert.equal(detached.detailTab,'skills');assert.equal(h.desktop.manager.windows.length,count+1);
  detached.openPanel({detailTab:'history'});assert.equal(state.detailTab,'skills');
});

test('detaching art commissions preserves the chosen narrative without sharing the form fields',()=>{
  const h=harness(),source=h.desktop.openDestination('city','arts');source.artworkNarrativeInput.value='invented';source.artworkEventInput.value='42';source.artworkPlacementInput.value='unit:10:0:0:0';source.artworkDraft.value='A história da praça';
  const detached=source.openCurrentInWindow();assert.equal(detached.artworkNarrativeInput.value,'invented');assert.equal(detached.artworkEventInput.value,'42');assert.equal(detached.artworkPlacementInput.value,'unit:10:0:0:0');assert.equal(detached.artworkDraft.value,'A história da praça');
  detached.artworkNarrativeInput.value='none';assert.equal(source.artworkNarrativeInput.value,'invented');assert.doesNotThrow(h.draw);
});

test('election notices and views share one window per election',()=>{
  const h=harness();h.city.politics.active={id:900,round:1};
  const state=h.desktop.openElection(900,'polls'),count=h.desktop.manager.windows.length;
  assert.equal(h.desktop.openElection(900,'count'),state);
  assert.equal(state.electionView,'count');assert.equal(h.desktop.manager.windows.length,count);
  state.openPanel({electionView:'results'});assert.equal(state.electionView,'results');
  assert.equal(h.desktop.manager.windows.length,count);
});

test('tabbed modules render within narrow windows',()=>{
  const h=harness(390);
  for(const [id] of CITY_WINDOWS){
    h.desktop.openModule(id);assert.doesNotThrow(h.draw);
    for(const r of h.ui.regions)assert(r.x>=0&&r.x+r.w<=390,`${id}: ${r.label}`);
  }
  h.desktop.openDestination('government','elections',{politicsTab:'approval'});assert.doesNotThrow(h.draw);
  for(const r of h.ui.regions)assert(r.x>=0&&r.x+r.w<=390,r.label);
});

test('toolbar buttons open and close modules directly while only utilities keep menus',()=>{
  const h=harness();h.draw();
  assert.deepEqual(h.desktop.menuGroups.map(g=>g.id),['tools','windows']);
  for(const [tab,label] of CITY_WINDOWS){
    const existing=h.desktop.manager.find(`module:${tab}`);
    h.click(label);assert.equal(h.desktop.menuOpen,false);
    if(existing)assert.equal(h.desktop.manager.find(existing.id),undefined);
    else{assert(h.desktop.manager.find(`module:${tab}`));h.click(label);assert.equal(h.desktop.manager.find(`module:${tab}`),undefined);}
  }
});

test('a toolbar button works on the first click while a dropdown is open',()=>{
  const h=harness();h.click('Ferramentas — menu');assert(h.desktop.menuOpen);
  const button=h.ui.regions.findLast(r=>r.label==='Cidadãos');assert(button);
  const x=button.x+button.w/2,y=button.y+button.h/2;
  assert.equal(h.desktop.pointerDown(x,y),false);h.desktop.pointerUp();
  h.ui.clickAt(x,y);assert.equal(h.desktop.menuOpen,false);
  assert(h.desktop.manager.find('module:people'));
});

test('remaining dropdowns still switch with keyboard navigation',()=>{
  const h=harness();h.click('Ferramentas — menu');
  assert(h.desktop.menuKey({code:'ArrowRight'}));assert.equal(h.desktop.menuId,'windows');
  assert(h.desktop.menuKey({code:'ArrowRight'}));assert.equal(h.desktop.menuId,'tools');
  assert(h.desktop.menuKey({code:'Escape'}));assert.equal(h.desktop.menuOpen,false);
});

test('reformed nested dossiers keep their independent forms and render every subject tab',()=>{
  const h=harness();
  const gov=h.desktop.openDestination('government','elections',{politicsTab:'approval'});
  for(const approvalView of ['summary','changes','promise','conditions','finance','method']){gov.approvalView=approvalView;assert.doesNotThrow(h.draw);}
  gov.showView('identity');for(const identityView of ['name','slogan','flag','history']){gov.identityView=identityView;assert.doesNotThrow(h.draw);}
  const party=h.desktop.openParty(h.city.politics.parties[0].id);
  for(const partyDossierView of ['identity','office','relations','finance','record','members']){party.partyDossierView=partyDossierView;assert.doesNotThrow(h.draw);}
  const c=h.city.citizens[0];h.desktop.setSelection(c.entity);const person=h.desktop.active;person.detailTab='wardrobe';
  for(const wardrobeView of ['pieces','preferences','history','brands']){person.wardrobeView=wardrobeView;assert.doesNotThrow(h.draw);}
  for(const [tab,view]of [['city','analysis'],['economy','analysis'],['market','analysis'],['production','analysis']]){h.desktop.openDestination(tab,view);assert.doesNotThrow(h.draw);}
});

test('justice records open in their own dossier and leave the directory selection intact',()=>{
  const h=harness(),state=h.desktop.openDestination('justice','cases');
  const dossier=state.openPanel({justiceCaseId:123});assert.equal(dossier.tab,'justice-case');assert.equal(dossier.justiceCaseId,123);assert.equal(state.tab,'justice');assert.equal(state.justiceCaseId,undefined);
  assert.equal(state.openPanel({justiceCaseId:123}),dossier);
});


test('map object selector stays visible across frames and hides outside the object tab',()=>{
  const h=harness(),editor=new MapEditor({world:h.city.world,entities:[],destroyEntity(){}});
  editor.registerPrefab('tree',{label:'Árvore',create(){}});
  editor.tab='OBJECTS';editor.prefabId='tree';
  const state=h.desktop.openTool('editor',editor),select=state.inputs[0];
  h.draw();assert.equal(select.hidden,false);assert.equal(select.value,'tree');
  const hiddenWrites=[],valueWrites=[];let hidden=select.hidden,value=select.value;
  Object.defineProperty(select,'hidden',{get:()=>hidden,set:next=>{hiddenWrites.push(next);hidden=next;}});
  Object.defineProperty(select,'value',{get:()=>value,set:next=>{valueWrites.push(next);value=next;}});
  h.draw();h.draw();
  assert.deepEqual(hiddenWrites,[]);assert.deepEqual(valueWrites,[]);
  editor.tab='TILES';h.draw();assert.equal(select.hidden,true);
  editor.tab='OBJECTS';h.draw();assert.equal(select.hidden,false);
  editor.scroll=100;h.desktop.manager.find('tool:editor').h=210;
  h.draw();assert.equal(select.hidden,true);
  editor.scroll=0;h.draw();assert.equal(select.hidden,false);
  h.desktop.close('tool:editor');assert.equal(select.hidden,true);assert.equal(editor.open,false);
});
