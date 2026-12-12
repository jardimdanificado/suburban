import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers/city.mjs';
import { Tactical2DRenderer } from '../js/tactical_2d_renderer.js';
import {TILE_FLOOR,TILE_HILL,TILE_ROAD_GRASS,TILE_ROAD_HILL,TILE_ROAD_GRASS_STONE,TILE_SAND,TILE_WATER} from '../js/world_gen.js';

function mockCanvas() {
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
    imageSmoothingEnabled: true,
    save() {},
    restore() {},
    setTransform() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
    translate() {},
    rotate() {},
    fillText() {},
    drawImage() {},
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData(image) { this.image=image;this.paints=(this.paints||0)+1; },
  };
  return {
    style: {},
    hidden: false,
    width: 800,
    height: 600,
    getContext() { return ctx; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
  };
}

test('Tactical2DRenderer projects, picks tiles/entities, and renders a city frame', () => {
  globalThis.window ??= { devicePixelRatio: 1 };
  const origDoc = globalThis.document;
  globalThis.document = { createElement: () => mockCanvas() };
  try {
    const city = setup({ starter: true, population: 24 });
    const renderer = new Tactical2DRenderer(null);
    renderer.resize(800, 600);
    renderer.cityDevelopment = city.development;
    renderer.setCamera(city.world.spawnCenter.x, city.world.spawnCenter.y, 1.5);

    // Center of screen projects back to camera center
    const center = renderer.projectWorldToScreen(city.world.spawnCenter.x, city.world.spawnCenter.y);
    assert.equal(Math.round(center.x), 400);
    assert.equal(Math.round(center.y), 300);

    const tile = renderer.getTileAtScreen(400, 300, city.world);
    assert.deepEqual(tile, {
      x: Math.floor(city.world.spawnCenter.x),
      y: Math.floor(city.world.spawnCenter.y),
    });

    // Picking a citizen at its projected screen coordinates returns that citizen
    const c = city.citizens.find(p => !p.dead && !p.indoorLocation);
    assert(c);
    const entities = [
      ...city.citizens.map(p => p.entity),
      ...city.buildings.map(b => b.entity),
    ];
    const pos = renderer.projectWorldToScreen(c.entity.x, c.entity.y);
    const hitId = renderer.selectAt(pos.x, pos.y, entities, city.world);
    assert.equal(hitId, c.entity.id);

    // Full render pass succeeds without throwing
    renderer.render(city.world, entities);
  } finally {
    globalThis.document = origDoc;
  }
});

function withTerrain(action){
  const original=globalThis.document;
  globalThis.document={createElement:()=>mockCanvas()};
  try{
    const world={width:16,height:12,seed:1337,revision:0,map:new Uint8Array(16*12).fill(TILE_FLOOR)};
    const renderer=new Tactical2DRenderer(null);
    const pixels=()=>renderer._ensureTerrainCanvas(world).getContext('2d').image.data.slice();
    action({world,renderer,pixels});
  }finally{globalThis.document=original;}
}

test('tactical grass shares its palette with hills and dirt roads independently of grass height',()=>withTerrain(({world,renderer,pixels})=>{
  const initial=pixels(),atlas=renderer._grassPalette.atlas;
  for(const tile of [TILE_HILL,TILE_ROAD_GRASS,TILE_ROAD_HILL]){
    world.map.fill(tile);world.revision++;
    assert.deepEqual(pixels(),initial,'natural grass colors must continue through hills and unpaved roads');
    assert.equal(renderer._grassPalette.atlas,atlas,'paving and terrain surface revisions reuse the palette');
  }
  world.nature={grass:{heights:new Uint8Array(16*12).fill(255),types:new Uint8Array(16*12).fill(4)}};
  world.revision++;
  assert.deepEqual(pixels(),initial,'growth height and grass type do not recolor the terrain');
}));

test('tactical palette and canvas caches follow seed, shore, map, size and world changes',()=>withTerrain(({world,renderer,pixels})=>{
  const original=pixels(),ctx=renderer._terrainCanvas.getContext('2d');
  pixels();assert.equal(ctx.paints,1,'an unchanged world keeps its cached canvas');
  world.seed=42;
  assert.notDeepEqual(pixels(),original,'seed changes repaint the terrain without requiring another revision');
  let atlas=renderer._grassPalette.atlas;
  world.map.fill(TILE_WATER,0,world.width);world.waterTopologyRevision=1;
  pixels();assert.notEqual(renderer._grassPalette.atlas,atlas,'shoreline changes refresh moisture colors');
  atlas=renderer._grassPalette.atlas;world.map=world.map.slice();pixels();
  assert.notEqual(renderer._grassPalette.atlas,atlas,'replacement maps get their own atlas');
  atlas=renderer._grassPalette.atlas;world.width=8;world.height=8;pixels();
  assert.notEqual(renderer._grassPalette.atlas,atlas);
  assert.equal(renderer._terrainCanvas.width,32);assert.equal(renderer._terrainCanvas.height,32);
  atlas=renderer._grassPalette.atlas;
  renderer._ensureTerrainCanvas({...world});
  assert.notEqual(renderer._grassPalette.atlas,atlas,'different worlds never inherit a cached palette');
}));

test('tactical grass interpolates within cells and across their borders while other surfaces keep their colors',()=>withTerrain(({world,renderer,pixels})=>{
  world.width=world.height=2;world.map=new Uint8Array(4);
  const data=new Uint8Array([80,100,30,255,180,140,60,255,80,100,30,255,180,140,60,255]);
  renderer._grassPalette={world,map:world.map,seed:world.seed,width:2,height:2,waterRevision:undefined,atlas:{width:2,height:2,data}};
  const result=pixels();
  // Remove the deterministic pixel grain to inspect the underlying gradient.
  const red=x=>{
    const n=(((Math.imul(x*374761393,1274126177))>>>0)%100)/100;
    return result[x*4]-(n<.2?-10:n>.85?10:0);
  };
  assert.deepEqual([red(2),red(3),red(4),red(5)],[89,113,137,161],'a linear atlas must have equal steps across the tile boundary');
  for(const [tile,expected] of [[TILE_SAND,[203,185,130]],[TILE_ROAD_GRASS_STONE,[84,88,93]],[TILE_WATER,[43,92,126]]]){
    world.map.fill(tile);world.revision++;
    const actual=pixels();
    assert.deepEqual(Array.from(actual.slice(0,3)),expected.map(value=>Math.round(value*(tile===TILE_WATER?1:.96))-10));
  }
}));
