import test from 'node:test';
import assert from 'node:assert/strict';
import { CityDesktop } from '../js/city_desktop.js';
import { CityUI } from '../js/city_ui.js';
import { globalSearchRecords, searchGlobal, activateGlobalResult } from '../js/city_global_search.js';
import { ManagementCanvasUI } from '../js/management_ui.js';
import { renderMarket } from '../js/city_wealth_ui.js';
import { collectUnifiedGigs } from '../js/city_gigs_ui.js';
import { setup, totalMoney } from './helpers/city.mjs';

function domHarness(width = 1440, height = 900) {
  const ctx = new Proxy(
    {
      canvas: { width: 0, height: 0 },
      getImageData: () => ({ data: new Uint8ClampedArray(0) }),
      getTransform: () => ({ transformPoint: point => point }),
    },
    {
      get: (target, key) => (key in target ? target[key] : key === 'measureText' ? s => ({ width: String(s).length * 7 }) : () => {}),
    }
  );
  globalThis.window = { innerWidth: width, innerHeight: height, devicePixelRatio: 1, location: { search: '' } };
  globalThis.document = {
    activeElement: null,
    createElement: tag => ({
      tagName: String(tag).toUpperCase(),
      style: {},
      children: [],
      handlers: {},
      attrs: {},
      value: '',
      hidden: false,
      classList: { toggle() {} },
      setAttribute(k, v) { this.attrs[k] = v; },
      append(...els) { for (const el of els) { el.parentElement = this; this.children.push(el); } },
      replaceChildren(...els) { this.children = []; this.append(...els); },
      addEventListener(k, v) { this.handlers[k] = v; },
      focus() {},
      select() {},
      scrollIntoView() {},
      getContext: () => ctx,
    }),
  };
  const city = setup({ starter: true, funded: true, population: 24 });
  const ui = new ManagementCanvasUI({ style: {}, clientWidth: width, clientHeight: height, getContext: () => ctx });
  const desktop = new CityDesktop({ city, root: document.createElement('div'), select: entity => desktop.setSelection(entity), camera() {} });
  const draw = () => { ui.beginFrame(); desktop.drawChrome(ui); desktop.draw(ui); };
  return { city, ui, desktop, draw };
}

function mockPage() {
  const headings = [], notes = [], kvs = [], metrics = [], buttons = [], records = [];
  const page = {
    heading: s => headings.push(s),
    note: s => notes.push(s),
    kv: (k, v) => kvs.push([k, v]),
    metrics: m => metrics.push(m),
    meters() {},
    button: (label, click) => buttons.push({ label, click }),
    buttons: items => buttons.push(...items),
    record: (title, subtitle, click, selected, extra) => records.push({ title, subtitle, click, extra }),
    table() {},
  };
  return { page, headings, notes, kvs, metrics, buttons, records };
}

test('collectUnifiedGigs categorizes all gig types and filters informal freight hauls accurately', () => {
  const city = setup({ starter: true, funded: true, population: 24 });
  const building = city.buildings.find(b => b.constructionKind !== 'open-air' && b.units?.length);
  const [worker, beneficiary] = city.citizens.filter(c => city.society.isAdult(c));
  const otherBuilding = city.buildings.find(b => b.id !== building.id && b.door) || building;

  city.gigs.jobs.push(
    { id: 1, accountId: 'gig:1', payerAccountId: building.accountId, buildingId: building.id, kind: undefined, scope: 'interior', fee: 900, status: 'open', workerId: null, progress: 0, required: 24, createdAt: 10, completedAt: null },
    { id: 2, accountId: 'gig:2', payerAccountId: building.accountId, buildingId: building.id, kind: 'masonry', scope: 'interior', fee: 1200, status: 'working', workerId: worker.id, progress: 12, required: 32, createdAt: 12, startedAt: 14, completedAt: null },
    { id: 3, accountId: 'gig:3', payerAccountId: beneficiary.accountId, buildingId: building.id, beneficiaryId: beneficiary.id, kind: 'elder-care', scope: 'interior', fee: 1500, status: 'completed', workerId: worker.id, completedBy: worker.id, progress: 40, required: 40, createdAt: 15, completedAt: 55 },
    { id: 4, accountId: 'gig:4', payerAccountId: building.accountId, buildingId: building.id, kind: 'gardening', scope: 'outdoor', fee: 1800, status: 'open', workerId: null, progress: 0, required: 18, createdAt: 16, completedAt: null },
    { id: 5, accountId: 'gig:5', payerAccountId: building.accountId, buildingId: building.id, kind: 'substitute-teacher', scope: 'interior', fee: 2000, status: 'open', workerId: null, progress: 0, required: 90, createdAt: 17, completedAt: null },
    { id: 6, accountId: 'gig:6', payerAccountId: building.accountId, buildingId: building.id, kind: 'baking-assistant', scope: 'interior', fee: 1100, status: 'open', workerId: null, progress: 0, required: 32, createdAt: 18, completedAt: null },
    { id: 7, accountId: 'gig:7', payerAccountId: building.accountId, buildingId: building.id, kind: 'art-installation', scope: 'outdoor', fee: 2400, status: 'cancelled', cancelReason: 'sem saldo', workerId: null, progress: 0, required: 12, createdAt: 19, completedAt: 25, advertisement: { format: 'poster' }, artwork: { kind: 'banner', message: 'Promoção' } }
  );
  worker.deliveryLeg = 'delivery';
  city.logistics.shipments.push(
    { id: 101, carrierId: null, fee: 350, driverId: null, informalDriverId: null, status: 'waiting', good: 'pao', quantity: 3, seller: building, buyer: otherBuilding, payerAccountId: otherBuilding.accountId, createdAt: 20 },
    { id: 102, carrierId: null, fee: 450, driverId: worker.id, informalDriverId: worker.id, status: 'in-transit', good: 'trigo', quantity: 5, seller: building, buyer: otherBuilding, payerAccountId: otherBuilding.accountId, createdAt: 21 },
    { id: 103, carrierId: null, fee: 500, driverId: worker.id, informalDriverId: worker.id, status: 'delivered', good: 'madeira', quantity: 2, seller: building, buyer: otherBuilding, payerAccountId: otherBuilding.accountId, createdAt: 8, completedAt: 30 },
    { id: 104, carrierId: building.id, fee: 600, driverId: null, informalDriverId: null, status: 'waiting', good: 'pedra', quantity: 4, seller: building, buyer: otherBuilding, createdAt: 22 },
    { id: 105, carrierId: null, fee: 0, driverId: null, informalDriverId: null, status: 'waiting', good: 'pedra', quantity: 1, seller: building, buyer: otherBuilding, createdAt: 23 },
    { id: 106, carrierId: null, fee: 250, driverId: worker.id, informalDriverId: null, status: 'in-transit', good: 'pedra', quantity: 1, seller: building, buyer: otherBuilding, createdAt: 24 }
  );

  const items = collectUnifiedGigs(city);
  assert.equal(items.length, 10);
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  assert.equal(byId['gig:1'].category, 'cleaning');
  assert.equal(byId['gig:2'].category, 'repair');
  assert.equal(byId['gig:3'].category, 'care');
  assert.equal(byId['gig:4'].category, 'garden');
  assert.equal(byId['gig:5'].category, 'teaching');
  assert.equal(byId['gig:6'].category, 'production');
  assert.equal(byId['gig:7'].category, 'art');
  assert.match(byId['gig:7'].service, /Anúncio comercial/);
  assert.equal(byId['haul:101'].category, 'haul');
  assert.equal(byId['haul:101'].status, 'open');
  assert.equal(byId['haul:102'].status, 'working');
  assert.match(byId['haul:102'].subtitle, /a caminho do destino/);
  assert.equal(byId['haul:103'].status, 'completed');
  assert.equal(byId['haul:104'], undefined);
  assert.equal(byId['haul:105'], undefined);
  assert.equal(byId['haul:106'], undefined);
  assert.equal(items[0].status, 'working');
});

test('renderMarket gigs tab filters, paginates, opens details and navigates without mutating city', () => {
  const city = setup({ starter: true, funded: true, population: 24 });
  const building = city.buildings.find(b => b.constructionKind !== 'open-air' && b.units?.length);
  const other = city.buildings.find(b => b.id !== building.id && b.door) || building;
  const worker = city.citizens.find(c => city.society.isAdult(c));
  const before = totalMoney(city);

  for (let i = 1; i <= 22; i++) {
    city.gigs.jobs.push({
      id: i,
      accountId: `gig:${i}`,
      payerAccountId: building.accountId,
      buildingId: building.id,
      kind: i === 22 ? 'masonry' : 'cleaning',
      scope: 'interior',
      fee: 500 + i,
      status: i === 22 ? 'working' : 'open',
      workerId: i === 22 ? worker.id : null,
      progress: i === 22 ? 10 : 0,
      required: 24,
      createdAt: 100 + i,
      completedAt: null,
    });
  }
  city.logistics.shipments.push({
    id: 88,
    carrierId: null,
    fee: 420,
    driverId: worker.id,
    informalDriverId: worker.id,
    status: 'in-transit',
    good: 'trigo',
    quantity: 4,
    seller: building,
    buyer: other,
    payerAccountId: other.accountId,
    routeLength: 14,
    createdAt: 150,
  });

  const navCalls = [], citizenCalls = [], buildingCalls = [], cameraCalls = [];
  const ui = {
    city,
    query: '',
    marketGigId: null,
    marketGigStatus: 'all',
    marketGigCategory: 'all',
    marketGigPage: 0,
    wealthAccountId: null,
    wealthLocationId: null,
    wealthGoodId: null,
    marketSaleId: null,
    view: () => 'gigs',
    matches: text => !ui.query || String(text).toLowerCase().includes(ui.query.toLowerCase()),
    remember() {},
    resetScroll() {},
    camera: (x, y) => cameraCalls.push([x, y]),
    openCitizen: id => citizenCalls.push(id),
    openBuilding: id => buildingCalls.push(id),
    openPanel: payload => { navCalls.push(payload); Object.assign(ui, payload); },
    section() {},
  };

  let mock = mockPage();
  renderMarket(ui, mock.page);
  assert(mock.headings.includes('BICOS E SERVIÇOS AUTÔNOMOS'));
  assert.equal(mock.records.length, 20);
  assert.equal(mock.metrics[0][0][1], 21);
  assert.equal(mock.metrics[0][1][1], 2);

  mock.buttons.find(b => b.label === 'PRÓXIMOS ›').click();
  assert.equal(ui.marketGigPage, 1);
  mock = mockPage();
  renderMarket(ui, mock.page);
  assert.equal(mock.records.length, 3);

  mock.buttons.find(b => b.label === 'Entregas').click();
  assert.equal(ui.marketGigCategory, 'haul');
  assert.equal(ui.marketGigPage, 0);
  mock = mockPage();
  renderMarket(ui, mock.page);
  assert.equal(mock.records.length, 1);
  assert.match(mock.records[0].title, /Frete #88/);

  mock.records[0].click();
  assert.equal(ui.marketGigId, 'haul:88');
  mock = mockPage();
  renderMarket(ui, mock.page);
  assert(mock.buttons.some(b => b.label === 'VER TRABALHADOR'));
  assert(mock.buttons.some(b => b.label === 'VER FRETE #88'));
  assert(mock.buttons.some(b => b.label === 'CONTA DO CONTRATANTE'));

  mock.buttons.find(b => b.label === 'LOCALIZAR NO MAPA').click();
  mock.buttons.find(b => b.label === 'VER TRABALHADOR').click();
  mock.buttons.find(b => b.label === 'VER ORIGEM').click();
  mock.buttons.find(b => b.label === 'VER FRETE #88').click();
  assert.equal(cameraCalls.length, 1);
  assert.equal(citizenCalls[0], worker.id);
  assert.equal(buildingCalls[0], building.id);
  assert.equal(navCalls.at(-1).tab, 'transport');
  assert.equal(navCalls.at(-1).selectedShipmentId, 88);

  mock.buttons.find(b => b.label === 'CONTA DO CONTRATANTE').click();
  assert.equal(ui.marketGigId, null);
  assert.equal(ui.wealthAccountId, other.accountId);
  mock = mockPage();
  renderMarket(ui, mock.page);
  assert(mock.buttons.some(b => b.label === '‹ VOLTAR AO MERCADO'));
  assert.equal(totalMoney(city), before);
});

test('legacy tabs expose shortcuts to unified panel and market/gigs works in CityDesktop at desktop and phone widths', () => {
  for (const width of [1440, 390]) {
    const h = domHarness(width);
    const building = h.city.buildings.find(b => b.constructionKind !== 'open-air' && b.units?.length);
    h.city.gigs.jobs.push({ id: 50, accountId: 'gig:50', payerAccountId: building.accountId, buildingId: building.id, kind: 'repair', scope: 'interior', fee: 1400, status: 'open', workerId: null, progress: 0, required: 24, createdAt: 50, completedAt: null });

    const state = h.desktop.openDestination('market', 'gigs');
    assert.doesNotThrow(h.draw);
    for (const r of h.ui.regions) assert(r.x >= 0 && r.x + r.w <= width, `overflow at ${width}: ${r.label}`);

    const detached = state.openCurrentInWindow();
    assert.equal(detached.view(), 'gigs');
    const win = h.desktop.manager.find(detached.windowId);
    assert.equal(win.title, 'Mercado e riquezas · Bicos');

    const sanState = h.desktop.openDestination('sanitation', 'gigs');
    h.draw();
    const shortcut = h.ui.regions.findLast(r => r.label?.toLocaleLowerCase('pt-BR') === 'abrir painel unificado de bicos');
    assert(shortcut, 'sanitation/gigs shortcut visible');
    shortcut.onClick();
    assert.equal(sanState.tab, 'sanitation');
    assert.equal(h.desktop.active.tab, 'market');
    assert.equal(h.desktop.active.view(), 'gigs');
  }

  const { city, desktop, draw } = domHarness(1440);
  const records = globalSearchRecords(desktop);
  const gigPanel = searchGlobal(records, 'mercado bicos', 'Painel').find(r => r.route.tab === 'market' && r.route.view === 'gigs');
  assert(gigPanel);
  const state = desktop.openDestination('market', 'gigs', { marketGigId: 'gig:1' });
  activateGlobalResult(desktop, gigPanel);
  assert.equal(state.view(), 'gigs');
  assert.equal(state.marketGigId, null);
  assert.doesNotThrow(draw);

  const mock = mockPage();
  CityUI.prototype.transport.call({ city, view: () => 'informal', openPanel: payload => mock.buttons.push(payload) }, mock.page);
  const transportShortcut = mock.buttons.find(b => b.label === 'ABRIR PAINEL UNIFICADO DE BICOS');
  assert(transportShortcut);
  transportShortcut.click();
  assert.equal(mock.buttons.at(-1).tab, 'market');
  assert.equal(mock.buttons.at(-1).views.market, 'gigs');

  const minimalPage = { metrics() {}, heading() {}, note() {}, table() {}, record() {} };
  assert.doesNotThrow(() => CityUI.prototype.transport.call({ city, view: () => 'informal', openPanel() {} }, minimalPage));
  assert.doesNotThrow(() => CityUI.prototype.sanitation.call({ city, view: () => 'gigs', openBuilding() {}, openPanel() {} }, minimalPage));

  const rootState = desktop.openDestination('market', 'gigs', { marketGigStatus: 'working', marketGigCategory: 'repair' });
  rootState.remember();
  rootState.marketGigId = 'gig:50';
  rootState.back();
  assert.equal(rootState.marketGigId, null);
  assert.equal(rootState.marketGigStatus, 'working');
  assert.equal(rootState.marketGigCategory, 'repair');
});
