import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MainMenu } from '../js/main_menu.js';
import { MusicPlayer } from '../js/music.js';

const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const menuStart = appSource.indexOf('export const mainMenu = new MainMenu({');
const menuEnd = appSource.indexOf('\nconst autoStart =', menuStart);
const createMenu = new Function('MainMenu', 'music', `
  const world = { spawnCenter: { x: 128, y: 128 } }, worldSettings = {};
  const options = {}, renderer3D = {}, time = {}, cinematicSubjects = () => [];
  ${appSource.slice(menuStart, menuEnd).replace('export const', 'const')}
  return mainMenu;
`);
const frameStart = appSource.indexOf('\n  const dt = Math.min((now - previousFrame)', appSource.indexOf('function frame(now)'));
const frameEnd = appSource.indexOf('\n  if (mainMenu.isActive()) {', frameStart);
const frame = new Function('music', 'mainMenu', `
  let previousFrame = 0;
  const now = 16, options = { values: { renderMode: '3d' } }, renderMode = '3d';
  const activeRenderer = () => ({}), updateFreeCameraMovement = () => {};
  const worldNetCoordinator = { prepareForRender() {} };
  ${appSource.slice(frameStart, frameEnd)}
`);

function setup() {
  const timers = [];
  const audio = {
    paused: true, calls: 0, pauses: 0, currentTime: 0,
    addEventListener(type, callback) { this[type] = callback; },
    getAttribute() { return this.src; },
    removeAttribute() { delete this.src; },
    async play() { this.paused = false; this.calls++; },
    pause() { this.paused = true; this.pauses++; },
  };
  let random = 0;
  const music = new MusicPlayer({ audio, tracks: ['a.mp3', 'b.mp3'], skyOnly: true,
    random: () => random, schedule: callback => timers.push(callback) });
  music.setVolume(0.5);
  return { audio, music, menu: createMenu(MainMenu, music), timers, pickLast: () => { random = 0.999; } };
}

test('opening the main menu starts music and closing it preserves playback through frames and reopening', async () => {
  const { audio, music, menu } = setup();
  await music.start();
  assert.equal(audio.calls, 0);
  menu.open();
  await Promise.resolve();
  assert.equal(audio.calls, 1);
  assert.equal(audio.src, 'a.mp3');
  assert.equal(audio.paused, false);
  assert.equal(audio.volume, 0.5);
  audio.currentTime = 42;

  frame(music, menu);
  menu.close();
  frame(music, menu);
  menu.toggle();
  frame(music, menu);
  await Promise.resolve();
  assert.equal(audio.paused, false);
  assert.equal(audio.pauses, 0);
  assert.equal(audio.volume, 0.5);
  assert.equal(audio.src, 'a.mp3');
  assert.equal(audio.currentTime, 42);
  assert.equal(audio.calls, 1);
});

test('opening the main menu during a music interval starts a track immediately and cancels the old wait', async () => {
  const { audio, music, menu, timers, pickLast } = setup();
  menu.open();
  await Promise.resolve();
  menu.close();
  audio.ended();
  assert.equal(music.waiting, true);
  pickLast();
  menu.open();
  await Promise.resolve();
  assert.equal(music.waiting, false);
  assert.equal(audio.calls, 2);
  assert.equal(audio.src, 'b.mp3');

  menu.close();
  audio.ended();
  timers[0]();
  await Promise.resolve();
  assert.equal(music.waiting, true);
  assert.equal(audio.calls, 2);
  timers[1]();
  await Promise.resolve();
  assert.equal(audio.calls, 3, 'normal scheduling continues after closing the menu');
});
