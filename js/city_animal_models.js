import { ANIMAL_CLIPS, ANIMAL_SPECIES, ANIMAL_SPECIES_IDS } from './animal_catalog.js?v=fauna-scale-2';
import { createAnimalSpeciesTextures } from './animal_textures.js';
import { parseCitizenOBJ } from './city_citizen_models.js';
import {enableInstancedDirt,instancedDirtGeometry,setInstanceDirt,copyInstanceDirt,flushInstanceDirt} from './entity_dirt_renderer.js';

function parseAnimalUVs(text) {
  const uvs = [], faceUVs = [];
  for (const line of text.split(/\r?\n/)) {
    const row = line.trim();
    if (!row || row.startsWith('#')) continue;
    const parts = row.split(/\s+/), tag = parts.shift();
    if (tag === 'vt') {
      uvs.push([Number(parts[0]) || 0, Number(parts[1]) || 0]);
    } else if (tag === 'f' && parts.length >= 3) {
      const idx = parts.map(p => {
        const vt = p.split('/')[1];
        return vt ? Math.max(0, Number(vt) - 1) : 0;
      });
      for (let i = 1; i < idx.length - 1; i++) faceUVs.push([idx[0], idx[i], idx[i + 1]]);
    }
  }
  const out = new Float32Array(faceUVs.length * 6);
  let offset = 0;
  for (const tri of faceUVs) {
    for (const vi of tri) {
      const uv = uvs[vi] || [0, 0];
      out[offset++] = uv[0];
      out[offset++] = uv[1];
    }
  }
  return out;
}

export function animalAnimation(animal, moving = false) {
  if (!animal) return 'idle';
  if (animal.dead || animal.state === 'sleep') return 'sleep';
  if (moving) return 'walk';
  if (animal.state === 'eat') return 'eat';
  return 'idle';
}

export function animalFrame(clip, time, phase = 0, speed = 1, gait = null) {
  const frames = ANIMAL_CLIPS[clip] || ANIMAL_CLIPS.idle;
  if (frames.length === 1) return { clip, frame: frames[0] };
  if (clip === 'walk' && gait != null) {
    return { clip, frame: frames[Math.floor(Math.max(0, gait)) % frames.length] };
  }
  const fps = clip === 'walk' ? 10 * Math.max(0.7, Math.min(1.6, speed)) : clip === 'eat' ? 5 : 1;
  const index = Math.floor(Math.max(0, time) * fps + phase) % frames.length;
  return { clip, frame: frames[index] };
}

export class CityAnimalModels {
  constructor(THREE, group, options = {}) {
    this.THREE = THREE;
    this.group = group;
    this.decorateMaterial = options.decorateMaterial || null;
    this.fetchAsset = options.fetchAsset || (url => fetch(url));
    this.baseURL = options.baseURL || new URL('../data/animals/', import.meta.url);
    this.frames = new Map();
    this.frameBounds = new Map();
    this.speciesMaterials = new Map();
    this.batches = new Map();
    this.activeBatches = new Set();
    this.shadowCount = 0;
    this.shadowCapacity = 0;
    this.shadowMesh = null;
    this.flyCount = 0;
    this.flyCapacity = 0;
    this.flyMesh = null;
    this.motion = new WeakMap();
    this.clock = 0;
    this.frameDelta = 0.016;
    this.ready = false;
    this.error = null;
    this.material = new THREE.MeshLambertMaterial({ color: 0xffffff });
    if (this.decorateMaterial) this.decorateMaterial(this.material);
    enableInstancedDirt(THREE,this.material);
    this.matrix = new THREE.Matrix4();
    this.position = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();
    this.rollQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    this.scale = new THREE.Vector3();
    this.axis = new THREE.Vector3(0, 1, 0);
    this.color = new THREE.Color();
    this.loading = options.autoLoad === false ? Promise.resolve(false) : this.load();
  }

  getMaterial(species, variant = 'default') {
    const key = `${species}:${variant || 'default'}`;
    let mat = this.speciesMaterials.get(key);
    if (mat) return mat;
    if (this.THREE.DataTexture) {
      const { map, normalMap } = createAnimalSpeciesTextures(this.THREE, species, 128, variant);
      mat = new this.THREE.MeshLambertMaterial({ color: 0xffffff, map, normalMap });
    } else {
      mat = this.material;
    }
    if (this.decorateMaterial && mat !== this.material) this.decorateMaterial(mat);
    if(mat!==this.material)enableInstancedDirt(this.THREE,mat);
    this.speciesMaterials.set(key, mat);
    return mat;
  }

  async load() {
    try {
      const tasks = [];
      for (const species of ANIMAL_SPECIES_IDS) {
        for (const [clip, frames] of Object.entries(ANIMAL_CLIPS)) {
          for (const frame of frames) {
            tasks.push((async () => {
              try {
                const response = await this.fetchAsset(new URL(`${species}/${clip}/${frame}.obj`, this.baseURL));
                if (!response.ok) throw Error(`Falha em ${species}/${clip}/${frame}.obj (${response.status})`);
                const text = await response.text();
                const data = parseCitizenOBJ(text);
                const uvs = parseAnimalUVs(text);
                const geometry = new this.THREE.BufferGeometry();
                geometry.setAttribute('position', new this.THREE.Float32BufferAttribute(data.positions, 3));
                geometry.setAttribute('normal', new this.THREE.Float32BufferAttribute(data.normals, 3));
                if (uvs.length === (data.positions.length / 3) * 2) {
                  geometry.setAttribute('uv', new this.THREE.Float32BufferAttribute(uvs, 2));
                }
                geometry.computeBoundingSphere();
                this.frames.set(`${species}:${clip}:${frame}`, geometry);
                this.frameBounds.set(`${species}:${clip}:${frame}`, data.bounds);
              } catch (error) {
                this.error ||= error;
              }
            })());
          }
        }
      }
      await Promise.all(tasks);
      this.ready = this.frames.size > 0;
      return this.ready;
    } catch (error) {
      this.error = error;
      this.ready = false;
      return false;
    }
  }

  begin(dt = 0, speed = 1) {
    this.frameDelta = Math.max(0, Math.min(0.1, dt));
    this.clock += this.frameDelta * Math.max(0, Math.min(2, speed));
    this.shadowCount = 0;
    if (this.shadowMesh) { this.shadowMesh.count = 0; this.shadowMesh.visible = false; }
    this.flyCount = 0;
    if (this.flyMesh) { this.flyMesh.count = 0; this.flyMesh.visible = false; }
    for (const batch of this.activeBatches) {
      batch.count = 0;
      if (batch.mesh) { batch.mesh.count = 0; batch.mesh.visible = false; }
    }
    this.activeBatches.clear();
  }

  add(entity, surfaceH = 0, options = {}) {
    if (!this.ready) return false;
    const animal = entity?.properties?.cityAnimal;
    if (!animal || entity.destroyed) return false;
    const species = animal.species;
    const spec = ANIMAL_SPECIES[species];
    if (!spec) return false;

    let motion = this.motion.get(entity);
    if (!motion) {
      motion = { x: entity.x, y: entity.y, lastSimX: entity.x, lastSimY: entity.y, gait: 0, moving: false, angle: animal.angle || 0 };
      this.motion.set(entity, motion);
    }
    const simStep = Math.hypot(entity.x - motion.lastSimX, entity.y - motion.lastSimY);
    motion.lastSimX = entity.x;
    motion.lastSimY = entity.y;
    const alpha = 1 - Math.exp(-Math.max(0.001, this.frameDelta || 0.016) * 20);
    motion.x = entity.x;
    motion.y = entity.y;
    motion.moving = (animal._renderMoving !== undefined ? animal._renderMoving : (animal.state === 'walk' || animal.state === 'flee')) && simStep > 0.0008;
    if (motion.moving) motion.gait += (simStep * 12) / Math.max(0.45, spec.size || 0.8);

    const targetAngle = animal.angle ?? motion.angle;
    let deltaAngle = targetAngle - motion.angle;
    while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
    while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;
    motion.angle += deltaAngle * alpha;

    const flying = !!spec.canFly && (animal.altitude || 0) > 0.4 && !animal.dead;
    const clip = flying ? 'walk' : animalAnimation(animal, motion.moving);
    const phase = ((entity.id || 0) % 17) * 0.37;
    const { frame } = flying
      ? animalFrame('walk', this.clock, phase, 1.6)
      : animalFrame(clip, this.clock, phase, spec.speed || 1, motion.gait);
    const frameKey = `${species}:${clip}:${frame}`;
    const source = this.frames.get(frameKey) || this.frames.get(`${species}:idle:0`);
    if (!source) return false;

    const variant = animal.visualVariant || 'default';
    const key = `${species}:${variant}:${clip}:${frame}`;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { count: 0, capacity: 0, mesh: null };
      this.batches.set(key, batch);
    }
    this.activeBatches.add(batch);
    if (batch.count === batch.capacity) {
      const capacity = Math.max(16, batch.capacity * 2);
      const geometry=instancedDirtGeometry(this.THREE,source,capacity);
      const mesh = new this.THREE.InstancedMesh(geometry, this.getMaterial(species, variant), capacity);
      mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      if (batch.mesh) {
        copyInstanceDirt(batch.mesh,mesh,batch.count);
        for (let i = 0; i < batch.count; i++) {
          batch.mesh.getMatrixAt(i, this.matrix);
          mesh.setMatrixAt(i, this.matrix);
          batch.mesh.getColorAt(i, this.color);
          mesh.setColorAt(i, this.color);
        }
        this.group.remove(batch.mesh);
        if(batch.mesh.geometry!==source)batch.mesh.geometry.dispose();
        batch.mesh.dispose();
      }
      this.group.add(mesh);
      batch.mesh = mesh;
      batch.capacity = capacity;
    }

    const baseSize = (spec.size ?? entity.properties.render?.size ?? 1) * (animal.visualScale || 1) * (options.perspective ? 1.05 : 1);
    const carcassScale = animal.dead && animal.carcassMaxFood ? Math.max(0.35, 0.35 + 0.65 * (Math.max(0, animal.carcassFood ?? animal.carcassMaxFood) / animal.carcassMaxFood)) : 1;
    const size = baseSize * carcassScale;
    const bounds = animal.dead ? (this.frameBounds.get(key) || this.frameBounds.get(`${species}:idle:0`)) : null;
    const deadLift = bounds ? Math.max(0, -(bounds.min?.[0] ?? 0)) * size : 0;
    this.position.set(motion.x, surfaceH + deadLift, motion.y);
    this.quaternion.setFromAxisAngle(this.axis, motion.angle);
    if (animal.dead && this.quaternion.multiply) this.quaternion.multiply(this.rollQuat);
    this.scale.set(size, size, size);
    this.matrix.compose(this.position, this.quaternion, this.scale);
    batch.mesh.setMatrixAt(batch.count, this.matrix);
    this.color.setHex(this.THREE.DataTexture ? 0xffffff : (entity.properties.render?.color ?? spec.color ?? 0xd9d2c5));
    batch.mesh.setColorAt(batch.count, this.color);
    setInstanceDirt(batch.mesh,batch.count,animal);
    batch.count++;
    if (options.outline) options.outline.add(source, this.matrix);

    if (!spec.aquatic && (animal.altitude || 0) > 0.25 && this.THREE.CircleGeometry && this.THREE.MeshBasicMaterial) {
      if (this.shadowCount === this.shadowCapacity) {
        const cap = Math.max(32, this.shadowCapacity * 2);
        const geo = new this.THREE.CircleGeometry(0.35, 10);
        geo.rotateX(-Math.PI / 2);
        const mat = new this.THREE.MeshBasicMaterial({ color: 0x0b1014, transparent: true, opacity: 0.35, depthWrite: false });
        const mesh = new this.THREE.InstancedMesh(geo, mat, cap);
        mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        if (this.shadowMesh) {
          for (let i = 0; i < this.shadowCount; i++) {
            this.shadowMesh.getMatrixAt(i, this.matrix);
            mesh.setMatrixAt(i, this.matrix);
          }
          this.group.remove(this.shadowMesh);
          this.shadowMesh.geometry.dispose();
          this.shadowMesh.material.dispose();
        }
        this.group.add(mesh);
        this.shadowMesh = mesh;
        this.shadowCapacity = cap;
      }
      const groundH = surfaceH - (animal.altitude || 0) + 0.03;
      const sScale = Math.max(0.25, size * (1 - Math.min(0.6, (animal.altitude || 0) * 0.12)));
      this.position.set(motion.x, groundH, motion.y);
      this.quaternion.setFromAxisAngle(this.axis, 0);
      this.scale.set(sScale, 1, sScale);
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.shadowMesh.setMatrixAt(this.shadowCount++, this.matrix);
    }

    if (animal.dead && this.THREE.BoxGeometry && this.THREE.MeshBasicMaterial) {
      const fliesPerCarcass = 6;
      if (this.flyCount + fliesPerCarcass > this.flyCapacity) {
        const cap = Math.max(64, (this.flyCapacity || 32) * 2);
        const geo = new this.THREE.BoxGeometry(0.025, 0.016, 0.025);
        const mat = new this.THREE.MeshBasicMaterial({ color: 0x16181c });
        const mesh = new this.THREE.InstancedMesh(geo, mat, cap);
        mesh.instanceMatrix.setUsage(this.THREE.DynamicDrawUsage);
        mesh.frustumCulled = false;
        if (this.flyMesh) {
          for (let i = 0; i < this.flyCount; i++) {
            this.flyMesh.getMatrixAt(i, this.matrix);
            mesh.setMatrixAt(i, this.matrix);
          }
          this.group.remove(this.flyMesh);
          this.flyMesh.geometry.dispose();
          this.flyMesh.material.dispose();
        }
        this.group.add(mesh);
        this.flyMesh = mesh;
        this.flyCapacity = cap;
      }
      const spread = Math.max(0.14, 0.24 * size);
      for (let i = 0; i < fliesPerCarcass; i++) {
        const t = this.clock * 5.2 + (entity.id || 0) * 1.37 + i * 2.09;
        const r = spread * (0.55 + (i % 3) * 0.28);
        const fx = motion.x + Math.cos(t + Math.sin(t * 0.7)) * r;
        const fz = motion.y + Math.sin(t * 1.15 + i) * r;
        const fy = surfaceH + deadLift + 0.14 + Math.abs(Math.sin(t * 1.8 + i)) * 0.22 + (i % 2) * 0.06;
        this.position.set(fx, fy, fz);
        this.quaternion.setFromAxisAngle(this.axis, t * 2);
        this.scale.set(1, 1, 1);
        this.matrix.compose(this.position, this.quaternion, this.scale);
        this.flyMesh.setMatrixAt(this.flyCount++, this.matrix);
      }
    }
    return true;
  }

  end() {
    for (const batch of this.activeBatches) {
      if (!batch.mesh) continue;
      batch.mesh.count = batch.count;
      batch.mesh.visible = batch.count > 0;
      if (batch.count > 0) {
        flushInstanceDirt(batch.mesh);
        batch.mesh.instanceMatrix.needsUpdate = true;
        if (batch.mesh.instanceColor) batch.mesh.instanceColor.needsUpdate = true;
      }
    }
    if (this.shadowMesh) {
      this.shadowMesh.count = this.shadowCount;
      this.shadowMesh.visible = this.shadowCount > 0;
      if (this.shadowCount > 0) this.shadowMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.flyMesh) {
      this.flyMesh.count = this.flyCount;
      this.flyMesh.visible = this.flyCount > 0;
      if (this.flyCount > 0) this.flyMesh.instanceMatrix.needsUpdate = true;
    }
  }

  clear() {
    for (const batch of this.batches.values()) {
      if (batch.mesh) {
        this.group.remove(batch.mesh);
        if(batch.mesh.geometry.attributes.instanceEntityDirt)batch.mesh.geometry.dispose();
        batch.mesh.dispose();
      }
    }
    if (this.shadowMesh) {
      this.group.remove(this.shadowMesh);
      this.shadowMesh.geometry.dispose();
      this.shadowMesh.material.dispose();
      this.shadowMesh = null;
      this.shadowCapacity = 0;
      this.shadowCount = 0;
    }
    if (this.flyMesh) {
      this.group.remove(this.flyMesh);
      this.flyMesh.geometry.dispose();
      this.flyMesh.material.dispose();
      this.flyMesh = null;
      this.flyCapacity = 0;
      this.flyCount = 0;
    }
    this.batches.clear();
    this.activeBatches.clear();
    this.motion = new WeakMap();
    this.clock = 0;
  }
}
