import { ASSET_DATA } from './assets_data.js';
import {buildGrassPaletteData} from './grass_palette.js';
import {dirtRoadGround} from './dirt_road_visuals.js';
import {
  TILE_FLOOR,
  TILE_WATER,
  TILE_SAND,
  TILE_STONE,
  TILE_MOUNTAIN,
  TILE_PEAK,
  TILE_HILL,
  TILE_ROAD_GRASS,
  TILE_ROAD_SAND,
  TILE_ROAD_HILL,
  TILE_ROAD_GRASS_STONE,
  TILE_ROAD_SAND_STONE,
  TILE_ROAD_HILL_STONE,
} from './world_gen.js?v=terrain-generation-reset-2-map-default-128';

const TERRAIN_COLORS = {
  [TILE_FLOOR]: [91, 126, 60],
  [TILE_HILL]: [116, 139, 71],
  [TILE_SAND]: [203, 185, 130],
  [TILE_WATER]: [43, 92, 126],
  [TILE_STONE]: [124, 123, 116],
  [TILE_MOUNTAIN]: [104, 102, 94],
  [TILE_PEAK]: [154, 162, 166],
  [TILE_ROAD_GRASS]: [139, 112, 78],
  [TILE_ROAD_SAND]: [166, 142, 101],
  [TILE_ROAD_HILL]: [134, 114, 78],
  [TILE_ROAD_GRASS_STONE]: [84, 88, 93],
  [TILE_ROAD_SAND_STONE]: [96, 98, 100],
  [TILE_ROAD_HILL_STONE]: [86, 89, 94],
};

const ANIMAL_SPRITES = {
  onca: 'creature_lion_u.png',
  lobo_guara: 'creature_wolf_u.png',
  jacare: 'creature_drake_u.png',
  cavalo: 'creature_horse_u.png',
  gato: 'creature_cat_u.png',
  cachorro: 'creature_dog_u.png',
  boi: 'creature_bear_u.png',
  vaca: 'creature_bear_u.png',
  anta: 'creature_bear_u.png',
  porco: 'creature_rat_u.png',
  javali: 'creature_rat_u.png',
  capivara: 'creature_rat_u.png',
  coelho: 'creature_rat_u.png',
  tatu: 'creature_snail_u.png',
  tamandua: 'creature_wolf_u.png',
  veado: 'creature_horse_u.png',
  ovelha: 'creature_cat_u.png',
  cabra: 'creature_cat_u.png',
  macaco: 'creature_imp_u.png',
  mico_leao: 'creature_imp_u.png',
  sagui: 'creature_imp_u.png',
  quati: 'creature_cat_u.png',
  preguica: 'creature_bear_u.png',
  iguana: 'creature_drake_u.png',
  galinha: 'creature_bat_u.png',
  pato: 'creature_bat_u.png',
  ema: 'creature_bat_u.png',
  garca: 'creature_bat_u.png',
  tucano: 'creature_bat_u.png',
  arara: 'creature_bat_u.png',
  coruja: 'creature_bat_u.png',
  gaviao: 'creature_bat_u.png',
  urubu: 'creature_bat_u.png',
};

function citizenSpriteName(c, city) {
  const skin = c.entity?.properties?.render?.skin;
  if (skin) return String(skin).toLowerCase();
  const f = c.sex === 'F' || c.gender === 'F';
  if (c.role === 'police') return 'human_guard_u.png';
  if (c.custody) return f ? 'human_thief_f.png' : 'human_thief_m.png';
  if (c.id === city?.economy?.mayorId) return f ? 'human_ruler_f.png' : 'human_ruler_m.png';
  if ((c.initialAge ?? 25) < 15) return f ? 'human_child_f.png' : 'human_child_m.png';
  return f ? 'human_normal_f.png' : 'human_normal_m.png';
}

function buildingColor(b) {
  if (b.campaignPaint?.entity && !b.campaignPaint.entity.destroyed) return b.campaignPaint.color || b.campaignPaint.flag?.background || '#6fa0c7';
  if (b.municipal || ['townhall', 'police_station', 'hospital', 'school', 'library', 'courthouse', 'fire_station'].includes(b.type)) {
    return '#6b9464';
  }
  if (['residential', 'super_popular_housing', 'popular_housing', 'popular_luxury_housing', 'luxury_housing'].includes(b.type)) {
    return '#d8b77e';
  }
  if (['farm', 'ranch', 'orchard'].includes(b.type)) return '#9bb258';
  if (['steel_mill', 'aluminum_smelter', 'foundry', 'charcoal', 'brickworks', 'pottery', 'paintworks', 'rubberworks', 'sawmill', 'quarry', 'mine'].includes(b.type)) {
    return '#c27a57';
  }
  return '#6fa0c7';
}

/** Lightweight top-down 2D tactical renderer sharing camera, picking and city state. */
export class Tactical2DRenderer {
  constructor(container) {
    this.container = container;
    this.domElement = document.createElement('canvas');
    this.domElement.className = 'tactical-2d-canvas';
    Object.assign(this.domElement.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      display: 'block',
    });
    this.domElement.hidden = true;
    container?.append(this.domElement);
    this.ctx = this.domElement.getContext('2d');

    this.cssWidth = 800;
    this.cssHeight = 600;
    this.dpr = 1;
    this.camX = 128;
    this.camY = 128;
    this.zoom = 1;
    this.fixedRotationY = 0;
    this.isometricAngleX = Math.PI / 2;
    this.paused = false;
    this.simTick = 0;
    this.selectedId = null;
    this.outlinedEntityId = -1;
    this.selectedCityUnitId = null;
    this.followCharacterId = null;
    this.cityDevelopment = null;
    this.cityLogistics = null;
    this.cityInteriorView = null;
    this.showFavoriteBadges = true;
    this.rapidCityMode = false;
    this.mobilePerformanceMode = false;
    this.worldCoordinator = null;
    this.mousePos = null;

    this._terrainCanvas = null;
    this._terrainRevision = null;
    this._terrainMap = null;
    this._tileTextures = null;
    this._roofPatterns = null;
    this._sprites = null;
  }

  _ensureTileTextures() {
    if (this._tileTextures) return this._tileTextures;
    this._tileTextures = new Map();
    const makeTex = (drawFn) => {
      const c = document.createElement('canvas');
      c.width = 16; c.height = 16;
      const g = c.getContext('2d');
      drawFn(g);
      return c;
    };
    const px = (g, x, y, col, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const hash = (x, y, s = 0) => (((Math.imul(x * 374761393 + y * 668265263 + s, 1274126177)) >>> 0) % 100) / 100;

    for (const [tileId, rgb] of Object.entries(TERRAIN_COLORS)) {
      const id = Number(tileId);
      const tex = makeTex((g) => {
        g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        g.fillRect(0, 0, 16, 16);
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
          const r = hash(x, y, id * 17);
          if (id === TILE_WATER) {
            if ((y === 3 || y === 11) && (x + y) % 5 < 2) px(g, x, y, 'rgba(130,205,235,0.28)');
            else if (r < 0.14) px(g, x, y, 'rgba(16,45,70,0.22)');
          } else if (id === TILE_SAND) {
            if (r < 0.16) px(g, x, y, 'rgba(238,225,180,0.45)');
            else if (r > 0.88) px(g, x, y, 'rgba(155,134,82,0.35)');
          } else if (id === TILE_ROAD_GRASS_STONE || id === TILE_ROAD_SAND_STONE || id === TILE_ROAD_HILL_STONE) {
            if (r < 0.2) px(g, x, y, 'rgba(255,255,255,0.08)');
            else if (r > 0.85) px(g, x, y, 'rgba(0,0,0,0.18)');
            if (y === 7 && x % 4 < 2) px(g, x, y, 'rgba(215,205,170,0.25)');
          } else if (id === TILE_ROAD_GRASS || id === TILE_ROAD_SAND || id === TILE_ROAD_HILL) {
            if (r < 0.22) px(g, x, y, 'rgba(95,72,46,0.35)');
            else if (r > 0.84) px(g, x, y, 'rgba(180,152,110,0.3)');
          } else if (id === TILE_STONE || id === TILE_MOUNTAIN || id === TILE_PEAK) {
            if (r < 0.2) px(g, x, y, 'rgba(255,255,255,0.16)');
            else if (r > 0.78) px(g, x, y, 'rgba(30,28,24,0.24)');
          } else {
            if (r < 0.18) px(g, x, y, 'rgba(52,82,30,0.42)');
            else if (r > 0.84) px(g, x, y, 'rgba(142,175,90,0.35)');
          }
        }
      });
      this._tileTextures.set(id, tex);
    }
    this._tileTextures.set('sidewalk', makeTex((g) => {
      g.fillStyle = '#b4ad99'; g.fillRect(0, 0, 16, 16);
      g.fillStyle = 'rgba(70,64,52,0.28)';
      g.fillRect(0, 0, 16, 1); g.fillRect(0, 8, 16, 1);
      g.fillRect(0, 0, 1, 16); g.fillRect(8, 0, 1, 16);
      g.fillStyle = 'rgba(245,238,218,0.25)';
      g.fillRect(1, 1, 7, 1); g.fillRect(9, 9, 7, 1);
    }));
    return this._tileTextures;
  }

  _ensureSprites() {
    if (this._sprites) return this._sprites;
    this._sprites = new Map();
    if (typeof Image === 'undefined') return this._sprites;
    for (const item of ASSET_DATA) {
      if (!item?.filename || !item?.base64 || !item.filename.endsWith('.png')) continue;
      const img = new Image();
      const entry = { img, loaded: false };
      img.onload = () => { entry.loaded = true; };
      img.src = `data:image/png;base64,${item.base64}`;
      this._sprites.set(item.filename.toLowerCase(), entry);
    }
    return this._sprites;
  }

  _drawSprite(ctx, skinName, cx, cy, sizePx) {
    if (!skinName) return false;
    const entry = this._ensureSprites().get(String(skinName).toLowerCase());
    if (!entry?.loaded) return false;
    ctx.drawImage(entry.img, cx - sizePx * 0.5, cy - sizePx * 0.5, sizePx, sizePx);
    return true;
  }

  resize(cssWidth, cssHeight) {
    this.cssWidth = Math.max(1, cssWidth);
    this.cssHeight = Math.max(1, cssHeight);
    this.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.domElement.width = Math.round(this.cssWidth * this.dpr);
    this.domElement.height = Math.round(this.cssHeight * this.dpr);
  }

  pixelsPerTile() {
    return 18 * Math.max(0.2, Math.min(6, this.zoom || 1));
  }

  setCamera(x, y, zoom = this.zoom) {
    if (Number.isFinite(x)) this.camX = x;
    if (Number.isFinite(y)) this.camY = y;
    if (Number.isFinite(zoom)) this.zoom = Math.max(0.2, Math.min(6, zoom));
  }

  getCameraX() { return this.camX; }
  getCameraY() { return this.camY; }
  getCameraZoom() { return this.zoom; }

  setPaused(paused) { this.paused = !!paused; }
  setMousePos(x, y) { this.mousePos = Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null; }
  selectEntity(id) { this.selectedId = id ?? null; }
  isPerspectiveActive() { return false; }
  isFirstPersonActive() { return false; }
  isThirdPersonActive() { return false; }
  setThirdPersonMode() {}
  setFollowCharacter(id) { this.followCharacterId = id ?? null; }
  rotateIsometricCamera() {}
  rotatePerspectiveCamera() {}
  moveFreeCamera() {}
  invalidateTerrainAt() { this._terrainRevision = null; }
  forceStaticInstanceUpdate() {}
  getSurfaceElevation(map, x, y) { return 0; }

  projectWorldToScreen(wx, wy) {
    const scale = this.pixelsPerTile();
    const sx = (wx - this.camX) * scale + this.cssWidth * 0.5;
    const sy = (wy - this.camY) * scale + this.cssHeight * 0.5;
    const visible = sx >= -32 && sy >= -32 && sx <= this.cssWidth + 32 && sy <= this.cssHeight + 32;
    return { x: sx, y: sy, visible };
  }

  screenToWorld(sx, sy) {
    const rect = this.domElement.getBoundingClientRect?.();
    const localX = rect && rect.width ? (sx - rect.left) : sx;
    const localY = rect && rect.height ? (sy - rect.top) : sy;
    const scale = this.pixelsPerTile();
    return {
      x: (localX - this.cssWidth * 0.5) / scale + this.camX,
      y: (localY - this.cssHeight * 0.5) / scale + this.camY,
    };
  }

  getTileAtScreen(sx, sy, world) {
    const scale = this.pixelsPerTile();
    const wx = (sx - this.cssWidth * 0.5) / scale + this.camX;
    const wy = (sy - this.cssHeight * 0.5) / scale + this.camY;
    const tx = Math.floor(wx), ty = Math.floor(wy);
    if (!world || tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return null;
    return { x: tx, y: ty };
  }

  getEntityAtScreen(clientX, clientY, entities, world) {
    const pt = this.screenToWorld(clientX, clientY);
    const scale = this.pixelsPerTile(),point = this.projectWorldToScreen(pt.x,pt.y);
    // Campaign panels occupy their drawn rectangle, including the portion above
    // the anchor. Pick the topmost panel before the building behind it.
    for(let i=(entities?.length||0)-1;i>=0;i--){
      const e=entities[i],d=e?.properties?.campaignDecoration;
      if(!d||e.destroyed||d.kind==='paint')continue;
      const r=this._campaignPanelRect(e);
      if(point.x>=r.x&&point.x<=r.x+r.w&&point.y>=r.y&&point.y<=r.y+r.h)return e;
    }
    const city = this.cityDevelopment?.city;
    for(const b of city?.buildings||[]){
      const d=b.campaignPaint;
      if(b.entity?.destroyed||!d?.entity||d.entity.destroyed)continue;
      const x=pt.x-b.entity.x,y=pt.y-b.entity.y,edge=Math.min(.2,4/scale);
      if(x>=0&&y>=0&&x<=b.width&&y<=b.depth&&Math.min(x,y,b.width-x,b.depth-y)<=edge)return d.entity;
    }
    const hitRadius = Math.max(0.45, 10 / this.pixelsPerTile());
    let best = null, bestDist = hitRadius;
    for (const e of entities || []) {
      if (!e || e.destroyed) continue;
      if (e.properties?.cityBuilding || e.properties?.campaignDecoration) continue;
      const d = Math.hypot((e.x || 0) - pt.x, (e.y || 0) - pt.y);
      if (d < bestDist) { bestDist = d; best = e; }
    }
    if (best) return best;
    if (city?.buildings) {
      for (const b of city.buildings) {
        if (b.entity?.destroyed) continue;
        if (pt.x >= b.entity.x && pt.x <= b.entity.x + b.width && pt.y >= b.entity.y && pt.y <= b.entity.y + b.depth) {
          return b.entity;
        }
      }
    }
    return null;
  }

  _campaignPanelRect(e){
    const scale=this.pixelsPerTile(),point=this.projectWorldToScreen(e.x,e.y),flag=['flag','window_flag','roof_flag'].includes(e.properties.campaignDecoration.kind),
      w=Math.max(10,scale*(flag?1.2:1.8)),h=Math.max(6,w*.55);
    return {x:point.x,y:point.y-h,w,h};
  }

  selectAt(clientX, clientY, entities, world) {
    const hit = this.getEntityAtScreen(clientX, clientY, entities, world);
    this.selectedId = hit?.id ?? null;
    return this.selectedId;
  }

  _ensureTerrainCanvas(world) {
    const seed=world.seed??1337,waterRevision=world.waterTopologyRevision;
    const rev = `${world.revision ?? 0}:${world.width}x${world.height}:${world.sidewalkTiles?.size || 0}:${seed}:${waterRevision}`;
    if (this._terrainCanvas && this._terrainRevision === rev && this._terrainMap === world.map && this._terrainWorld === world) {
      return this._terrainCanvas;
    }
    const old=this._grassPalette;
    if(!old||old.world!==world||old.map!==world.map||old.seed!==seed||old.width!==world.width||old.height!==world.height||old.waterRevision!==waterRevision){
      this._grassPalette={world,map:world.map,seed,width:world.width,height:world.height,waterRevision,atlas:buildGrassPaletteData(world)};
    }
    const palette=this._grassPalette.atlas;
    const px = 4;
    const w = world.width, h = world.height;
    const canvas = this._terrainCanvas ??= document.createElement('canvas');
    canvas.width = w * px;
    canvas.height = h * px;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w * px, h * px);
    const data = img.data;
    const map = world.map, elev = world.elevation;
    const hash = (x, y) => (((Math.imul(x * 374761393 + y * 668265263, 1274126177)) >>> 0) % 100) / 100;
    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const idx = ty * w + tx;
        const tile = map ? map[idx] : (world.getTile ? world.getTile(tx, ty) : TILE_FLOOR);
        const ground=dirtRoadGround(tile),grass=ground===TILE_FLOOR||ground===TILE_HILL;
        const base = TERRAIN_COLORS[tile] || [90, 120, 60];
        const e = elev ? elev[idx] : 0;
        const shade = tile === TILE_WATER ? Math.max(0.75, Math.min(1.12, 1 + e * 0.08)) : Math.max(0.78, Math.min(1.22, 0.96 + e * 0.05));
        const isSidewalk = !!world.sidewalkTiles?.has(idx);
        const isPaved = tile === TILE_ROAD_GRASS_STONE || tile === TILE_ROAD_SAND_STONE || tile === TILE_ROAD_HILL_STONE;
        for (let py = 0; py < px; py++) {
          for (let pxo = 0; pxo < px; pxo++) {
            const hx = tx * px + pxo, hy = ty * px + py;
            const n = hash(hx, hy);
            let delta = n < 0.2 ? -10 : n > 0.85 ? 10 : 0;
            if (isSidewalk && (pxo === 0 || py === 0)) delta = -18;
            else if (isPaved && py === 2 && (pxo === 1 || pxo === 2)) delta = 22;
            else if (tile === TILE_WATER && py === 1 && (pxo + ty) % 3 === 0) delta = 18;
            const p = (hy * w * px + hx) * 4;
            // Sample the shared atlas at pixel centers, including across tile
            // edges, so the tactical map retains the same continuous patches.
            const gx=Math.max(0,Math.min(palette.width-1,(hx+.5)*palette.width/(w*px)-.5));
            const gy=Math.max(0,Math.min(palette.height-1,(hy+.5)*palette.height/(h*px)-.5));
            const ix=Math.floor(gx),iy=Math.floor(gy),u=gx-ix,v=gy-iy;
            const a=(iy*palette.width+ix)*4,b=(iy*palette.width+Math.min(ix+1,palette.width-1))*4;
            const c=(Math.min(iy+1,palette.height-1)*palette.width+ix)*4,d=c+b-a;
            for(let channel=0;channel<3;channel++){
              const color=grass?(palette.data[a+channel]*(1-u)+palette.data[b+channel]*u)*(1-v)+(palette.data[c+channel]*(1-u)+palette.data[d+channel]*u)*v:base[channel];
              let tone=Math.min(255,Math.round(color*shade));
              if(isSidewalk)tone=Math.round(tone*.45+(channel===0?185:channel===1?178:156)*.55);
              data[p+channel]=Math.max(0,Math.min(255,tone+delta));
            }
            data[p + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    this._terrainRevision = rev;
    this._terrainMap = world.map;
    this._terrainWorld = world;
    return canvas;
  }

  render(world, entities) {
    const ctx = this.ctx;
    if (!ctx || !world) return;
    const city = this.cityDevelopment?.city;
    if (this.followCharacterId != null) {
      const target = (entities || []).find(e => e.id === this.followCharacterId && !e.destroyed);
      if (target) { this.camX = target.x; this.camY = target.y; }
    }

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#152430';
    ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

    const scale = this.pixelsPerTile();
    const ox = this.cssWidth * 0.5 - this.camX * scale;
    const oy = this.cssHeight * 0.5 - this.camY * scale;

    // 1. Cached textured terrain layer (single drawImage call)
    const terrain = this._ensureTerrainCanvas(world);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(terrain, ox, oy, world.width * scale, world.height * scale);

    const minX = Math.max(0, Math.floor(this.camX - this.cssWidth / (2 * scale) - 2));
    const maxX = Math.min(world.width, Math.ceil(this.camX + this.cssWidth / (2 * scale) + 2));
    const minY = Math.max(0, Math.floor(this.camY - this.cssHeight / (2 * scale) - 2));
    const maxY = Math.min(world.height, Math.ceil(this.camY + this.cssHeight / (2 * scale) + 2));

    // Subtle tile grid when zoomed in
    if (scale >= 16) {
      ctx.strokeStyle = 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = minX; gx <= maxX; gx++) {
        const sx = ox + gx * scale;
        ctx.moveTo(sx, oy + minY * scale);
        ctx.lineTo(sx, oy + maxY * scale);
      }
      for (let gy = minY; gy <= maxY; gy++) {
        const sy = oy + gy * scale;
        ctx.moveTo(ox + minX * scale, sy);
        ctx.lineTo(ox + maxX * scale, sy);
      }
      ctx.stroke();
    }

    if (city) {
      // 2. Sanitation stains & street feces (when zoomed in)
      if (scale >= 10 && city.sanitation) {
        ctx.fillStyle = 'rgba(92, 61, 30, 0.75)';
        for (const [key] of city.sanitation.streetFeces || []) {
          const [tx, ty] = key.split(',').map(Number);
          if (tx < minX || tx > maxX || ty < minY || ty > maxY) continue;
          ctx.fillRect(ox + (tx + 0.35) * scale, oy + (ty + 0.35) * scale, Math.max(2, scale * 0.3), Math.max(2, scale * 0.3));
        }
      }

      // 3. Construction plots
      for (const plot of city.development?.plots || []) {
        if (plot.x + plot.width < minX || plot.x > maxX || plot.y + plot.depth < minY || plot.y > maxY) continue;
        const px = ox + plot.x * scale, py = oy + plot.y * scale, pw = plot.width * scale, ph = plot.depth * scale;
        ctx.fillStyle = 'rgba(214, 178, 86, 0.28)';
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = '#d6b256';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px, py, pw, ph);
      }

      // 4. Buildings
      for (const b of city.buildings || []) {
        if (b.entity?.destroyed) continue;
        if (b.entity.x + b.width < minX || b.entity.x > maxX || b.entity.y + b.depth < minY || b.entity.y > maxY) continue;
        const px = ox + b.entity.x * scale, py = oy + b.entity.y * scale, pw = b.width * scale, ph = b.depth * scale;
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(px + 2, py + 2, pw, ph);
        ctx.fillStyle = buildingColor(b);
        ctx.fillRect(px, py, pw, ph);
        if (scale >= 10) {
          // Eave highlight & roof ridge
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(px + 1, py + 1, Math.max(0, pw - 2), 2);
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          if (pw >= ph) ctx.fillRect(px + 3, py + ph * 0.5 - 1, Math.max(0, pw - 6), 2);
          else ctx.fillRect(px + pw * 0.5 - 1, py + 3, 2, Math.max(0, ph - 6));
        }
        const paintSelected=b.campaignPaint?.entity&&!b.campaignPaint.entity.destroyed&&this.selectedId===b.campaignPaint.entity.id;
        ctx.strokeStyle = this.selectedId === b.entity.id || this.outlinedEntityId === b.entity.id || paintSelected ? '#ffe56b' : '#262119';
        ctx.lineWidth = this.selectedId === b.entity.id || paintSelected ? 2 : 1;
        ctx.strokeRect(px, py, pw, ph);
        if (b.door && scale >= 6) {
          ctx.fillStyle = '#3b2b18';
          const ds = Math.max(3, scale * 0.28);
          ctx.fillRect(ox + b.door.x * scale - ds * 0.5, oy + b.door.y * scale - ds * 0.5, ds, ds);
        }
        if (scale >= 14 && pw >= 36) {
          ctx.fillStyle = 'rgba(255,250,235,0.92)';
          ctx.font = '600 10px Tahoma, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const name = b.entity.properties?.name || b.type;
          ctx.fillText(name.length > 14 ? name.slice(0, 13) + '…' : name, px + pw * 0.5, py + ph * 0.5);
        }
      }

      // 5. Skybridges
      const links = city.skybridgeLinksForRevision?.() || [];
      if (links.length) {
        ctx.strokeStyle = '#d4ccb8';
        ctx.lineWidth = Math.max(2, scale * 0.28);
        ctx.beginPath();
        for (const l of links) {
          ctx.moveTo(ox + l.start.x * scale, oy + l.start.y * scale);
          ctx.lineTo(ox + l.end.x * scale, oy + l.end.y * scale);
        }
        ctx.stroke();
      }

      // 6. Trees
      for (const plant of city.nature?.plants?.values() || []) {
        if (plant.entity?.destroyed) continue;
        if (plant.x < minX || plant.x > maxX || plant.y < minY || plant.y > maxY) continue;
        const px = ox + (plant.x + 0.5) * scale, py = oy + (plant.y + 0.5) * scale;
        const sizeFactor = plant.entity?.properties?.render?.size || 1;
        if (scale >= 9 && this._drawSprite(ctx, plant.entity?.properties?.render?.skin || 'feature_tree_full.png', px, py, Math.max(10, scale * 0.95 * sizeFactor))) continue;
        const r = Math.max(1.5, scale * (plant.entity?.properties?.tree ? 0.38 : 0.2));
        ctx.fillStyle = plant.entity?.properties?.tree ? '#2e622a' : '#4a853c';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Benches
      if (scale >= 8) {
        ctx.fillStyle = '#785032';
        for (const bench of city.furniture?.benches || []) {
          if (bench.x < minX || bench.x > maxX || bench.y < minY || bench.y > maxY) continue;
          const bw = Math.max(3, scale * 0.45), bh = Math.max(2, scale * 0.24);
          ctx.save();
          ctx.translate(ox + bench.x * scale, oy + bench.y * scale);
          ctx.rotate(-bench.angle);
          ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
          ctx.restore();
        }
      }

      // 8. Vehicles & boats
      for (const v of city.vehicles?.units?.values() || []) {
        if (v.scrapped || v.entity?.destroyed) continue;
        const vx = v.entity?.x ?? v.x, vy = v.entity?.y ?? v.y;
        if (vx < minX || vx > maxX || vy < minY || vy > maxY) continue;
        const vw = Math.max(3, scale * (v.boatClass ? 0.65 : 0.42));
        const vh = Math.max(2, scale * (v.boatClass ? 0.3 : 0.22));
        ctx.save();
        ctx.translate(ox + vx * scale, oy + vy * scale);
        ctx.rotate(-(v.angle || 0));
        ctx.fillStyle = v.boatClass ? '#c9a66b' : '#e07b42';
        ctx.fillRect(-vw * 0.5, -vh * 0.5, vw, vh);
        ctx.strokeStyle = '#1f1b16';
        ctx.lineWidth = 1;
        ctx.strokeRect(-vw * 0.5, -vh * 0.5, vw, vh);
        ctx.restore();
      }

      // 8.5 Corpses (outdoors)
      if (scale >= 8 && city.justice?.bodies) {
        for (const body of city.justice.bodies) {
          if (body.status === 'cremated' || body.locationBuildingId != null || body.currentInterior) continue;
          const bx = body.entity?.x ?? body.position?.x, by = body.entity?.y ?? body.position?.y;
          if (!Number.isFinite(bx) || !Number.isFinite(by) || bx < minX || bx > maxX || by < minY || by > maxY) continue;
          const sx = ox + bx * scale, sy = oy + by * scale;
          if (!this._drawSprite(ctx, 'item_corpse.png', sx, sy, Math.max(10, scale * 0.7))) {
            ctx.fillStyle = '#9c3636';
            ctx.fillRect(sx - 3, sy - 2, 6, 4);
          }
        }
      }

      // 9. Animals
      for (const a of city.fauna?.animals?.values() || []) {
        if (a.entity?.destroyed || a.dead) continue;
        if (a.x < minX || a.x > maxX || a.y < minY || a.y > maxY) continue;
        const ax = ox + a.x * scale, ay = oy + a.y * scale;
        const skin = a.entity?.properties?.render?.skin || ANIMAL_SPRITES[a.species] || (a.category === 'wild' ? 'creature_rat_u.png' : 'creature_cat_u.png');
        if (scale >= 9 && skin && this._drawSprite(ctx, skin, ax, ay, Math.max(10, scale * 0.72))) continue;
        ctx.fillStyle = a.category === 'wild' ? (['onca', 'lobo_guara', 'jacare'].includes(a.species) ? '#d64545' : '#8ed169') : '#e5c158';
        ctx.beginPath();
        ctx.arc(ax, ay, Math.max(1.8, scale * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }

      // 10. Citizens
      const dotR = Math.max(2.2, Math.min(7, scale * 0.2));
      for (const c of city.citizens || []) {
        if (c.dead || c.entity?.destroyed || c.indoorLocation) continue;
        const cx = c.entity.x, cy = c.entity.y;
        if (cx < minX || cx > maxX || cy < minY || cy > maxY) continue;
        const sx = ox + cx * scale, sy = oy + cy * scale;
        const drewSprite = scale >= 9 && this._drawSprite(ctx, citizenSpriteName(c, city), sx, sy, Math.max(11, scale * 0.82));
        if (!drewSprite) {
          ctx.fillStyle = c.swimming ? '#4dc8e8' : c.custody ? '#d64545' : c.role === 'police' ? '#366fd1' : '#58d864';
          ctx.beginPath();
          ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#141914';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        if (this.selectedId === c.entity.id || this.outlinedEntityId === c.entity.id) {
          ctx.strokeStyle = '#ffe56b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sy, (drewSprite ? Math.max(8, scale * 0.44) : dotR + 3), 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Campaign symbols overlay the map so their drawn and clickable areas agree.
      for(const e of entities||[]){
        const d=e?.properties?.campaignDecoration;
        if(!d||e.destroyed||d.kind==='paint')continue;
        const r=this._campaignPanelRect(e),selected=this.selectedId===e.id;
        if(r.x+r.w<0||r.x>this.cssWidth||r.y+r.h<0||r.y>this.cssHeight)continue;
        ctx.fillStyle=d.flag?.background||d.color||'#6f785a';
        ctx.fillRect(r.x,r.y,r.w,r.h);
        ctx.strokeStyle=selected?'#ffe56b':'#262119';ctx.lineWidth=selected?2:1;
        ctx.strokeRect(r.x-1,r.y-1,r.w+2,r.h+2);
        ctx.fillStyle=d.flag?.foreground||'#fff7df';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font=`bold ${Math.max(7,Math.min(14,r.h*.5))}px Tahoma, sans-serif`;
        ctx.fillText(String(d.candidateNumber??d.partyNumber??''),r.x+r.w/2,r.y+r.h/2,r.w-4);
      }

      // Subtle night tint
      const hour = city.hour ?? world.clock?.hour ?? 12;
      if (hour < 6 || hour >= 19) {
        const nightAlpha = hour < 5 || hour >= 21 ? 0.28 : 0.14;
        ctx.fillStyle = `rgba(10, 18, 36, ${nightAlpha})`;
        ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
      }
    }

    ctx.restore();
  }
}
