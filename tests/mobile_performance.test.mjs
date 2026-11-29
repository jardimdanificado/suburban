import test from 'node:test';
import assert from 'node:assert/strict';
import { OptionsPanel, isMobileDevice } from '../js/options.js';
import { terrainZoomDetail } from '../js/terrain_zoom_detail.js';
import { resolveWorldSettings } from '../js/world_settings.js';

function makeRendererMock() {
  return {
    shadowsEnabled: true,
    wireframeMode: 0,
    graphicOptions: {},
    mobilePerformanceMode: false,
    postEffectsEnabled: true,
    setResolutionScale(value) { this.scaleFactor = value; },
    setTerrainOptimizations(value) { this.terrainOptimizationsEnabled = value; },
    setMobilePerformanceMode(value) { this.mobilePerformanceMode = !!value; },
    toggleShadows() { this.shadowsEnabled = !this.shadowsEnabled; },
    setShadowQuality(value) { this.shadowQuality = value; },
    toggleWireframe() { this.wireframeMode = (this.wireframeMode + 1) % 3; },
    setGraphicOptions(value) { Object.assign(this.graphicOptions, value); },
  };
}

test('OptionsPanel applies and migrates lightweight defaults on mobile devices', () => {
  const prevWindow = globalThis.window;
  try {
    globalThis.window = {
      innerWidth: 390,
      innerHeight: 844,
      matchMedia: (q) => ({ matches: q === '(pointer: coarse)' }),
    };
    assert.equal(isMobileDevice(), true);

    // Simulate an existing mobile user who previously had desktop-heavy defaults saved.
    let saved = JSON.stringify({ resolution: 0.5, shadows: true, postEffects: true, normalMaps: true, anisotropy: 4 });
    const storage = { getItem: () => saved, setItem: (_k, v) => { saved = v; } };
    const renderer = makeRendererMock();
    const panel = new OptionsPanel({ renderer, time: { setFastForwardEnabled() {} }, step() {}, storage });

    assert.equal(renderer.mobilePerformanceMode, true);
    assert.equal(renderer.shadowsEnabled, false);
    assert.equal(renderer.postEffectsEnabled, false);
    assert.equal(renderer.graphicOptions.normalMaps, false);
    assert.equal(renderer.graphicOptions.anisotropy, 1);
    assert.equal(renderer.graphicOptions.dofStrength, 'OFF');
    assert.equal(renderer.graphicOptions.chroma, false);
    assert.equal(renderer.graphicOptions.waterReflections, false);
    assert.equal(renderer.graphicOptions.godRays, false);
    assert.equal(renderer.graphicOptions.lensFlare, false);
    assert.equal(renderer.graphicOptions.dust, false);
    assert.equal(renderer.graphicOptions.moonlight, false);
    assert.equal(renderer.graphicOptions.nightLightLimit, 16);
    assert.equal(JSON.parse(saved).mobileDefaultsApplied, true);

    // Subsequent loads respect explicit user overrides (e.g. turning shadows back on).
    panel.apply('shadows', true);
    const panel2 = new OptionsPanel({ renderer: makeRendererMock(), time: { setFastForwardEnabled() {} }, step() {}, storage });
    assert.equal(panel2.values.shadows, true);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('terrainZoomDetail reduces grass and coastal geometry in mobile mode', () => {
  const desktopClose = terrainZoomDetail(1.0, false, false);
  const mobileClose = terrainZoomDetail(1.0, false, true);
  assert.equal(desktopClose.grassAxis, 24);
  assert.equal(desktopClose.smallDetails, true);
  assert.equal(mobileClose.grassAxis, 8);
  assert.equal(mobileClose.smallDetails, false);
  assert(mobileClose.beachSteps < desktopClose.beachSteps);
  assert(mobileClose.foamSteps < desktopClose.foamSteps);

  const mobileMid = terrainZoomDetail(0.65, false, true);
  assert.equal(mobileMid.grassAxis, 4);
  assert.equal(mobileMid.smallDetails, false);
});

test('resolveWorldSettings defaults to 256 population on mobile and 512 on desktop', () => {
  const prevWindow = globalThis.window;
  try {
    globalThis.window = undefined;
    assert.equal(resolveWorldSettings(new URLSearchParams()).population, 512);

    globalThis.window = {
      innerWidth: 390,
      innerHeight: 844,
      matchMedia: (q) => ({ matches: q === '(pointer: coarse)' }),
    };
    assert.equal(resolveWorldSettings(new URLSearchParams()).population, 256);
    assert.equal(resolveWorldSettings(new URLSearchParams('population=400')).population, 400);
  } finally {
    globalThis.window = prevWindow;
  }
});
