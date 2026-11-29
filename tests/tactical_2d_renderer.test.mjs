import test from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './helpers/city.mjs';
import { Tactical2DRenderer } from '../js/tactical_2d_renderer.js';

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
    putImageData() {},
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
