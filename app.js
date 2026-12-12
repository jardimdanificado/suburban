import {drawMayorPlots} from './js/city_mayor_play.js';
import {bindEntityRegistry,resetEntityRegistry} from './js/city_entity_registry.js';
import {CharacterGameUI} from './js/character_game_ui.js';
import {playing,controlledCitizen,movementVector} from './js/character_game.js';
import { FreeCameraTouchControls } from './js/free_camera_touch_controls.js';
import {CityFavorites} from './js/city_favorites.js?v=custom-history-limit-1';
import { CitySimulationBridge } from './js/city_sim_bridge.js?v=motion-idle-work-1';
import { resolveWorldSettings, DEFAULT_SETTLEMENT_PRESET, DEFAULT_ARCHITECTURE_REGION, ARCHITECTURE_REGION_OPTIONS, WORLD_PRESETS } from './js/world_settings.js';
import { CitySimulation, BUILDING_TYPES } from "./js/city_simulation.js?v=pathcache-fix-1";
import { CityDesktop } from "./js/city_desktop.js?v=game-approach-camera-9";
import { World } from "./js/world.js";
import { RCT3DRenderer } from "./js/renderer_3d.js?v=stairs-height-1";
import { Tactical2DRenderer } from "./js/tactical_2d_renderer.js";
import { setActiveEntities } from "./js/engine.js";
import { ManagementCanvasUI } from "./js/management_ui.js";
import { MapEditor } from "./js/map_editor.js?v=map-editor-prefabs-1";
import { SimulationTime, FF_SPEED, FF_LOD_SPEED, FF2_SPEED } from "./js/simulation_time.js?v=shared-clock-1";
import { OptionsPanel } from "./js/options.js?v=music-1";
import { MusicPlayer } from "./js/music.js";
import { SpatialAudio } from "./js/spatial_audio.js?v=audio-1";
import { MainMenu, SUBURBAN_PRESETS } from "./js/main_menu.js";
import { WorldNetClient, WorldNetCoordinator } from './js/world_net.js?v=world-net-1';
import { StartupLoading } from './js/startup_loading.js';
import { aquecerCatalogos } from './js/vocabulario.js';
import { openCreatureInfoEntityId } from './js/selection_outline.js';

const root = document.querySelector("#experience");
const canvasUI = document.querySelector("#canvas-ui");
const container3D = document.querySelector("#container-3d");
const renderer3D = new RCT3DRenderer(container3D);
const renderer2D = new Tactical2DRenderer(container3D);
const startupLoading = new StartupLoading({root});
let booted = false;
// Top-level awaits pause module evaluation. Swallow input until boot finishes,
// so handlers below cannot touch bindings still in the temporal dead zone.
for (const type of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','contextmenu','wheel','keydown','keyup','blur']) {
  window.addEventListener(type, event => {
    if (startupLoading.closed || event.target === startupLoading.canvas) return;
    event.stopImmediatePropagation();
    if (type !== 'pointermove' && type !== 'keyup') event.preventDefault();
  }, { capture: true, passive: false });
}
let gameCameraCitizenId=null;
let gameCameraLocked=true;
let gameIndoorCamera=null;
const urlParams = new URLSearchParams(window.location.search);
const worldSettings = resolveWorldSettings(urlParams);
worldSettings.settlementPreset = urlParams.get('settlement') || DEFAULT_SETTLEMENT_PRESET;
startupLoading.stage('Gerando terreno…', 0.1);
await startupLoading.paint();
const world = new World(worldSettings.presetId, worldSettings.seed, worldSettings.size);
world.preset = worldSettings.preset;
world.architectureRegion = worldSettings.architectureRegion;
const entities = [];
const entityRegistry=bindEntityRegistry(entities);
const legacyUI = new ManagementCanvasUI(canvasUI);
export const time = new SimulationTime();
// Identidade estável deste mundo no servidor: gerada por seed e guardada no
// navegador, para que reconexões retenham o mesmo cityId (e o ledger do
// servidor reconcilie transferências). Saves diferentes no mesmo navegador
// ganham identificadores diferentes; a MESMA cidade aberta em duas abas
// compartilha o identificador e é rejeitada pelo servidor de propósito
// (simular o mesmo mundo duas vezes corromperia o estado).
let worldNetCityId = null;
const worldIdKey = `suburban-world-id:${worldSettings.seed}`;
try { worldNetCityId = window.localStorage?.getItem(worldIdKey) || null; } catch {}
if (!worldNetCityId || !/^world-[0-9a-z]{4,12}$/.test(worldNetCityId)) {
  worldNetCityId = `world-${Math.random().toString(36).slice(2, 10)}`;
  try { window.localStorage?.setItem(worldIdKey, worldNetCityId); } catch {}
}
export const worldNetId = worldNetCityId;
// Mundo online: cada cliente conecta seu mundo single-player a um servidor e
// as cidades conectadas abrem rotas de comércio e migração entre si.
export const worldNetCoordinator = new WorldNetCoordinator({
  cityId: worldNetCityId,
  cityGetter: () => ({ city, world }),
  notice: message => { if (message) cityUI.notice = message; },
});
export const worldNet = new WorldNetClient({
  url: 'ws://localhost:8787', cityId: worldNetCityId, name: null, coordinator: worldNetCoordinator,
  notice: message => { if (message) cityUI.notice = message; },
});
worldNetCoordinator.client = worldNet;
renderer3D.worldCoordinator = worldNetCoordinator;
let optionStorage = null;
try { optionStorage = window.localStorage; } catch {}
const music = new MusicPlayer({ skyOnly: true });
export const options = new OptionsPanel({ renderer: renderer3D, time, step: stepSimulation, storage: optionStorage, music });
music.start();
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, () => music.start(), { capture: true });
}
export const editor = new MapEditor({ world, entities, destroyEntity });
// Title-screen cinematic subjects: outdoor people, live animals and nests.
function cinematicSubjects(kind) {
  if (!city) return [];
  if (kind === 'citizen') {
    return city.citizens
      .filter(c => c && !c.dead && c.entity && !c.entity.destroyed && !c.indoorLocation)
      .map(c => ({ entity: c.entity, citizen: c, x: c.entity.x, y: c.entity.y }));
  }
  if (kind === 'animal') {
    return [...(city.fauna?.animals?.values() || [])]
      .filter(a => a && !a.dead && a.entity && !a.entity.destroyed)
      .map(a => ({ entity: a.entity, animal: a, x: a.entity.x, y: a.entity.y }));
  }
  if (kind === 'nest') {
    return [...(city.fauna?.nests?.values() || [])]
      .filter(n => n && n.entity && !n.entity.destroyed)
      .map(n => ({ entity: n.entity, x: n.x, y: n.y }));
  }
  return [];
}
export const mainMenu = new MainMenu({
  world,
  worldSettings,
  options,
  renderer: renderer3D,
  time,
  getCinematicSubjects: cinematicSubjects,
  onOpen: () => {
    music.setSkyFactor(1);
    music.start({ immediate: true });
  },
  onStartGame: () => startOrResumeGame(),
  onPlayGame: () => gameUI.choose(),
  onMayorGame: () => {startOrResumeGame();cityUI.openModule('mayor');},
  onEndGame: () => {
    if(playing(city))gameUI.act('simulation');
    if(city.mayorCampaign?.mode==='play')city.mayorAction('observe');
    cityUI.closeAll(true);
  },
  onStartNewCity: (params) => startNewCity(params),
  onOpenNewGame: () => {
    if (typeof cityUI !== 'undefined') {
      cityUI.hidden = false;
      cityUI.element.hidden = false;
      cityUI.openNewGame();
    }
  },
  onOpenOptions: () => {
    if (typeof cityUI !== 'undefined') {
      cityUI.hidden = false;
      cityUI.element.hidden = false;
      cityUI.openTool('options', options);
    }
  }
});
const autoStart = urlParams.has('autostart') || urlParams.has('skipmenu');
if (autoStart) mainMenu.close(); else mainMenu.open();

export function openMainMenu() {
  mainMenu.open();
}

export function startOrResumeGame() {
  mainMenu.close();
  if (typeof cityUI !== 'undefined') {
    cityUI.hidden = false;
    cityUI.element.hidden = false;
    if (cityUI.manager.windows.length === 0) {
      cityUI.openModule('city');
    }
  }
}
world.onTileChange = (x, y) => {
  renderer3D.invalidateTerrainAt(x, y);
  renderer3D.forceStaticInstanceUpdate();
  renderer2D.invalidateTerrainAt(x, y);
};
let nextId = 1;
let simulationBridge = null;
let previousFrame = performance.now();
let lastRenderedAt = previousFrame;
let lastUiDrawnAt = previousFrame;
let mobileAvgFrameMs = 16;
let mobileSlowFrames = 0;
let mobileFastFrames = 0;
let lastUiPointerX = -1, lastUiPointerY = -1, lastUiRev = '';
// Opt-in diagnostics, readable without exposing mutable simulation objects to the browser.
const profiling = new URLSearchParams(window.location.search).has('profile');
const profileCitizenDetails = profiling && urlParams.get('profileCitizenDetails') === '1';
const PROFILER_STALL_THRESHOLD_MS=500;
let lastProfilerStallLogAt=0;
let lastLoggedWorkerPeakMs=0;
const frameMetrics = { started: performance.now(), count: 0, simulation: 0, index: 0, scene: 0, ui: 0, cpu: 0, max: 0, terrain:0, city:0, renderEntities:0, entityLoop:0, entityRest:0, citizenClass:0, citizenSurface:0, citizenBody:0, webgl:0 };
const performanceOutput=profiling?document.createElement('output'):null;
const performanceToggle=profiling?document.createElement('button'):null;
if(performanceOutput&&performanceToggle){
  performanceOutput.id='performance-stats';
  Object.assign(performanceOutput.style,{position:'fixed',right:'8px',bottom:'38px',width:'min(560px, calc(100vw - 16px))',maxHeight:'min(72vh, calc(100dvh - 46px))',boxSizing:'border-box',overflow:'auto',overscrollBehavior:'contain',padding:'8px',font:'clamp(9px, 1.4vw, 12px) monospace',lineHeight:'1.35',color:'#fff',background:'#17221de6',zIndex:'9999',pointerEvents:'auto',whiteSpace:'pre-wrap',overflowWrap:'anywhere'});
  performanceToggle.type='button';performanceToggle.textContent='Ocultar profiler';performanceToggle.setAttribute('aria-controls',performanceOutput.id);performanceToggle.setAttribute('aria-expanded','true');
  Object.assign(performanceToggle.style,{position:'fixed',right:'8px',bottom:'8px',zIndex:'10000',padding:'4px 8px',border:'1px solid #eee4c8',borderTopColor:'#746950',borderLeftColor:'#746950',borderRadius:'0',background:'#c6b99a',color:'#242014',font:'11px Tahoma, Verdana, sans-serif',cursor:'pointer',pointerEvents:'auto'});
  performanceToggle.addEventListener('click',()=>{performanceOutput.hidden=!performanceOutput.hidden;performanceToggle.textContent=performanceOutput.hidden?'Mostrar profiler':'Ocultar profiler';performanceToggle.setAttribute('aria-expanded',String(!performanceOutput.hidden));});
  for(const control of [performanceOutput,performanceToggle]){
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','contextmenu'])control.addEventListener(type,event=>event.stopPropagation());
    control.addEventListener('wheel',event=>event.stopPropagation(),{passive:true});
  }
  root.append(performanceOutput,performanceToggle);
}
function formatPerformanceLines(value,prefix=''){
  const lines=[];
  for(const [key,item]of Object.entries(value||{})){
    const label=prefix?`${prefix}.${key}`:key;
    if(item&&typeof item==='object'&&!Array.isArray(item))lines.push(...formatPerformanceLines(item,label));
    else lines.push(`${label}: ${item===null?'n/d':typeof item==='number'?Number(item.toFixed(2)):String(item)}`);
  }
  return lines;
}

function profileCityMeshes(groups){
  let visibleBuildings=0,meshObjects=0,triangles=0,cellTriangles=0,cellDraws=0;
  const meshTriangles=mesh=>Math.floor((mesh.geometry?.index?.count??mesh.geometry?.attributes?.position?.count??0)/3)*(mesh.isInstancedMesh?mesh.count:1);
  const componentStats=root=>{let draws=0,faces=0;if(root?.visible)root.traverse(object=>{if(!object.isMesh||!object.visible)return;for(let parent=object.parent;parent&&parent!==root;parent=parent.parent)if(!parent.visible)return;draws++;faces+=meshTriangles(object);});return {draws,triangles:faces};};
  const components={doorFrames:{draws:0,triangles:0},exteriorDoorFrames:{draws:0,triangles:0},facade:{draws:0,triangles:0,materialKinds:{}},floors:{draws:0,triangles:0},ceilings:{draws:0,triangles:0},roof:{draws:0,triangles:0},supports:{draws:0,triangles:0},slab:{draws:0,triangles:0},stairs:{draws:0,triangles:0}};
  for(const group of groups?.values?.()||[]){
    if(!group.visible)continue;
    visibleBuildings++;
    for(const mesh of group.userData.cellMeshes||[]){cellTriangles+=meshTriangles(mesh);cellDraws++;}
    for(const key of Object.keys(components)){
      const target=key==='floors'?group.userData.interiorFloors:key==='ceilings'?group.userData.interiorCeilings:group.userData[key];
      if(key==='ceilings'&&target===group.userData.interiorFloors)continue;
      const stats=componentStats(target);components[key].draws+=stats.draws;components[key].triangles+=stats.triangles;
      if(key==='facade'&&target)target.traverse(object=>{if(!object.isMesh||!object.visible)return;const material=object.material,kind=[material?.type||'unknown',material?.map?'map':'plain',material?.vertexColors?'vertex':'solid',material?.side===2?'double':'front',object.isInstancedMesh?'instanced':'mesh'].join(':');components.facade.materialKinds[kind]=(components.facade.materialKinds[kind]||0)+1;});
    }
    group.traverse(object=>{
      if(!object.isMesh||!object.visible) return;
      let parent=object.parent;
      while(parent&&parent!==group){if(!parent.visible)return;parent=parent.parent;}
      const geometry=object.geometry,index=geometry?.index,position=geometry?.attributes?.position;
      let count=index?.count??position?.count??0;
      const drawRange=geometry?.drawRange;
      if(drawRange&&Number.isFinite(drawRange.count))count=Math.min(count,drawRange.count);
      const instances=object.isInstancedMesh?object.count:1;
      meshObjects++;
      triangles+=Math.floor(count/3)*instances;
    });
  }
  return {visibleBuildings,meshObjects,triangles,cellDraws,cellTriangles,components};
}

function profileWorkerMetrics(metrics){
  if(!metrics)return null;
  const {lastUpdateMs,maxUpdateMs,maxUpdateMinute,maxUpdateProfile,averageUpdateMs,maxSnapshotMs,maxSnapshotMinute,encodeMs,applyMs,motionApplyMs,maxMotionApplyMs,motionPackets,changedNodes,newEvents}=metrics;
  return {lastUpdateMs,maxUpdateMs,maxUpdateMinute,maxUpdateProfile,averageUpdateMs,maxSnapshotMs,maxSnapshotMinute,encodeMs,applyMs,motionApplyMs,maxMotionApplyMs,motionPackets,changedNodes,newEvents};
}


let selected = null;
let renderMode = options.values?.renderMode === '2d' ? '2d' : '3d';
const activeRenderer = () => (renderMode === '2d' ? renderer2D : renderer3D);
function setRenderMode(mode) {
  const next = mode === '2d' ? '2d' : '3d';
  if (next === renderMode) return;
  const prev = activeRenderer();
  const x = prev.getCameraX(), y = prev.getCameraY(), zoom = prev.getCameraZoom();
  renderMode = next;
  if (options.values) { options.values.renderMode = next; options.save?.(); }
  const cur = activeRenderer();
  cur.setCamera(x, y, zoom);
  if (renderer3D.domElement) renderer3D.domElement.hidden = next === '2d';
  renderer2D.domElement.hidden = next !== '2d';
  lastSize = { width: 0, height: 0, dpr: 0 };
  resize();
}
if (renderer3D.domElement) renderer3D.domElement.hidden = renderMode === '2d';
renderer2D.domElement.hidden = renderMode !== '2d';
let dragging = false;
let cameraLookDrag = false;
let pointerDown = null;
let rightClickConsumed = false;
let lastPointer = null;
const touchPointers = new Map();
const freeCameraKeys = new Set();
const freeCameraTouch = new FreeCameraTouchControls(root);
let pinchGesture = null;
let mousePosition = { x: -1, y: -1 };
let pointerOnUI = false;
let editingGesture = false;
let lastSize = { width: 0, height: 0, dpr: 0 };
let longPressTimer = null;
let longPressState = null;
let longPressConsumed = false;
let scrollInertia = null;

function tapThreshold(event) { return event?.pointerType === 'touch' ? 11 : 6; }
function clearLongPress() {
  if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
  longPressState = null;
}
function cancelScrollInertia() { scrollInertia = null; }
function startLongPress(event, x, y) {
  clearLongPress();
  longPressConsumed = false;
  if (event.pointerType !== 'touch' || touchPointers.size > 1) return;
  longPressState = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, x, y };
  longPressTimer = setTimeout(() => {
    const lp = longPressState;
    longPressTimer = null;
    if (!lp) return;
    let handled = false;
    if (gameUI.active) {
      if (pointerOnUI) handled = gameUI.desktop.rightClick(lp.x, lp.y) || gameUI.desktop.showTouchTooltip(lp.x, lp.y);
      else if (playing(city)) {
        gameUI.openWorldMenu(renderer3D.getEntityAtScreen(lp.clientX, lp.clientY, entities, world), mapTileAt(lp.x, lp.y), lp.x, lp.y, { unitId: renderer3D.selectedCityUnitId });
        handled = true;
      }
    } else if (!mainMenu.isActive() && cityUI.visible) {
      handled = cityUI.rightClick(lp.x, lp.y) || cityUI.showTouchTooltip(lp.x, lp.y);
    }
    if (handled) {
      longPressConsumed = true;
      cityUI.pointerUp();
      gameUI.desktop.pointerUp();
      dragging = editingGesture = cameraLookDrag = false;
    }
  }, 420);
}

export function createEntity({ x = 0, y = 0, properties = {}, ...data }) {
  entityRegistry.flush();
  const entity = { id: nextId++, x, y, destroyed: false, ...data, properties };
  entities.push(entity);entityRegistry.add(entity);
  renderer3D.forceStaticInstanceUpdate();
  return entity;
}

export function destroyEntity(entity) {
  if (simulationBridge?.active && entity) { simulationBridge.command('destroy', [entity]); return; }
  if (entity) {
    entity.destroyed = true;
    if (selected === entity) selected = null;
    renderer3D.forceStaticInstanceUpdate();
  }
}

/** Define the rules and state transitions for this experience. */
export function update(dt, _api) { city.update(dt); }

/** Draw additional experience-specific UI after the framework HUD. */
export function renderUI(ui, _api) {
  if(gameUI.active){cityUI.element.hidden=true;cityUI.tooltipElement.hidden=true;gameUI.draw(ui);return;}
  cityUI.draw(ui);
  favorites.refresh();
  if(!mainMenu.isActive()&&!favorites.historyWindowCreated){
    const state=cityUI.openModule('custom-history'),window=cityUI.manager.find(state.windowId);
    favorites.historyWindowCreated=true;window.w=370;window.h=250;window.x=8;window.y=Math.max(cityUI.manager.top+4,cityUI.manager.height-window.h-34);cityUI.manager.constrain(window);
  }
}

const api = {
  world,
  entities,
  ui: legacyUI,
  editor,
  time,
  options,
  step: stepSimulation,
  createEntity,
  destroyEntity,
  get selectedEntity() { return selected; },
  get renderer() { return renderer3D; },
};

function togglePause() {
  time.setPaused(!time.paused);
}

function advanceSimulation(dt) {
  city.mayorPauseForCouncilBills=options.values.pauseForCouncilBills===true;
  city.fastForward = time.speed >= FF_LOD_SPEED;
  city.fastForward2 = time.speed >= FF2_SPEED;
  city.detailedInteriorBuildingId=renderer3D.cityInteriorView?.buildingId??null;
  update(dt, api);
}

function stepSimulation() {
  if (simulationBridge?.active) return simulationBridge.step();
  return time.step(advanceSimulation);
}

function toggleOptions() {
  (gameUI.active?gameUI.desktop:cityUI).toggleTool('options',options);
  editor.endStroke();
  editingGesture = dragging = false;
  pointerDown = lastPointer = null;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssWidth = root.clientWidth || window.innerWidth;
  const cssHeight = root.clientHeight || window.innerHeight;
  if (lastSize.width === cssWidth && lastSize.height === cssHeight && lastSize.dpr === dpr) return;
  lastSize = { width: cssWidth, height: cssHeight, dpr };
  legacyUI.resize();
  renderer3D.resize(cssWidth, cssHeight);
  renderer2D.resize(cssWidth, cssHeight);
}

function mapTileAt(x, y) { return activeRenderer().getTileAtScreen(x, y, world); }

function midpoint(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
function pointerDistance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function moveCameraByPointer(dx,dy,zoom){
  if (renderMode === '2d') {
    const scale = renderer2D.pixelsPerTile();
    renderer2D.setCamera(renderer2D.getCameraX() - dx / scale, renderer2D.getCameraY() - dy / scale);
    return;
  }
  const factor=56/(zoom*Math.max(100,root.clientHeight));
  const yaw=renderer3D.fixedRotationY,sin=Math.sin(yaw),cos=Math.cos(yaw),vertical=1/Math.sin(renderer3D.isometricAngleX);
  renderer3D.setCamera(renderer3D.getCameraX()-(dx*cos+dy*sin*vertical)*factor,renderer3D.getCameraY()-(-dx*sin+dy*cos*vertical)*factor,zoom);
}
function updateFreeCameraMovement(dt){
  const active=!mainMenu.isActive()&&renderer3D.isFirstPersonActive()&&renderer3D.fpEntityId==null;
  freeCameraTouch.update(active, cityUI);
  if(!active){freeCameraKeys.clear();return;}
  const held=code=>freeCameraKeys.has(code)||freeCameraTouch.has(code);
  let x=Number(held('KeyD'))-Number(held('KeyA'));
  let y=Number(held('KeyE'))-Number(held('KeyQ'));
  let z=Number(held('KeyW'))-Number(held('KeyS'));
  const length=Math.hypot(x,y,z);if(!length)return;
  const fast=held('ShiftLeft')||held('ShiftRight');
  const slow=freeCameraTouch.slow;
  renderer3D.moveFreeCamera(x/length,y/length,z/length,12*Math.min(dt,.05)*(fast ? 3 : slow ? .25 : 1));
}

function configureGameCameraLock(){
  const c=controlledCitizen(city);if(!c)return;
  if(renderer3D.isThirdPersonActive()){
    const location=c.indoorLocation,point=location?.position,b=location&&city.building(location.buildingId),surface=b?.terrain?.base??renderer3D.getSurfaceElevation(world.map,c.entity.x,c.entity.y);
    renderer3D.thirdPersonFreeTarget=gameCameraLocked?null:{x:point?.x??c.entity.x,y:surface+(point?.z||0)+.65,z:point?.y??c.entity.y};
  }else renderer3D.setFollowCharacter(gameCameraLocked?c.entity.id:null);
}
function updateGameInteriorCamera(c){
  if(c.indoorLocation){
    if(renderer3D.isThirdPersonActive()){
      gameIndoorCamera={yaw:renderer3D.fpYaw,pitch:renderer3D.fpPitch,distance:renderer3D.tpDistance,anchor:renderer3D.thirdPersonFreeTarget&&{...renderer3D.thirdPersonFreeTarget}};
      renderer3D.setThirdPersonMode(false);configureGameCameraLock();
    }
  }else if(gameIndoorCamera){
    const saved=gameIndoorCamera;gameIndoorCamera=null;
    renderer3D.setThirdPersonMode(true,c.entity.id);
    renderer3D.fpYaw=saved.yaw;renderer3D.fpPitch=saved.pitch;renderer3D.tpDistance=saved.distance;
    configureGameCameraLock();
    if(!gameCameraLocked&&saved.anchor)renderer3D.thirdPersonFreeTarget={...saved.anchor};
  }
}

function panGameCamera(dx,dy){
  const target=renderer3D.thirdPersonFreeTarget;
  if(renderer3D.isThirdPersonActive()&&target){
    const yaw=renderer3D.fpYaw,scale=renderer3D.tpDistance/Math.max(150,root.clientHeight);
    target.x+=(dx*Math.cos(yaw)+dy*Math.sin(yaw))*scale*2;
    target.z+=(-dx*Math.sin(yaw)+dy*Math.cos(yaw))*scale*2;
  }else if(!activeRenderer().isPerspectiveActive())moveCameraByPointer(dx,dy,activeRenderer().getCameraZoom());
}

function onPointerDown(event) {
  if(!booted) return;
  cancelScrollInertia();
  const touch = event.pointerType === 'touch';
  if(gameUI.active){
    const rect=root.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
    pointerOnUI=gameUI.pointerDown(x,y,event.button,legacyUI,{touch});
    pointerDown=lastPointer={x:event.clientX,y:event.clientY,time:performance.now(),vy:0};
    cameraLookDrag=!pointerOnUI&&event.button===1;
    if(cameraLookDrag)event.preventDefault();
    startLongPress(event,x,y);
    root.setPointerCapture?.(event.pointerId);return;
  }
  if (mainMenu.isActive()) {
    const rect = root.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (mainMenu.pointerDown(x, y)) {
      pointerOnUI = true;
      pointerDown = { x: event.clientX, y: event.clientY };
      lastPointer = pointerDown;
      event.preventDefault();
      return;
    }
    if (event.button === 2) {
      rightClickConsumed = false;
      if (cityUI.rightClick(x, y)) {
        event.preventDefault();
        rightClickConsumed = true;
        cityUI.pointerUp();
        dragging = editingGesture = pointerOnUI = false;
        pointerDown = lastPointer = null;
        return;
      }
    }
    if (cityUI.visible && (cityUI.pointerDown(x, y) || legacyUI.hitTest(x, y) || cityUI.manager.at(x, y))) {
      pointerOnUI = true;
      pointerDown = { x: event.clientX, y: event.clientY };
      lastPointer = pointerDown;
      return;
    }
    return;
  }
  if(event.button===2){
    rightClickConsumed=false;const rect=root.getBoundingClientRect();
    if(cityUI.rightClick(event.clientX-rect.left,event.clientY-rect.top)){event.preventDefault();rightClickConsumed=true;cityUI.pointerUp();dragging=editingGesture=pointerOnUI=false;pointerDown=lastPointer=null;return;}
  }
  if (event.target.closest(".ui-toolbar, .ui-panel")) return;
  const rect = root.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  pointerOnUI = !!legacyUI.hitTest(x, y, { touch });
  root.setPointerCapture?.(event.pointerId);
  if (freeCameraTouch.pointerDown(x, y, event.pointerId, cityUI)) {
    pointerOnUI = true;
    pointerDown = lastPointer = {x:event.clientX,y:event.clientY,time:performance.now(),vy:0};
    event.preventDefault();
    return;
  }
  if(touch&&!pointerOnUI){
    touchPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(touchPointers.size>=2){
      clearLongPress();
      const [a,b]=[...touchPointers.values()],renderer=renderer3D;
      pinchGesture={distance:Math.max(1,pointerDistance(a,b)),center:midpoint(a,b),zoom:renderer.getCameraZoom()};
      dragging=false;editingGesture=false;pointerOnUI=false;pointerDown=lastPointer=null;
      event.preventDefault();return;
    }
  }
  pointerDown = { x: event.clientX, y: event.clientY, time: performance.now() };
  lastPointer = { x: event.clientX, y: event.clientY, time: performance.now(), vy: 0 };
  cameraLookDrag=event.button===1||(renderer3D.isFirstPersonActive()&&renderer3D.fpEntityId==null&&event.button===0);
  if(event.button===1)event.preventDefault();
  if (cityUI.pointerDown(x,y,{touch})) { pointerOnUI=true; startLongPress(event,x,y); return; }
  startLongPress(event,x,y);
  if (pointerOnUI) return;
  if (event.button === 0 && editor.open && !renderer3D.isPerspectiveActive()) {
    editingGesture = true;
    editor.beginStroke(mapTileAt(x, y));
    return;
  }
  dragging = true;
}

function onPointerMove(event) {
  if(!booted) return;
  if(longPressState&&longPressState.pointerId===event.pointerId&&Math.hypot(event.clientX-longPressState.clientX,event.clientY-longPressState.clientY)>=10)clearLongPress();
  const touch=event.pointerType==='touch',threshold=tapThreshold(event),now=performance.now();
  if(gameUI.active){
    const rect=root.getBoundingClientRect();
    mousePosition={x:event.clientX-rect.left,y:event.clientY-rect.top};
    if(!gameUI.pointerMove(mousePosition.x,mousePosition.y,{touch})&&lastPointer){
      if(pointerOnUI&&touch&&pointerDown&&Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>=threshold){
        const dy=lastPointer.y-event.clientY,dt=Math.max(8,now-(lastPointer.time||now));
        gameUI.desktop.scrollAt(pointerDown.x-rect.left,pointerDown.y-rect.top,dy);
        lastPointer={x:event.clientX,y:event.clientY,time:now,vy:dy/dt};return;
      }else if(!pointerOnUI&&pointerDown&&!gameCameraLocked&&(event.buttons&2)&&Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>=threshold){panGameCamera(event.clientX-lastPointer.x,event.clientY-lastPointer.y);
      }else if(cameraLookDrag&&pointerDown&&Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>=threshold){
        const dx=event.clientX-lastPointer.x,dy=event.clientY-lastPointer.y;
        if(renderer3D.isPerspectiveActive())renderer3D.rotatePerspectiveCamera(dx*.004,-dy*.004);
        else renderer3D.rotateIsometricCamera(-dx*.004);
        if([...gameUI.keys].some(code=>/^Key[WASD]$|^Arrow/.test(code)))gameUI.input();
      }
    }
    lastPointer={x:event.clientX,y:event.clientY,time:now,vy:0};return;
  }
  const rect = root.getBoundingClientRect();
  mousePosition = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  renderer3D.setMousePos(mousePosition.x,mousePosition.y);
  if (mainMenu.isActive()) {
    mainMenu.pointerMove(mousePosition.x, mousePosition.y);
    if (cityUI.visible) cityUI.pointerMove(mousePosition.x, mousePosition.y);
    return;
  }
  if(event.pointerType==='touch'&&touchPointers.has(event.pointerId)){
    touchPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pinchGesture&&touchPointers.size>=2){
      const [a,b]=[...touchPointers.values()],center=midpoint(a,b),distance=pointerDistance(a,b),renderer=renderer3D;
      const previousZoom=renderer.getCameraZoom(),zoom=previousZoom*distance/Math.max(1,pinchGesture.distance);
      if(renderer.isThirdPersonActive())renderer.adjustThirdPersonDistance((pinchGesture.distance-distance)*.02);
      else if(!renderer.isPerspectiveActive())moveCameraByPointer(center.x-pinchGesture.center.x,center.y-pinchGesture.center.y,zoom);
      pinchGesture={distance:Math.max(1,distance),center,zoom:renderer.getCameraZoom()};
      event.preventDefault();return;
    }
  }
  if (cityUI.pointerMove(mousePosition.x,mousePosition.y,{touch})) return;
  if (editingGesture) {
    if (legacyUI.hitTest(mousePosition.x, mousePosition.y, { touch })) editor.lastTile = null;
    else editor.continueStroke(mapTileAt(mousePosition.x, mousePosition.y));
    return;
  }
  if (pointerOnUI && lastPointer) {
    let vy = 0;
    if (Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) >= threshold) {
      const dy = lastPointer.y - event.clientY, dt = Math.max(8, now - (lastPointer.time || now));
      cityUI.scrollAt(pointerDown.x - rect.left, pointerDown.y - rect.top, dy);
      vy = dy / dt;
    }
    lastPointer = { x: event.clientX, y: event.clientY, time: now, vy };
    return;
  }
  if (!dragging || !lastPointer) return;
  const dx = event.clientX - lastPointer.x;
  const dy = event.clientY - lastPointer.y;
  if(cameraLookDrag){
    if(Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>=6){
      if(renderer3D.isPerspectiveActive())renderer3D.rotatePerspectiveCamera(renderer3D.isFirstPersonActive()?-dx*.004:dx*.004,-dy*.004);
      else renderer3D.rotateIsometricCamera(-dx*.004);
    }
  }else if(!activeRenderer().isPerspectiveActive())moveCameraByPointer(dx,dy,activeRenderer().getCameraZoom());
  lastPointer = { x: event.clientX, y: event.clientY };
}

function onPointerUp(event) {
  if(!booted) return;
  clearLongPress();
  if(longPressConsumed){longPressConsumed=false;dragging=editingGesture=pointerOnUI=cameraLookDrag=false;pointerDown=lastPointer=null;return;}
  const touch=event.pointerType==='touch',threshold=tapThreshold(event);
  if(gameUI.active&&pointerOnUI){
    const rect=root.getBoundingClientRect(),moved=pointerDown&&Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>=threshold;
    if(moved){
      const desktopScrolled=!gameUI.desktop.pointerUp();
      if(touch&&desktopScrolled&&lastPointer?.vy&&Math.abs(lastPointer.vy)>0.08)scrollInertia={target:gameUI.desktop,x:pointerDown.x-rect.left,y:pointerDown.y-rect.top,vy:Math.max(-2.5,Math.min(2.5,lastPointer.vy)),lastTime:performance.now()};
    }else gameUI.pointerUp(event.clientX-rect.left,event.clientY-rect.top,event.button,legacyUI,{touch});
    pointerOnUI=false;pointerDown=lastPointer=null;cameraLookDrag=false;return;
  }
  if(playing(city)){
    if(pointerDown&&Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)<threshold){
      if(event.button===2){const rect=root.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;const r=activeRenderer();gameUI.openWorldMenu(r.getEntityAtScreen(event.clientX,event.clientY,entities,world),mapTileAt(x,y),x,y,{unitId:r.selectedCityUnitId});pointerDown=lastPointer=null;cameraLookDrag=false;return;}
      if(event.button===0&&gameUI.combat){gameUI.attack(activeRenderer().getEntityAtScreen(event.clientX,event.clientY,entities,world));pointerDown=lastPointer=null;return;}
      if(event.button!==0){pointerDown=lastPointer=null;return;}
      if(gameUI.inspect(activeRenderer().getEntityAtScreen(event.clientX,event.clientY,entities,world),false)){pointerDown=lastPointer=null;cameraLookDrag=false;return;}
      const rect=root.getBoundingClientRect(),tile=mapTileAt(event.clientX-rect.left,event.clientY-rect.top);
      if(tile)gameUI.act('walk',{x:tile.x+.5,y:tile.y+.5});
    }pointerDown=lastPointer=null;cameraLookDrag=false;return;
  }
  if (freeCameraTouch.pointers.has(event.pointerId)) {
    freeCameraTouch.pointerUp(event.pointerId);
    pointerOnUI = false;
    pointerDown = lastPointer = null;
    event.preventDefault();
    return;
  }
  if (mainMenu.isActive()) {
    const rect = root.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const menuHandled = mainMenu.pointerUp(x, y);
    if (!menuHandled && cityUI.visible) {
      const cityHandled = cityUI.pointerUp();
      if (!cityHandled && event.button === 0 && pointerOnUI && pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) < 6) {
        legacyUI.clickAt(x, y);
      }
    } else if (cityUI.visible) {
      cityUI.pointerUp();
    }
    dragging = editingGesture = pointerOnUI = false;
    cameraLookDrag=false;
    pointerDown = lastPointer = null;
    return;
  }
  if(event.pointerType==='touch'&&touchPointers.has(event.pointerId)){
    touchPointers.delete(event.pointerId);
    if(pinchGesture){
      pinchGesture=null;pointerDown=null;pointerOnUI=false;editingGesture=false;
      if(touchPointers.size){dragging=true;lastPointer={...touchPointers.values().next().value};}
      else{dragging=false;lastPointer=null;}
      cityUI.pointerUp();event.preventDefault();return;
    }
  }
  if(event.button===2&&rightClickConsumed){rightClickConsumed=false;event.preventDefault();return;}
  if (event.target.closest(".ui-panel")) return;
  const rect = root.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (cityUI.pointerUp()) {
    dragging=editingGesture=pointerOnUI=false;cameraLookDrag=false;pointerDown=lastPointer=null;return;
  }
  if (editingGesture) {
    editor.endStroke();
  } else if (pointerOnUI && pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) < threshold) {
    if (event.button === 0) legacyUI.clickAt(x, y, { touch });
  } else if (touch && pointerOnUI && pointerDown && lastPointer?.vy && Math.abs(lastPointer.vy) > 0.08) {
    scrollInertia = { target: cityUI, x: pointerDown.x - rect.left, y: pointerDown.y - rect.top, vy: Math.max(-2.5, Math.min(2.5, lastPointer.vy)), lastTime: performance.now() };
  } else if (!activeRenderer().isPerspectiveActive() && event.button === 0 && pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) < (touch ? 10 : 4)) {
    if (renderMode === '3d' && renderer3D.selectedWorldVessel) { const selection = renderer3D.selectedWorldVessel, entity = { id: `world-vessel:${selection.key}`, x: selection.x, y: selection.y, destroyed: false, properties: { name: `Embarcação ${selection.vessel.classId} · em trânsito`, worldVessel: selection } }; selectEntity(entity); }
    else {
      const r = activeRenderer();
      const id = r.selectAt(event.clientX, event.clientY, entities, world);
      selectEntity(entities.find((entity) => entity.id === id) || null, r.selectedCityUnitId);
      if (id == null || id === -1) {
        const tile = mapTileAt(x, y), lot = tile && city.development.plots.find(p => !p.buildingId && tile.x >= p.x && tile.x < p.x + p.width && tile.y >= p.y && tile.y < p.y + p.depth);
        if (!cityUI.mayorMapClick(tile)&&lot) cityUI.setPlotSelection(lot.id);
      }
    }
  }
  dragging = false;
  cameraLookDrag=false;
  editingGesture = false;
  pointerOnUI = false;
  pointerDown = null;
  lastPointer = null;
}

root.addEventListener("pointerdown", onPointerDown);
root.addEventListener("pointermove", onPointerMove);
root.addEventListener("pointerleave",()=>renderer3D.setMousePos(undefined,undefined));
root.addEventListener("pointerup", onPointerUp);
root.addEventListener("dblclick",event=>{if(!booted)return;const rect=root.getBoundingClientRect();if((gameUI.active?gameUI.desktop:cityUI).doubleClick(event.clientX-rect.left,event.clientY-rect.top))event.preventDefault();});
root.addEventListener("pointercancel", (event) => {
  if(!booted) return;
  clearLongPress();longPressConsumed=false;cancelScrollInertia();
  freeCameraTouch.pointerUp(event.pointerId);
  rightClickConsumed=false;
  gameUI.desktop.pointerUp();
  cityUI.pointerUp();
  editor.endStroke();
  editingGesture = dragging = pointerOnUI = false;
  cameraLookDrag=false;
  touchPointers.clear();pinchGesture=null;
  pointerDown = lastPointer = null;
});
root.addEventListener("contextmenu", (event) => event.preventDefault());
root.addEventListener("wheel", (event) => {
  if (!booted) return;
  if (event.target.closest(".ui-panel")) return;
  const rect = root.getBoundingClientRect();
  if((gameUI.active?gameUI:cityUI).scrollAt(event.clientX-rect.left,event.clientY-rect.top,event.deltaY)){event.preventDefault();return;}
  if(gameUI.choosing){event.preventDefault();return;}
  if (legacyUI.hitTest(event.clientX - rect.left, event.clientY - rect.top)) return;
  event.preventDefault();
  const renderer = activeRenderer();
  if(renderer.isThirdPersonActive()){renderer.adjustThirdPersonDistance(event.deltaY*.005);return;}
  if(renderer.isFirstPersonActive()){renderer.adjustFreeCameraFov(event.deltaY*.025);return;}
  if(renderer.isPerspectiveActive())return;
  const zoom = renderer.getCameraZoom() * (event.deltaY < 0 ? 1.12 : 0.89);
  renderer.setCamera(renderer.getCameraX(), renderer.getCameraY(), zoom);
}, { passive: false });

window.addEventListener("keydown", (event) => {
  if(!booted) return;
  if(gameUI.active){if(gameUI.key(event,true))event.preventDefault();return;}
  if (mainMenu.isActive()) {
    if (event.code === 'Escape' && cityUI?.visible && cityUI?.manager?.windows?.length > 0) {
      cityUI.key(event);
      event.preventDefault();
      return;
    }
    if (mainMenu.key(event)) return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.code === 'KeyK') { event.preventDefault(); if(!event.repeat)cityUI.openGlobalSearch(); return; }
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable) return;
  const freeCameraActive=renderer3D.isFirstPersonActive()&&(renderer3D.fpEntityId===null||renderer3D.fpEntityId===undefined);
  if(freeCameraActive&&event.code==='CapsLock'){
    event.preventDefault();
    if(!event.repeat)freeCameraTouch.toggleSlow();
    return;
  }
  if(freeCameraActive&&['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(event.code)){
    event.preventDefault();freeCameraKeys.add(event.code);return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if(event.code==='Escape'&&(renderer3D.isPerspectiveActive()||renderer3D.followCharacterId!==null)){renderer3D.setThirdPersonMode(false);renderer3D.setFollowCharacter(null);event.preventDefault();return;}
  if (cityUI.key(event)) { event.preventDefault(); return; }
  if (event.code === "Space" && !event.repeat) {
    event.preventDefault();
    togglePause();
  }
  if (event.code === "KeyO" && !event.repeat) toggleOptions();
  if(event.code==="KeyS"&&!event.repeat)cityUI.toggleTool("editor",editor);
  if (event.code === "Escape") {
    if (options.open) options.toggle();
    else if (editor.open) editor.toggle();
    else {
      openMainMenu();
      event.preventDefault();
      return;
    }
  }
  if (["Minus", "NumpadSubtract"].includes(event.code)) { event.preventDefault(); time.changeSpeed(-1); }
  if (["Equal", "NumpadAdd"].includes(event.code)) { event.preventDefault(); time.changeSpeed(1); }
  if (event.code === "Period" && !event.repeat) stepSimulation();
});
window.addEventListener('keyup',event=>{if(!booted)return;freeCameraKeys.delete(event.code);if(gameUI.key(event,false))event.preventDefault();});
window.addEventListener('blur',()=>{if(!booted)return;freeCameraKeys.clear();freeCameraTouch.clear();cameraLookDrag=false;gameUI.blur();});
window.addEventListener("resize", resize);
window.visualViewport?.addEventListener("resize", resize);

function frame(now) {
  const frameStarted = profiling ? performance.now() : 0;
  resize();
  if (scrollInertia) {
    const dt = Math.min(48, Math.max(1, now - scrollInertia.lastTime));
    scrollInertia.lastTime = now;
    scrollInertia.target.scrollAt(scrollInertia.x, scrollInertia.y, scrollInertia.vy * dt);
    scrollInertia.vy *= Math.pow(0.92, dt / 16);
    if (Math.abs(scrollInertia.vy) < 0.04) scrollInertia = null;
  }
  gameUI.element.hidden=mainMenu.isActive()||!gameUI.active;
  if(gameUI.element.hidden)gameUI.desktop.tooltipElement.hidden=true;
  if(playing(city)){
    const c=controlledCitizen(city);
    if(c){
      // The worker sends the command result before the new world state. Set up
      // the gameplay camera when the controlled person reaches the mirror.
      if(gameCameraCitizenId!==c.id){gameIndoorCamera=null;renderer3D.setThirdPersonMode(false);renderer3D.setFollowCharacter(c.entity.id);renderer3D.setCamera(c.entity.x,c.entity.y,4);gameCameraCitizenId=c.id;}
      updateGameInteriorCamera(c);
      if(gameCameraLocked&&!renderer3D.isThirdPersonActive()&&renderer3D.followCharacterId!==c.entity.id)renderer3D.setFollowCharacter(c.entity.id);
      renderer3D.selectEntity(gameUI.selectedEntityId??c.entity.id);
      renderer3D.cityInteriorView=null;
    }
  }
  const dt = Math.min((now - previousFrame) / 1000, 0.25);
  previousFrame = now;
  if ((options.values?.renderMode || '3d') !== renderMode) setRenderMode(options.values?.renderMode);
  const renderer = activeRenderer();
  updateFreeCameraMovement(dt);
  renderer.showFavoriteBadges=!mainMenu.isActive();
  // As viagens intermunicipais são desenhadas no relógio da cidade observada.
  worldNetCoordinator.prepareForRender(worldNetCoordinator.cityId);
  if (mainMenu.isActive()) {
    mainMenu.update(dt);
    if (!mainMenu.hasActiveGame) {
      const cam = mainMenu.getCameraPose(dt, world.spawnCenter.x, world.spawnCenter.y);
      renderer.setCamera(cam.x, cam.y, cam.zoom);
    }
    const paused = time.paused;
    renderer.setPaused(paused);
    renderer.simTick = time.tick;
    setActiveEntities(entities);
    renderer.cityDevelopment = city.development;
    renderer.cityLogistics = city.logistics;

    if (simulationBridge?.active) { city.detailedInteriorBuildingId=renderer.cityInteriorView?.buildingId??null;simulationBridge.control(); simulationBridge.interpolate(now);time.tick=simulationBridge.time.tick;time.elapsed=simulationBridge.time.elapsed;time.observeProgress(time.elapsed); }
    else time.advance(dt, advanceSimulation);

    const renderDt = Math.min((now - lastRenderedAt) / 1000, 0.25);
    lastRenderedAt = now;
    renderer.outlinedEntityId = -1;
    renderer.render(world, entities, time.elapsed, renderDt, paused ? 0 : time.speed);
    gameAudio.update(dt);

    const pointerX = mousePosition.x;
    const pointerY = mousePosition.y;
    legacyUI.beginFrame(pointerX, pointerY);

    if (cityUI.visible) {
      cityUI.draw(legacyUI);
    }
    mainMenu.draw(legacyUI);
    cityUI.element.hidden = gameUI.active||!cityUI.visible;

    requestAnimationFrame(frame);
    return;
  }

  if (simulationBridge?.active) { city.detailedInteriorBuildingId=renderer.cityInteriorView?.buildingId??null;simulationBridge.control(); simulationBridge.interpolate(now);time.tick=simulationBridge.time.tick;time.elapsed=simulationBridge.time.elapsed;time.observeProgress(time.elapsed); }
  else time.advance(dt, advanceSimulation);
  const rapidMode=simulationBridge?.active&&time.speed>=16&&city.citizens.length>=512;
  renderer.rapidCityMode=rapidMode;
  const renderDt=Math.min((now-lastRenderedAt)/1000,.25);lastRenderedAt=now;
  const paused = time.paused;
  renderer.setPaused(paused);
  renderer.simTick = time.tick;
  const simulationEnded = profiling ? performance.now() : 0;
  setActiveEntities(entities);
  const indexEnded = profiling ? performance.now() : 0;
  renderer.selectedCityUnitId = selected?.properties.cityBuilding ? cityUI.unitId : null;
  renderer.outlinedEntityId = openCreatureInfoEntityId({ gameUI, cityUI, city });
  renderer.cityDevelopment=city.development;
  renderer.cityLogistics=city.logistics;
  renderer.profileFrame=profiling;renderer.profileCitizenDetails=profileCitizenDetails;renderer.render(world, entities, time.elapsed, renderDt, paused ? 0 : time.speed);
  gameAudio.update(dt);
  const sceneEnded = profiling ? performance.now() : 0;
  const pointerX = mousePosition.x;
  const pointerY = mousePosition.y;
  const uiRev = `${city.minute}:${city._uiRevision||0}:${cityUI.manager.windows.length}:${paused}:${time.speed}:${selected?.id??-1}:${cityUI.menuOpen}`;
  const uiChanged = uiRev !== lastUiRev;
  const desktopIdle = !pointerDown && !cityUI.manager.gesture && !cityUI.scrollGesture && !scrollInertia && !options.open && !gameUI.active && !editor.open && !cityUI.menuOpen;
  const mobileIdle = renderer.mobilePerformanceMode && desktopIdle;
  const uiInterval = rapidMode ? 125 : (mobileIdle ? 100 : (desktopIdle ? 125 : 0));
  const drawInterface = !uiInterval || uiChanged || now - lastUiDrawnAt >= uiInterval || pointerX !== lastUiPointerX || pointerY !== lastUiPointerY || cityUI.manager.gesture || cityUI.scrollGesture;
  if(drawInterface){
  lastUiDrawnAt=now;lastUiPointerX=pointerX;lastUiPointerY=pointerY;lastUiRev=uiRev;
  legacyUI.beginFrame(pointerX, pointerY);
  const clockText = `D${String(world.clock.day).padStart(2, "0")} ${String(world.clock.hour).padStart(2, "0")}:${String(world.clock.minute).padStart(2, "0")}`;
  if(!gameUI.active)cityUI.drawChrome(legacyUI,{clockText,paused,speed:time.speed,effectiveSpeed:time.effectiveSpeed,renderMode});
  const hoverTile = !playing(city) && editor.open && mousePosition.x >= 0 ? mapTileAt(mousePosition.x, mousePosition.y) : null;

  if (!playing(city)&&!legacyUI.hitTest(mousePosition.x, mousePosition.y)) {
    legacyUI.ctx.save();legacyUI.ctx.beginPath();legacyUI.ctx.rect(0,cityUI.manager.top,legacyUI.width,Math.max(0,legacyUI.height-cityUI.manager.top-27));legacyUI.ctx.clip();
    editor.drawPreview(legacyUI, hoverTile, (x, y) => {
      const elevation = renderer.getSurfaceElevation(world.map, x, y);
      return renderer.projectWorldToScreen(x, y, elevation + 0.05);
    });
    legacyUI.ctx.restore();
  }
  drawMayorPlots(cityUI,legacyUI,(x,y)=>renderer.projectWorldToScreen(x,y,renderer.getSurfaceElevation(world.map,x,y)+0.08));
  renderUI(legacyUI, api);

  cityUI.element.hidden = gameUI.active||!cityUI.visible;
  }
  if (profiling) {
    const ended=performance.now(),cpu=ended-frameStarted;
    frameMetrics.count++;frameMetrics.simulation+=simulationEnded-frameStarted;frameMetrics.index+=indexEnded-simulationEnded;
    frameMetrics.scene+=sceneEnded-indexEnded;frameMetrics.ui+=ended-sceneEnded;frameMetrics.cpu+=cpu;frameMetrics.max=Math.max(frameMetrics.max,cpu);
    if(renderMode==='3d'&&renderer3D.frameProfile){frameMetrics.terrain+=renderer3D.frameProfile.terrain;frameMetrics.city+=renderer3D.frameProfile.city;frameMetrics.renderEntities+=renderer3D.frameProfile.entities;frameMetrics.entityLoop+=renderer3D.frameProfile.entityLoop;frameMetrics.entityRest+=renderer3D.frameProfile.entityRest;frameMetrics.citizenClass+=renderer3D.frameProfile.citizenClass;frameMetrics.citizenSurface+=renderer3D.frameProfile.citizenSurface;frameMetrics.citizenBody+=renderer3D.frameProfile.citizenBody;frameMetrics.webgl+=renderer3D.frameProfile.webgl;}
    if(ended-frameMetrics.started>=1000){
      const count=frameMetrics.count;
      const citizenModels=renderer3D.cityCitizenModels;
      const projectedCitizens=city.citizens.reduce((visible,c)=>visible+Number(renderer3D.projectWorldToScreen(c.entity.x,c.entity.y,renderer3D.getSurfaceElevation(world.map,c.entity.x,c.entity.y)+(c.bodyHeightCm||170)/200).visible),0);
      const profile={seed:worldSettings.seed,preset:worldSettings.preset,fps:count*1000/(ended-frameMetrics.started),cpuMs:frameMetrics.cpu/count,maxCpuMs:frameMetrics.max,simulationMs:frameMetrics.simulation/count,indexMs:frameMetrics.index/count,sceneMs:frameMetrics.scene/count,uiMs:frameMetrics.ui/count,sceneParts:{terrainMs:frameMetrics.terrain/count,cityMs:frameMetrics.city/count,entitiesMs:frameMetrics.renderEntities/count,entityLoopMs:frameMetrics.entityLoop/count,entityRestMs:frameMetrics.entityRest/count,citizenDetails:profileCitizenDetails?'enabled':'off (profileCitizenDetails=1)',citizenClassMs:profileCitizenDetails?frameMetrics.citizenClass/count:null,citizenSurfaceMs:profileCitizenDetails?frameMetrics.citizenSurface/count:null,citizenBodyMs:profileCitizenDetails?frameMetrics.citizenBody/count:null,webglMs:frameMetrics.webgl/count},worker:profileWorkerMetrics(simulationBridge?.metrics),cityMeshStats:profileCityMeshes(renderer3D.cityMeshes),visibleEntities:renderer3D.lastInstVisibleCount,projectedCitizens,citizenBatches:renderer3D.cityCitizenBatches?.batches.size,batchedCitizens:[...(renderer3D.cityCitizenBatches?.batches.values()||[])].reduce((sum,b)=>sum+b.count,0),citizenModelBatches:citizenModels?.batches.size,citizenModelBatchesActive:citizenModels?.activeBatches.size,citizenModelInstances:[...(citizenModels?.activeBatches||[])].reduce((sum,b)=>sum+b.count,0),citizenAccessoryBatches:citizenModels?.headwearBatches.size,citizenAccessoryBatchesActive:citizenModels?.activeHeadwearBatches.size,citizenAccessoryInstances:[...(citizenModels?.activeHeadwearBatches||[])].reduce((sum,b)=>sum+b.count,0),drawCalls:renderer3D.renderer.info.render.calls,triangles:renderer3D.renderer.info.render.triangles,geometries:renderer3D.renderer.info.memory.geometries,entities:entities.length,minute:city.minute};
      root.dataset.performance=JSON.stringify(profile);
      performanceOutput.textContent=formatPerformanceLines(profile).join('\n');
      const workerPeak=profile.worker?.maxUpdateMs||0;
      const newWorkerPeak=workerPeak>=PROFILER_STALL_THRESHOLD_MS&&workerPeak>lastLoggedWorkerPeakMs;
      if((profile.maxCpuMs>=PROFILER_STALL_THRESHOLD_MS||newWorkerPeak)&&ended-lastProfilerStallLogAt>=10000){
        lastProfilerStallLogAt=ended;
        if(newWorkerPeak)lastLoggedWorkerPeakMs=workerPeak;
        const capture={...profile,stallThresholdMs:PROFILER_STALL_THRESHOLD_MS};
        console.warn(`[Suburban profiler] Engasgo detectado (limiar ${PROFILER_STALL_THRESHOLD_MS} ms). Captura completa:\n${JSON.stringify(capture,null,2)}`);
      }
      Object.assign(frameMetrics,{started:ended,count:0,simulation:0,index:0,scene:0,ui:0,cpu:0,max:0,terrain:0,city:0,renderEntities:0,entityLoop:0,entityRest:0,citizenClass:0,citizenSurface:0,citizenBody:0,webgl:0});
    }
  }
  if (renderer3D.mobilePerformanceMode) {
    const frameCost = performance.now() - now;
    mobileAvgFrameMs = mobileAvgFrameMs * 0.9 + frameCost * 0.1;
    const configuredScale = options.values.resolution || 0.5;
    if (mobileAvgFrameMs > 36) {
      mobileFastFrames = 0;
      if (++mobileSlowFrames >= 25 && renderer3D.scaleFactor > 0.25) {
        mobileSlowFrames = 0;
        renderer3D.setResolutionScale(Math.max(0.25, Math.round((renderer3D.scaleFactor - 0.125) * 100) / 100));
      }
    } else if (mobileAvgFrameMs < 18 && renderer3D.scaleFactor < configuredScale) {
      mobileSlowFrames = 0;
      if (++mobileFastFrames >= 120) {
        mobileFastFrames = 0;
        renderer3D.setResolutionScale(Math.min(configuredScale, Math.round((renderer3D.scaleFactor + 0.125) * 100) / 100));
      }
    } else {
      mobileSlowFrames = 0;
      mobileFastFrames = 0;
    }
  }
  requestAnimationFrame(frame);
}

function selectEntity(entity, unitId = null) {
  selected = entity;
  renderer3D.selectEntity(entity?.id ?? -1);
  cityUI.setSelection(entity, unitId);
  window.dispatchEvent(new CustomEvent("experience:select", { detail: selected }));
}

startupLoading.stage('Fundando a cidade…', 0.45);
await startupLoading.paint();
export let city = new CitySimulation({ world, createEntity, population: worldSettings.population, settlementPreset: worldSettings.settlementPreset, startFoundingWorks: true });
let cityGenerationError = null;
try { city.initialize(); } catch (error) {
  cityGenerationError = error.message;
  city.log(error.message, 'city', [], { kind: 'generation-failed' });
  city.syncClock();
}
// Posicional: o listener segue a câmera ativa e cada emissor fica na posição
// do animal, da obra ou do ambiente mais próximo. Pausar silencia tudo.
export const gameAudio = new SpatialAudio({
  renderer: renderer3D,
  getCity: () => city,
  getPaused: () => time.paused,
  getSpeed: () => time.speed,
  groundYAt: (x, z) => Number(renderer3D.getSurfaceElevation(world.map, x, z)) || 0,
  onPauseChange: paused => { if (paused) music.pause(); else music.resume(); },
});
options.audio = gameAudio;
gameAudio.setMuted(options.values.sfxMuted === true);
gameAudio.setVolume(options.values.sfxVolume ?? 0.75);
let audioLoaded = false;
const ensureAudioLoaded = () => {
  if (audioLoaded) return;
  audioLoaded = true;
  gameAudio.load().catch(error => console.warn('[audio]', error?.message || error));
};
if (!options.isMobile) ensureAudioLoaded();
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, () => { ensureAudioLoaded(); gameAudio.unlock(); }, { capture: true });
}
startupLoading.stage('Carregando sistemas…', 0.8);
await startupLoading.paint();
export const cityUI = new CityDesktop({ city, root, select: selectEntity, controls: {
  interventionsVisible:()=>options.values.showInterventions!==false,
  pauseForCouncilBills:()=>options.values.pauseForCouncilBills===true,
  mainMenu: openMainMenu,
  play:()=>gameUI.choose(),
  hasActiveGame: () => mainMenu.hasActiveGame,
  startNewCity: (params) => startNewCity(params),
  setPaused:value=>{if(time.paused!==value)time.setPaused(value);},isPaused:()=>time.paused,
  pause:togglePause, speed:()=>time.cycleSpeed(), options:toggleOptions, editor:()=>cityUI.toggleTool("editor",editor),
  center:()=>{const r=activeRenderer();r.setThirdPersonMode(false);r.setFollowCharacter(null);r.setCamera(world.spawnCenter.x,world.spawnCenter.y);},
  toggleRenderMode:()=>setRenderMode(renderMode==='2d'?'3d':'2d'),
  observe:(mode,id)=>{if(mode==='third')renderer3D.setThirdPersonMode(true,id);else if(mode==='follow')activeRenderer().setFollowCharacter(id);else if(mode==='free')renderer3D.setFreeCameraMode(true);else {renderer3D.setThirdPersonMode(false);activeRenderer().setFollowCharacter(null);}},
  freeCameraActive:()=>renderer3D.isFirstPersonActive()&&(renderer3D.fpEntityId===null||renderer3D.fpEntityId===undefined),
  observation:()=>renderer3D.isPerspectiveActive()||activeRenderer().followCharacterId!==null,
}, camera(x, y, focus) {
  const r=activeRenderer();
  r.setThirdPersonMode(false);
  r.setFollowCharacter(null);
  r.setCamera(x, y, focus?.zoom);
  if(Number.isFinite(focus?.yaw))r.rotateIsometricCamera(focus.yaw-r.fixedRotationY);
} });
export const gameUI = new CharacterGameUI({root,getCity:()=>city,
  command:async(action,options)=>{
    if(simulationBridge?.active)return simulationBridge.request('gameAction',[action,options]);
    const ok=city.gameAction(action,options);return {ok:!!ok,message:city.lastError};
  },
  onEnter:()=>{gameIndoorCamera=null;gameCameraLocked=true;gameCameraCitizenId=null;mainMenu.close();cityUI.hidden=true;editor.open=false;options.open=false;freeCameraKeys.clear();if(![0.25,0.5,1,2,4,8,16].includes(time.speed))time.setSpeed(1);if(time.paused)togglePause();const c=controlledCitizen(city);renderer3D.setThirdPersonMode(false);if(c){renderer3D.setFollowCharacter(c.entity.id);renderer3D.setCamera(c.entity.x,c.entity.y,4);}},
  onSimulation:()=>{gameIndoorCamera=null;gameCameraCitizenId=null;renderer3D.cityInteriorView=null;renderer3D.setThirdPersonMode(false);renderer3D.setFollowCharacter(null);cityUI.hidden=false;},
  onMenu:()=>mainMenu.close(),onPause:togglePause,isPaused:()=>time.paused,
  onSettings:toggleOptions,getCameraLocked:()=>gameCameraLocked,onCameraLock:()=>{gameCameraLocked=!gameCameraLocked;configureGameCameraLock();},
  getEntities:()=>entities,getThirdPerson:()=>renderer3D.isThirdPersonActive(),
  getSpeed:()=>time.speed,onSpeed:speed=>{if([0.25,0.5,1,2,4,8,16].includes(speed))time.setSpeed(speed);},
  getDirection:(x,y)=>movementVector(x,y,renderer3D.isThirdPersonActive()?renderer3D.fpYaw+Math.PI:renderer3D.fixedRotationY),
  onCamera:()=>{const c=controlledCitizen(city);if(c){if(c.indoorLocation){gameUI.message='Dentro de prédios a câmera fica isométrica.';gameUI.messageUntil=performance.now()+3000;return;}renderer3D.setThirdPersonMode(!renderer3D.isThirdPersonActive(),c.entity.id);configureGameCameraLock();}}
});
if (mainMenu.isActive()) {
  cityUI.manager.closeAll(true);
}
cityUI.worldCoordinator = worldNetCoordinator;
cityUI.worldNet = worldNet;
cityUI.worldActions = {
  connect: url => { if (url) worldNet.url = url; worldNet.connect(); },
  disconnect: () => worldNet.disconnect(),
};
cityUI.openWorldCitizen = globalId => {
  const person = worldNetCoordinator.resolveCitizen(globalId);
  if (!person) return false;
  const state = cityUI.create(`world-citizen:${globalId}`, 'people', { title: `${person.name} · ${worldNetCoordinator.ownName()}`, entity: person.citizen.entity, kind: 'dossier' });
  state.detailTab = 'family';
  return true;
};
if (cityGenerationError) cityUI.notice = cityGenerationError;
for (const [type, spec] of Object.entries(BUILDING_TYPES)) {
  editor.registerPrefab(type, { label: spec.label, create: (x, y) => city.addBuilding(type, x, y, { free: true }) });
}

export const favorites = new CityFavorites({city,desktop:cityUI,root,storage:optionStorage});
cityUI.favorites=favorites;
renderer3D.cityFavorites=favorites;
options.openFavorites=()=>favorites.open('settings');

// Background simulation starts after UI/editor bindings exist. Commands are serialized by the worker.
async function initSimulationBridge() {
  if (simulationBridge) {
    simulationBridge.worker?.terminate();
    simulationBridge.active = false;
    simulationBridge = null;
  }
  simulationBridge = new CitySimulationBridge({ cityId: worldNetCityId, city, entities, nextId, time, profiling, motionOptions:options.values,
    onProgress: minute => { city.minute = minute; },
    onSummary: summary => { worldNetCoordinator.own && (worldNetCoordinator.own.summary = summary); worldNet.publishSummary(summary); },
    noticeTarget: () => cityUI.active,
    notice: (message,target) => { if(target)target.notice=message;else cityUI.notice=message; },
    changed: ({ terrain, terrainTiles, entities: changedEntities }) => {
      nextId = simulationBridge.state.nextId;
      if(terrain){
        if(terrainTiles){for(const point of terrainTiles)renderer3D.invalidateTerrainAt(point.x,point.y);}
        else renderer3D.invalidateTerrainAt(NaN, NaN);
      }
      if (changedEntities) renderer3D.forceStaticInstanceUpdate();
      if (selected?.destroyed) selectEntity(null);
    },
  });
  // O espelho do mundo online conhece esta cidade e responde aos pedidos do
  // servidor encaminhando-os ao worker da simulação (todos idempotentes).
  worldNetCoordinator.attachCity(city, world, { preset: worldSettings.preset, seed: worldSettings.seed, size: world.width, population: city.initialPopulation });
  const workerRequest = (method) => async args => {
    const result = await simulationBridge.request(method, args);
    if (!result?.ok) throw new Error(result?.message || `A operação ${method} falhou.`);
    return result.value;
  };
  for (const method of ['reserveWorldExport','worldExportReservationInfo','departWorldExport','completeWorldExport','returnWorldExport','reserveWorldImport','cancelWorldImport','receiveWorldImport','deliverWorldImport','reserveWorldPayment','receiveWorldPayment','settleWorldPayment','receiveWorldFreightIncome','reserveWorldBoatCrew','departWorldBoatCrew','returnWorldBoatCrew','refundWorldPayment','finalizeWorldPayment','reserveWorldCitizenMigration','cancelWorldCitizenMigration','departWorldCitizenMigration','receiveWorldCitizenMigration','completeWorldCitizenMigration','reserveWorldHouseholdMigration','cancelWorldHouseholdMigration','departWorldHouseholdMigration','receiveWorldHouseholdMigration','completeWorldHouseholdMigration','payWorldPassengerFare','refundWorldPassengerFare','setWorldBoatAssigned']) {
    worldNet.on(method, workerRequest(method));
  }
  worldNet.on('worldOffers', () => worldNetCoordinator.computeOffers());
  worldNet.on('worldDemand', () => worldNetCoordinator.computeDemand());
  worldNet.on('worldMigrationCandidates', args => worldNetCoordinator.migrationCandidates(args[0]));
  await startupLoading.prepareSimulation(simulationBridge);
}
await initSimulationBridge();

startupLoading.stage('Pronto…', 1);
await startupLoading.paint();
startupLoading.close();
booted = true;
{
  const { x, y } = world.spawnCenter;
  renderer3D.setCamera(x, y, 1.2);
  resize();
  previousFrame = performance.now();
  lastRenderedAt = previousFrame;
  requestAnimationFrame(frame);
}

export async function startNewCity({ preset = 'archipelago', settlementPreset = DEFAULT_SETTLEMENT_PRESET, architectureRegion = worldSettings.architectureRegion, seed = 482910, size = 256, population = 512 } = {}) {
  startupLoading.open();
  startupLoading.stage('Preparando o mundo…', 0.05);
  await startupLoading.paint();
  if (simulationBridge) {
    simulationBridge.worker?.terminate();
    simulationBridge.active = false;
    simulationBridge = null;
  }

  entities.length = 0;
  resetEntityRegistry(entities);
  nextId = 1;
  selected = null;
  renderer3D.selectEntity(-1);
  renderer3D.setThirdPersonMode(false);

  const matchedPreset = SUBURBAN_PRESETS.find(p => p.id === preset);
  const presetId = matchedPreset ? matchedPreset.presetId : (WORLD_PRESETS[preset]?.id ?? 0);
  worldSettings.preset = preset;
  worldSettings.presetId = presetId;
  worldSettings.settlementPreset = settlementPreset;
  architectureRegion=Object.hasOwn(ARCHITECTURE_REGION_OPTIONS,architectureRegion)?architectureRegion:DEFAULT_ARCHITECTURE_REGION;
  worldSettings.architectureRegion = architectureRegion;
  worldSettings.seed = seed;
  worldSettings.size = size;
  worldSettings.population = population;

  if (world.width !== size || world.height !== size) {
    world.width = size;
    world.height = size;
    world.map = new Uint8Array(size * size);
  }
  world.preset = preset;
  world.architectureRegion = architectureRegion;
  startupLoading.stage('Gerando terreno…', 0.25);
  await startupLoading.paint();
  world.generate(presetId, seed);
  world.architectureRegion = architectureRegion;

  renderer3D.clear();
  renderer3D.mapWidth = world.width;
  renderer3D.mapHeight = world.height;
  renderer3D.currentMap = world.map;
  renderer3D.currentWorldRevision = world.revision;
  renderer3D.setCamera(world.spawnCenter.x, world.spawnCenter.y, 1.2);

  startupLoading.stage('Fundando a cidade…', 0.55);
  await startupLoading.paint();
  city = new CitySimulation({ world, createEntity, population, settlementPreset, startFoundingWorks: true });
  // Ensure initialCity on world boot also uses the chosen settlementPreset when initialized later.
  favorites.city=city;
  let genError = null;
  try {
    city.initialize();
  } catch (err) {
    genError = err.message;
    city.log(err.message, 'city', [], { kind: 'generation-failed' });
    city.syncClock();
  }

  if (typeof cityUI !== 'undefined') {
    cityUI.city = city;
    cityUI.lastSelected = null;
    cityUI.electionNotices = new Set();
    cityUI.lastElectionResultId = city.politics.lastResult?.id ?? null;
    cityUI.element.replaceChildren();
    cityUI.manager.closeAll(true);
    cityUI.openModule('city');
    cityUI.notice = genError || `Nova cidade fundada com sucesso! (${size}×${size}, ${population} hab.)`;
  }

  mainMenu.camBaseX = world.spawnCenter.x;
  mainMenu.camBaseY = world.spawnCenter.y;
  mainMenu.selectedPreset = preset;
  mainMenu.selectedSeed = seed;
  mainMenu.selectedSize = size;
  mainMenu.selectedPopulation = population;

  startupLoading.stage('Carregando sistemas…', 0.85);
  await startupLoading.paint();
  await initSimulationBridge();
  startupLoading.stage('Pronto…', 1);
  await startupLoading.paint();
  startupLoading.close();
  startOrResumeGame();
}

