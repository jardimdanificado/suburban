import test from 'node:test';
import assert from 'node:assert/strict';
import { WindowManager } from '../js/window_manager.js';
import { CityDesktop } from '../js/city_desktop.js';
import { ManagementCanvasUI } from '../js/management_ui.js';
import { UIPage } from '../js/city_ui_widgets.js';
import { CharacterGameUI } from '../js/character_game_ui.js';
import { setup } from './helpers/city.mjs';

function mockEnv(width = 390, height = 844, coarse = true) {
  const ctx = new Proxy({}, {
    get: (target, key) => key in target ? target[key] : key === 'measureText' ? (s) => ({ width: String(s).length * 7 }) : () => {},
  });
  globalThis.window = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: 1,
    matchMedia: (q) => ({ matches: coarse && q.includes('coarse') }),
  };
  globalThis.document = {
    activeElement: null,
    createElement: () => ({
      style: {}, value: '', handlers: {}, hidden: false,
      setAttribute() {}, addEventListener(k, v) { this.handlers[k] = v; },
      append() {}, remove() { this.removed = true; }, focus() {}, getContext: () => ctx,
    }),
  };
  return ctx;
}

test('WindowManager expands resize hitbox on touch and auto-maximizes narrow touch windows', () => {
  mockEnv(390, 844, true);
  const m = new WindowManager({ width: 390, height: 844 });
  const w = m.open({ id: 'a', width: 500, height: 480 });
  assert.equal(w.maximized, true);
  assert.equal(w.w, 382);
  m.maximize('a');
  assert.equal(w.maximized, false);
  // 20px inside bottom-right corner is outside desktop 14x14 handle, but inside touch 28x28 handle
  assert.equal(m.resizeAt(w, w.x + w.w - 22, w.y + w.h - 22, false), false);
  assert.equal(m.resizeAt(w, w.x + w.w - 22, w.y + w.h - 22, true), true);
  const cam = m.open({ id: 'free-camera-touch-controls', width: 300, height: 160 });
  assert.equal(cam.maximized, false);
});

test('UIPage detects coarse pointer in landscape and enlarges checkbox tap height', () => {
  const ctx = mockEnv(900, 420, true);
  const ui = new ManagementCanvasUI({ style: {}, clientWidth: 900, clientHeight: 420, getContext: () => ctx });
  const p = new UIPage(ui, 10, 10, 200, 0, 400);
  assert.equal(p.touch(), true);
  p.checkbox('Ativar', false, () => {});
  assert.equal(ui.regions.at(-1).h, 27);
});

test('CityDesktop supports touch menu scrolling, wide scrollbar drag, titlebar touchRect and tooltips', () => {
  const ctx = mockEnv(1000, 180, true);
  const city = setup();
  const ui = new ManagementCanvasUI({ style: {}, clientWidth: 1000, clientHeight: 180, getContext: () => ctx });
  const desktop = new CityDesktop({ city, root: { append() {} }, select() {}, camera() {} });
  const draw = () => { ui.beginFrame(); desktop.drawChrome(ui); desktop.draw(ui); };

  // Titlebar close button has expanded vertical touchRect
  desktop.openModule('people');
  draw();
  const win = desktop.manager.active;
  const closeYBelow = win.y + 23;
  const closeX = win.x + win.w - 10;
  assert.equal(ui.hitTest(closeX, closeYBelow, { touch: false })?.label, undefined);
  assert.match(ui.hitTest(closeX, closeYBelow, { touch: true }).label, /^Fechar:/);

  // Wide 24px scrollbar hit on touch
  const z = win.state.zones.find((zone) => zone.max > 0);
  assert(z);
  assert.equal(desktop.pointerDown(z.x + z.w - 18, z.y + 20, { touch: true }), true);
  desktop.pointerMove(z.x + z.w - 18, z.y + 80, { touch: true });
  desktop.pointerUp();
  assert(win.state.scrolls[z.key] > 0);

  // Touch drag inside open menu scrolls instead of hover-switching
  desktop.setMenu('windows');
  draw();
  const b = desktop.menuBounds;
  assert(b.max > 0);
  assert.equal(desktop.pointerDown(b.x + 20, b.y + 40, { touch: true }), false);
  desktop.pointerMove(b.x + 20, b.y + 10, { touch: true });
  assert.equal(desktop.pointerUp(), true);
  assert(desktop.menuScroll > 0);

  // Long-press toolbar tooltip stays visible on next draw
  desktop.closeMenu();
  assert.equal(desktop.showTouchTooltip(desktop.menuBarRegions[1].x + 5, 10), true);
  draw();
  assert.equal(desktop.tooltipElement.hidden, false);
});

test('CharacterGameUI worldMenu scrolls via touch drag without triggering selection', () => {
  const ctx = mockEnv(900, 600, true);
  const city = setup();
  const ui = new ManagementCanvasUI({ style: {}, clientWidth: 900, clientHeight: 600, getContext: () => ctx });
  const gameUI = new CharacterGameUI({ getCity: () => city, root: { append() {} }, onAction() {} });
  gameUI.worldMenu = {
    x: 100, y: 100, offset: 0, index: 0, keyboard: false,
    bounds: { x: 100, y: 100, w: 220, h: 180, header: 44, rows: 4, total: 10 },
  };
  assert.equal(gameUI.pointerDown(150, 180, 0, ui, { touch: true }), true);
  gameUI.pointerMove(150, 120, { touch: true });
  assert.equal(gameUI.pointerUp(150, 120, 0, ui, { touch: true }), true);
  assert(gameUI.worldMenu.offset > 0);
});
