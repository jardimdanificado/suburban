import test from 'node:test';
import assert from 'node:assert/strict';
import { CityUI } from '../js/city_ui.js';
import { ManagementCanvasUI } from '../js/management_ui.js';
import { CityStateGraph, bindCityState } from '../js/city_state.js';
import { setup } from './helpers/city.mjs';

function uiHarness(city, width = 1200, height = 1800) {
  const ctx = new Proxy({}, { get: (_, key) => key === 'canvas' ? {} : () => {} });
  globalThis.window = { innerWidth: width, innerHeight: height, devicePixelRatio: 1 };
  globalThis.document = {
    createElement: () => ({
      style: {},
      value: '',
      maxLength: 0,
      handlers: {},
      setAttribute() {},
      addEventListener(type, handler) { this.handlers[type] = handler; },
      append() {},
      getContext: () => ctx,
    }),
  };
  const canvas = { clientWidth: width, clientHeight: height, getContext: () => ctx };
  const ui = new ManagementCanvasUI(canvas), labels = [];
  const originalText = ui.text.bind(ui);
  ui.text = (value, ...args) => { labels.push(String(value)); originalText(value, ...args); };
  const inspector = new CityUI({ city, root: { append() {} }, select: entity => inspector.setSelection(entity), camera() {} });
  const draw = () => { labels.length = 0; ui.beginFrame(); inspector.draw(ui); };
  return { inspector, labels, draw };
}

test('artist renown and legacy share one uncapped score that transitions from Renome to Legado after death', () => {
  const city = setup({ starter: true, population: 24 });
  const artist = city.citizens[0];
  const observer = city.citizens[1];
  const artistDisplayName = artist.entity.properties.name;

  const piece = city.justice.createArtwork({
    kind: 'statue',
    message: 'Homenagem eterna',
    creatorId: artist.id,
    x: 10.5,
    y: 10.5,
  });
  assert.ok(piece);
  assert.equal(piece.creatorName, artistDisplayName);

  for (let i = 0; i < 6; i++) {
    const work = city.justice.createArtwork({
      kind: 'painting',
      message: `Obra #${i + 1}`,
      creatorId: artist.id,
      x: 11 + i,
      y: 10.5,
    });
    work.viewCount = 450;
    work.positiveOpinions = 380;
    work.demand = 150;
    work.impactSum = 220;
  }

  const profileAlive = city.justice.artistProfile(artist.id);
  assert.equal(profileAlive.deceased, false);
  assert.equal(profileAlive.stageLabel, 'Renome');
  assert.equal(profileAlive.renown, profileAlive.score);
  assert.equal(profileAlive.legacy, profileAlive.score);
  assert(profileAlive.score > 1000, `expected uncapped score > 1000, got ${profileAlive.score}`);

  const valueHigh = city.justice.artworkValue(piece);
  assert(valueHigh > piece.baseValue);
  assert(Number.isSafeInteger(valueHigh));

  // Advance 45 days without any 20-day ceiling: surviving works keep deepening legacy.
  piece.viewCount = 25;
  piece.positiveOpinions = 20;
  city.minute += 45 * 1440;
  const after45Days = city.justice.artistProfile(artist.id).score;
  city.minute += 60 * 1440;
  const after105Days = city.justice.artistProfile(artist.id).score;
  assert(after105Days > after45Days, 'surviving works should continue growing score past 20 days');

  // Artist dies: name and accumulated score survive as eternal Legado.
  assert.equal(city.life.die(artist, 'velhice'), true);
  const profileDead = city.justice.artistProfile(artist.id);
  assert.equal(profileDead.deceased, true);
  assert.equal(profileDead.stageLabel, 'Legado');
  assert.equal(profileDead.score, after105Days);
  assert.equal(city.justice.artistName(artist.id), artistDisplayName);

  // Posthumous appreciation of surviving works still adds to their eternal legacy.
  city.justice.observeArtwork(observer, piece, { acceptance: 0.9, effect: 1.5 });
  const afterPosthumousView = city.justice.artistProfile(artist.id).score;
  assert(afterPosthumousView > profileDead.score);
});

test('destroyed works freeze survival time while preserving past echo, and ads, campaigns, and plagiarists earn nothing', () => {
  const city = setup({ starter: true, population: 12 });
  const [author, buyer, plagiarist, advertiser] = city.citizens;
  city.accounts.get(buyer.accountId).balance = 500000;
  city.accounts.get(plagiarist.accountId).balance = 500000;

  const original = city.justice.createArtwork({
    kind: 'painting',
    message: 'Mural original',
    creatorId: author.id,
    x: 12.5,
    y: 12.5,
  });
  city.justice.observeArtwork(buyer, original, { acceptance: 0.9, effect: 1.4 });
  const baseAuthorScore = city.justice.artistProfile(author.id).score;

  // Commercial ad and campaign banner do not make advertiser an artist.
  city.justice.createArtwork({
    kind: 'banner',
    message: 'Compre hoje',
    creatorId: advertiser.id,
    commercial: true,
    x: 13.5,
    y: 12.5,
  });
  city.justice.registerCampaignDecoration({
    id: 99,
    kind: 'banner',
    candidateId: advertiser.id,
    candidateName: advertiser.entity.properties.name,
    partyId: 1,
    partyName: 'Partido',
    partyNumber: 10,
    color: '#ffffff',
    entity: { x: 14.5, y: 12.5 },
  }, advertiser.id);
  const adProfile = city.justice.artistProfile(advertiser.id);
  assert.equal(adProfile.works.length, 0);
  assert.equal(adProfile.score, 0);

  // Purchase, licensed shirt, narrative reply, and pirated copy add echo to author, not to plagiarist.
  assert.equal(city.justice.transferArtworkOwnership(original.id, buyer.id), true);
  assert.ok(city.justice.printArtworkOnShirt(original.id, buyer.id));
  city.gigs.sidewalkArtworkPoint = () => ({ x: 15.5, y: 12.5 });
  const copy = city.justice.copyArtwork(original.id, plagiarist.id, { forgery: true });
  assert.ok(copy);
  assert.equal(city.justice.artistProfile(plagiarist.id).works.length, 0);
  assert.equal(city.justice.artistProfile(plagiarist.id).score, 0);

  const response = city.justice.createArtwork({
    kind: 'painting',
    message: 'Resposta à obra',
    creatorId: buyer.id,
    x: 16.5,
    y: 12.5,
    narrative: {
      mode: 'invented',
      title: 'Réplica pública',
      description: 'Contraponto',
      responseToArtId: original.id,
    },
  });
  assert.ok(response);

  const echoedScore = city.justice.artistProfile(author.id).score;
  assert(echoedScore > baseAuthorScore);

  // Destroying the original freezes its survival time at destroyedAt without erasing prior echo.
  original.entity.destroyed = true;
  original.destroyedAt = city.minute;
  const atDestruction = city.justice.artistProfile(author.id).score;
  city.minute += 30 * 1440;
  const thirtyDaysAfterDestruction = city.justice.artistProfile(author.id).score;
  assert.equal(thirtyDaysAfterDestruction, atDestruction);
});

test('urban-art UI unifies renown and legacy into one ranking and preserves deceased artist names across snapshots', () => {
  const city = setup({ starter: true, population: 12 });
  const [living, deceased, observer] = city.citizens;
  const deceasedName = deceased.entity.properties.name;

  const deadWork = city.justice.createArtwork({
    kind: 'monument',
    message: 'Memória viva',
    creatorId: deceased.id,
    x: 9.5,
    y: 9.5,
  });
  const liveWork = city.justice.createArtwork({
    kind: 'painting',
    message: 'Tela atual',
    creatorId: living.id,
    x: 10.5,
    y: 9.5,
  });
  city.justice.observeArtwork(observer, deadWork, { acceptance: 0.9, effect: 1.5 });
  city.justice.observeArtwork(observer, liveWork, { acceptance: 0.8, effect: 1.0 });
  city.life.die(deceased, 'velhice');

  // Verify snapshot/restore retains creatorName and Legado state.
  const sender = new CityStateGraph(), receiver = new CityStateGraph();
  const restored = receiver.apply(sender.encode({ city })).city;
  bindCityState(restored);
  const restoredDeadProfile = restored.justice.artistProfile(deceased.id);
  assert.equal(restoredDeadProfile.deceased, true);
  assert.equal(restoredDeadProfile.stageLabel, 'Legado');
  assert.equal(restored.justice.artistName(deceased.id), deceasedName);

  const h = uiHarness(city);
  h.inspector.openPanel({ tab: 'urban-art', views: { 'urban-art': 'create' } });
  h.inspector.artWorkspace = 'collection';
  h.inspector.selectedArtistId = deceased.id;
  h.inspector.selectedArtworkId = deadWork.id;
  h.draw();

  assert(h.labels.includes('RENOME E LEGADO'));
  assert(!h.labels.includes('RANKING DE LEGADO'));
  assert(h.labels.includes(`OBRAS DE ${deceasedName}`));

  const tables = [], kvs = [];
  const spyPanel = {
    x: 0, y: 0, w: 600, top: 0, bottom: 2000, ui: { ctx: {} },
    metrics() {}, heading() {}, note() {}, links() {}, space() {},
    button() {}, buttons() {}, record() {}, visible: () => false,
    kv: (k, v) => kvs.push([k, v]),
    table: (cols, rows) => tables.push({ cols: cols.map(c => c.label), rows: rows.map(r => r.cells) }),
  };
  h.inspector.urbanArt(spyPanel);
  assert.deepEqual(tables[0].cols, ['Artista', 'Forma', 'Renome / Legado', 'Popularidade', 'Obras']);
  assert(tables[0].rows.some(row => row[0] === deceasedName && row[1] === 'Legado'));
  assert(tables[0].rows.some(row => row[0] === living.entity.properties.name && row[1] === 'Renome'));
  assert(kvs.some(([k, v]) => k === 'Legado / aprovação' && String(v).includes('(em memória)')));

  const inspectorKvs = [];
  const spyInspector = { ...spyPanel, kv: (k, v) => inspectorKvs.push([k, v]) };
  h.inspector.artworkInspector(spyInspector, deadWork);
  assert(inspectorKvs.some(([k, v]) => k === 'Artista' && v === deceasedName));
  assert(inspectorKvs.some(([k, v]) => k === 'Legado do artista' && String(v).includes('em memória')));
});
