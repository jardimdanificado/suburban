import { isMobileDevice } from './options.js';

export const DEFAULT_SETTLEMENT_PRESET = 'growing';
export const WORLD_PRESETS = { archipelago: { id: 0, label: 'Arquipélago' }, continent: { id: 1, label: 'Continente' }, highlands: { id: 2, label: 'Terras altas' }, coastal: { id: 3, label: 'Planície costeira' }, islands: { id: 4, label: 'Ilhas oceânicas' }, delta: { id: 5, label: 'Costa recortada' } };
export const DEFAULT_ARCHITECTURE_REGION = 'legacy';
export const ARCHITECTURE_REGION_OPTIONS = Object.freeze({
  legacy: 'Seleção padrão do jogo',
  sao_luis: 'São Luís · Maranhão',
  amsterdam: 'Amsterdam · Países Baixos',
  recife: 'Recife · Maurícia',
  new_amsterdam: 'Nova Amsterdam · Nova York',
  comparative: 'Tipologias comparativas · Caribe',
});
export function randomWorldPreset() {
  const keys = Object.keys(WORLD_PRESETS);
  return keys[Math.floor(Math.random() * keys.length)];
}
export function randomSettlementPreset() {
  const keys = ['frontier', 'minimal', 'growing', 'developed'];
  return keys[Math.floor(Math.random() * keys.length)];
}
export function randomWorldSeed() {
  const values = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(values);
  else values[0] = Math.floor(Math.random() * 0x100000000);
  return values[0] % 2147483646 + 1;
}
export function resolveWorldSettings(params = new URLSearchParams()) {
  const raw = params.get('seed');
  const parsed = raw !== null && /^\d+$/.test(raw) ? Number(raw) : NaN;
  const seed = Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= 2147483647 ? parsed : randomWorldSeed();
  const requested = params.get('terrain');
  const preset = Object.hasOwn(WORLD_PRESETS, requested) ? requested : 'archipelago';
  const rawPopulation = params.get('population');
  const parsedPopulation = rawPopulation !== null && /^\d+$/.test(rawPopulation) ? Number(rawPopulation) : NaN;
  const defaultPop = isMobileDevice() ? 256 : 512;
  const population = Number.isSafeInteger(parsedPopulation) && parsedPopulation >= 1 && parsedPopulation <= 2000 ? parsedPopulation : defaultPop;
  const rawSize=params.get('size'),parsedSize=rawSize!==null&&/^\d+$/.test(rawSize)?Number(rawSize):NaN;
  const size=Number.isSafeInteger(parsedSize)&&parsedSize>=128&&parsedSize<=1024?parsedSize:128;
  const requestedArchitecture=params.get('architecture');
  const architectureRegion=Object.hasOwn(ARCHITECTURE_REGION_OPTIONS,requestedArchitecture)?requestedArchitecture:DEFAULT_ARCHITECTURE_REGION;
  return { seed, preset, presetId: WORLD_PRESETS[preset].id, population, size, architectureRegion };
}
