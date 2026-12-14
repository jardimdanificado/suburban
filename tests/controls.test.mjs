import test from "node:test";
import assert from "node:assert/strict";
import { SimulationTime, SPEED_TIERS, FF_SPEED, FF2_SPEED, FF3_SPEED, FF4_SPEED, workerStepSeconds, simulationStepSeconds } from "../js/simulation_time.js";
import { CitySimulationBridge } from '../js/city_sim_bridge.js';
import { OptionsPanel } from "../js/options.js";
import { LegacyCanvasUI } from "../js/legacy_ui.js";
import { WorldClock } from "../js/world.js";

test("all speed tiers advance the world clock and experience with fixed steps", () => {
  for (const speed of SPEED_TIERS) {
    const time = new SimulationTime({now:()=>0});
    time.setFastForwardEnabled(true);
    const clock = new WorldClock();
    time.setSpeed(speed);
    let calls = 0;
    for (let frame = 0; frame < 60; frame++) time.advance(1 / 60, dt => {
      assert.equal(dt, speed >= FF4_SPEED ? 1 : speed >= FF3_SPEED ? .75 : speed >= FF2_SPEED ? .5 : speed >= 32 ? .25 : speed >= 4 ? speed / 128 : 1 / 60);
      calls++;
      clock.tick(dt);
    });
    assert.equal(calls, speed >= 64 ? 256 : speed >= 4 ? 128 : 60 * speed);
    assert.equal(time.tick, calls);
    assert(Math.abs(time.elapsed - speed) < 1e-8);
    assert(Math.abs(clock.hour*60 + clock.minute + clock.minuteTimer - speed) < 1e-8);
  }
});

test('only large cities in observer mode use coarser subdivisions of a city minute',()=>{
 const city={citizens:Array(128)},steps=new Map([[1,1/16],[2,1/8],[4,1/8],[8,.25],[16,.25]]);
 for(const speed of SPEED_TIERS){
  const original=simulationStepSeconds(speed),step=workerStepSeconds(speed,city);
  assert.equal(step,steps.get(speed)??original);
  if(steps.has(speed))assert.ok(Number.isInteger(.25/step)&&step<=.25);
  assert.equal(workerStepSeconds(speed,city,true),original);
  assert.equal(workerStepSeconds(speed,{citizens:Array(127)}),original);
  assert.equal(workerStepSeconds(speed,{...city,characterGame:{mode:'play'}}),original);
  assert.equal(workerStepSeconds(speed,{...city,detailedInteriorBuildingId:0}),original);
 }
});

test("simulation produces the same steps at different rendering frame rates", () => {
  const run = fps => {
    const time = new SimulationTime({now:()=>0});
    time.setSpeed(16);
    for (let i = 0; i < fps; i++) time.advance(1 / fps, () => {});
    return time.tick;
  };
  assert.equal(run(30), 128);
  assert.equal(run(144), 128);
});

test('local fallback yields after its CPU budget and bounds catch-up work',()=>{
  let now=0,calls=0;const time=new SimulationTime({now:()=>now});time.setSpeed(32);
  const steps=time.advance(.25,()=>{now+=4;calls++;});
  assert.equal(steps,2);assert.equal(calls,2);assert.equal(time.elapsed,.5);assert.equal(time.accumulator,.5);
});

test("pause discards partial steps and suspended-tab time is bounded", () => {
  const time = new SimulationTime({now:()=>0});
  time.advance(1 / 120, () => assert.fail("partial step must wait"));
  time.setPaused(true);
  assert.equal(time.advance(200, () => assert.fail("paused update")), 0);
  time.setPaused(false);
  assert.equal(time.advance(1 / 120, () => assert.fail("pause must clear backlog")), 0);
  assert.equal(time.advance(200, () => {}), 15);
});

test("single-step requires pause and is independent of the selected speed", () => {
  const time = new SimulationTime({now:()=>0});
  time.setSpeed(32);
  assert.equal(time.step(() => assert.fail("running step")), false);
  time.setPaused(true);
  let dt = 0;
  assert.equal(time.step(value => { dt = value; }), true);
  assert.equal(time.tick, 1);
  assert.equal(dt, 1 / 60);
  assert.equal(time.paused, true);
  time.setFastForwardEnabled(true);
  time.changeSpeed(1);
  assert.equal(time.speed, 64);
  for (let i = 0; i < 20; i++) time.changeSpeed(-1);
  assert.equal(time.speed, SPEED_TIERS[0]);
  assert.throws(() => time.setSpeed(Infinity), RangeError);
});

function rendererMock() {
  return {
    shadowsEnabled: true, wireframeMode: 0, graphicOptions: {},
    setResolutionScale(value) { this.scaleFactor = value; },
    setTerrainOptimizations(value) { this.terrainOptimizationsEnabled = value; },
    toggleShadows() { this.shadowsEnabled = !this.shadowsEnabled; },
    setShadowQuality(value) { this.shadowQuality = value; },
    toggleWireframe() { this.wireframeMode = (this.wireframeMode + 1) % 3; },
    setGraphicOptions(value) { Object.assign(this.graphicOptions, value); },
  };
}

test("graphics options apply renderer hooks and persist validated preferences", () => {
  let saved = '{"resolution":1,"shadows":false}';
  const storage = { getItem() { return saved; }, setItem(_key, value) { saved = value; } };
  const renderer = rendererMock();
  const panel = new OptionsPanel({ renderer, time: new SimulationTime({now:()=>0}), step() {}, storage });
  assert.equal(renderer.scaleFactor, 1);
  assert.equal(renderer.shadowsEnabled, false);
  panel.apply("wireframe", 2);
  assert.equal(renderer.wireframeMode, 2);
  panel.apply("brightness", 1.25);
  assert.equal(renderer.graphicOptions.brightness, 1.25);
  assert.equal(JSON.parse(saved).brightness, 1.25);
  assert.equal(panel.apply("resolution", 900), false);
  assert.equal(panel.apply("unknown", true), false);
});

test("unavailable browser storage does not break settings", () => {
  const storage = { getItem() { throw Error("blocked"); }, setItem() { throw Error("blocked"); } };
  const panel = new OptionsPanel({ renderer: rendererMock(), time: new SimulationTime({now:()=>0}), step() {}, storage });
  assert.doesNotThrow(() => panel.apply("shadows", false));
});

function canvasUI(width = 320, height = 400) {
  const context = new Proxy({}, { get(target, key) { return target[key] ?? (() => {}); } });
  globalThis.window = { innerWidth: width, innerHeight: height, devicePixelRatio: 1 };
  globalThis.document = { createElement() { return { getContext() { return context; } }; } };
  return new LegacyCanvasUI({ clientWidth: width, clientHeight: height, width: 0, height: 0, getContext() { return context; } });
}

test("options canvas buttons change settings and time, with clipped scrolling", () => {
  const ui = canvasUI();
  const time = new SimulationTime({now:()=>0});
  const renderer = rendererMock();
  const panel = new OptionsPanel({ renderer, time, step: () => time.step(() => {}) });
  panel.open = true;
  ui.beginFrame(); panel.draw(ui);
  const resolutionRow = panel.items.findIndex(item => item.key === 'resolution');
  ui.clickAt(panel.bounds.x+panel.bounds.w-50, panel.bounds.y+62+22+resolutionRow*30+12);
  assert.equal(renderer.scaleFactor, 0.75);
  const tabWidth=Math.floor((panel.bounds.w-32)/4);
  ui.clickAt(panel.bounds.x+8+tabWidth+4+tabWidth/2,panel.bounds.y+42);
  assert.equal(panel.tab, "TIME");
  ui.beginFrame(); panel.draw(ui);
  panel.scrollAt(30, 150, 1000);
  ui.beginFrame(); panel.draw(ui);
  const bottom = panel.bounds.y + panel.bounds.h - 6;
  for (const region of ui.regions.slice(6)) assert(region.y + region.h <= bottom);
  ui.beginFrame(); panel.draw(ui);
  panel.scroll=0;ui.beginFrame();panel.draw(ui);
  const columns=Math.max(1,Math.floor((panel.bounds.w-24)/64)),index=SPEED_TIERS.indexOf(4);
  ui.clickAt(panel.bounds.x+12+(index%columns)*64+30,panel.bounds.y+62+24+Math.floor(index/columns)*28+12);
  assert.equal(time.speed, 4);
});

test("small-screen toolbar retains every time control on a second row", () => {
  const ui = canvasUI(320, 400);
  ui.beginFrame();
  let clicked = 0;
  ui.drawActionBar(["EDITOR", "INSPEC", "CENTRO", "OPCOES"].map(label => ({ label })), {
    timeControls: ["PAUSA", "-", "0.5X", "+", "PASSO"].map(label => ({ label, onClick() { clicked++; } })),
  });
  assert.equal(ui.regions.length, 9);
  const last = ui.regions.at(-1);
  assert(last.x + last.w <= 312);
  ui.clickAt(last.x + 4, last.y + 4);
  assert.equal(clicked, 1);
});

test('effective speed reports elapsed simulation per real second and resets on mode change',()=>{
 let now=0;const time=new SimulationTime({now:()=>now});time.setSpeed(64);
 time.observeProgress(10);now=2000;time.observeProgress(34);assert.equal(time.effectiveSpeed,12);
 time.setSpeed(32);assert.equal(time.effectiveSpeed,null);time.setPaused(true);assert.equal(time.progressSample,null);
});

test('smooth movement defaults on and the toggle persists across app sessions',()=>{
 let saved='{}';const storage={getItem(){return saved;},setItem(_key,value){saved=value;}};
 const make=()=>new OptionsPanel({renderer:rendererMock(),time:new SimulationTime({now:()=>0}),step(){},storage});
 const panel=make();assert.equal(panel.values.smoothMovement,true);
 assert.equal(panel.items.find(item=>item.key==='smoothMovement').label,'MOVIMENTO SUAVE');
 assert.equal(panel.apply('smoothMovement',false),true);assert.equal(JSON.parse(saved).smoothMovement,false);
 const reopened=make();assert.equal(reopened.values.smoothMovement,false);
 reopened.apply('smoothMovement',true);assert.equal(make().values.smoothMovement,true);
});

test('retired palette preferences are ignored and cannot be activated through options',()=>{
 let saved=JSON.stringify({colorPalette:'JAPAN',paletteIntensity:3,resolution:.75,smoothMovement:false});
 const storage={getItem(){return saved;},setItem(_key,value){saved=value;}},renderer=rendererMock();
 const panel=new OptionsPanel({renderer,time:new SimulationTime({now:()=>0}),step(){},storage});
 assert.equal(panel.items.some(item=>['colorPalette','paletteIntensity'].includes(item.key)),false);
 assert.equal(panel.values.colorPalette,undefined);assert.equal(panel.values.paletteIntensity,undefined);
 assert.equal(panel.apply('colorPalette','JAPAN'),false);assert.equal(panel.apply('paletteIntensity',3),false);
 assert.equal(panel.values.resolution,.75);assert.equal(panel.values.smoothMovement,false);
 assert.equal(renderer.graphicOptions.colorPalette,undefined);assert.equal(renderer.graphicOptions.paletteIntensity,undefined);
 panel.apply('brightness',1.25);assert.equal(JSON.parse(saved).colorPalette,undefined);assert.equal(JSON.parse(saved).paletteIntensity,undefined);
});

test('terrain optimizations toggle updates renderer and persists both ways',()=>{
 let saved='{}';const storage={getItem:()=>saved,setItem(_key,value){saved=value;}},renderer=rendererMock();
 const make=()=>new OptionsPanel({renderer,time:new SimulationTime({now:()=>0}),step(){},storage});
 const panel=make();assert.equal(renderer.terrainOptimizationsEnabled,true);
 panel.apply('terrainOptimizations',false);assert.equal(renderer.terrainOptimizationsEnabled,false);
 assert.equal(make().values.terrainOptimizations,false);
 panel.apply('terrainOptimizations',true);assert.equal(renderer.terrainOptimizationsEnabled,true);
 assert.equal(make().values.terrainOptimizations,true);
});


test('FF modes default off, gate all speed controls, and persist their toggle',()=>{
 let saved='{}';const storage={getItem:()=>saved,setItem(_key,value){saved=value;}};
 const time=new SimulationTime({now:()=>0});
 const panel=new OptionsPanel({renderer:rendererMock(),time,step(){},storage});
 assert.equal(panel.values.fastForwardEnabled,false);
 time.setSpeed(FF4_SPEED);assert.equal(time.speed,32);
 time.changeSpeed(1);assert.equal(time.speed,32);
 time.cycleSpeed();assert.equal(time.speed,.25);
 assert(time.speedTiers.every(speed=>speed<FF_SPEED));
 panel.apply('fastForwardEnabled',true);
 assert.equal(time.speedTiers.length,SPEED_TIERS.length);
 for(const speed of [FF_SPEED,FF2_SPEED,FF3_SPEED,FF4_SPEED]){time.setSpeed(speed);assert.equal(time.speed,speed);}
 const restored=new SimulationTime();
 new OptionsPanel({renderer:rendererMock(),time:restored,step(){},storage});
 assert.equal(restored.fastForwardEnabled,true);
 panel.apply('fastForwardEnabled',false);assert.equal(time.speed,32);
 assert.equal(JSON.parse(saved).fastForwardEnabled,false);
});


test('time settings button exposes FF tiers and disables an active FF mode',()=>{
 const ui=canvasUI(640,800),time=new SimulationTime();
 const panel=new OptionsPanel({renderer:rendererMock(),time,step(){}});
 panel.open=true;panel.tab='TIME';
 const clickToggle=()=>{
  ui.beginFrame();panel.draw(ui);
  const columns=Math.max(1,Math.floor((panel.bounds.w-24)/64));
  const y=panel.bounds.y+62+30+Math.ceil(time.speedTiers.length/columns)*28;
  ui.clickAt(panel.bounds.x+24,y+12);
 };
 clickToggle();assert.equal(time.fastForwardEnabled,true);
 time.setSpeed(FF4_SPEED);
 clickToggle();assert.equal(time.fastForwardEnabled,false);assert.equal(time.speed,32);
});

test('the detailed time toggle persists and sends one worker control per change',()=>{
 let saved='{}';const storage={getItem:()=>saved,setItem:(_key,value)=>{saved=value;}};
 const ui=canvasUI(640,800),time=new SimulationTime(),messages=[];
 const make=()=>new OptionsPanel({renderer:rendererMock(),time,step(){},storage});
 const panel=make();panel.open=true;panel.tab='TIME';
 const bridge=Object.assign(Object.create(CitySimulationBridge.prototype),{active:true,city:{},observed:true,time,motionOptions:panel.values,worker:{postMessage:data=>messages.push(data)}});
 bridge.control();
 for(const value of [true,false]){
  ui.beginFrame();panel.draw(ui);
  const columns=Math.max(1,Math.floor((panel.bounds.w-24)/64));
  ui.clickAt(panel.bounds.x+24,panel.bounds.y+62+60+Math.ceil(time.speedTiers.length/columns)*28+12);
  bridge.control();bridge.control();
  assert.equal(make().values.detailedMovement,value);
 }
 assert.deepEqual(messages.map(m=>m.detailedMovement),[false,true,false]);
});

test('council project pause defaults off and persists both toggle values',()=>{
 let saved='{}';const storage={getItem:()=>saved,setItem:(_key,value)=>{saved=value;}};
 const make=()=>new OptionsPanel({renderer:rendererMock(),time:new SimulationTime(),step(){},storage});
 const panel=make();assert.equal(panel.values.pauseForCouncilBills,false);
 assert(panel.apply('pauseForCouncilBills',true));assert.equal(make().values.pauseForCouncilBills,true);
 assert(panel.apply('pauseForCouncilBills',false));assert.equal(make().values.pauseForCouncilBills,false);
});
