// Reuse a vertex only when every shader input has the same Float32 bits.
// Keep the source arrays and triangle order: garment cuts use face offsets.
const drawIndices = new WeakMap();
const drawGeometries = new WeakMap();

export function citizenDrawIndex(THREE, source) {
  if (source.index) return source.index;
  if (drawIndices.has(source)) return drawIndices.get(source);
  const attributes = Object.values(source.attributes);
  const count = source.attributes.position.array.length / 3;
  if (!count || attributes.some(a => !(a.array instanceof Float32Array) || a.isInstancedBufferAttribute)) return null;
  const inputs = attributes.map(a => ({size: a.itemSize, bits: new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)}));
  let capacity = 1;
  while (capacity < count * 2) capacity *= 2;
  const slots = new Uint32Array(capacity), indices = count > 65535 ? new Uint32Array(count) : new Uint16Array(count);
  let duplicates = 0;
  for (let vertex = 0; vertex < count; vertex++) {
    let hash = 2166136261;
    for (const {size, bits} of inputs) for (let j = 0; j < size; j++) hash = Math.imul(hash ^ bits[vertex * size + j], 16777619);
    let slot = hash & (capacity - 1);
    while (slots[slot]) {
      const previous = slots[slot] - 1;
      let equal = true;
      for (const {size, bits} of inputs) {
        for (let j = 0; j < size; j++) if (bits[vertex * size + j] !== bits[previous * size + j]) { equal = false; break; }
        if (!equal) break;
      }
      if (equal) break;
      slot = (slot + 1) & (capacity - 1);
    }
    if (slots[slot]) { indices[vertex] = slots[slot] - 1; duplicates++; }
    else { slots[slot] = vertex + 1; indices[vertex] = vertex; }
  }
  const index = duplicates ? new THREE.BufferAttribute(indices, 1) : null;
  drawIndices.set(source, index);
  return index;
}

// Source surfaces stay in face order for anatomical cuts. Only immutable draw
// attributes are compacted and shared; each batch owns its instance attributes.
export function citizenDrawGeometry(THREE, source) {
  if (drawGeometries.has(source)) return drawGeometries.get(source);
  const index = citizenDrawIndex(THREE, source);
  if (!index || source.index) return source;
  const remap = new Int32Array(index.array.length).fill(-1), vertices = [], compact = new index.array.constructor(index.array.length);
  for (let i = 0; i < index.array.length; i++) {
    const vertex = index.array[i];
    if (remap[vertex] < 0) { remap[vertex] = vertices.length; vertices.push(vertex); }
    compact[i] = remap[vertex];
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const array = new Float32Array(vertices.length * attribute.itemSize);
    const input = new Uint32Array(attribute.array.buffer, attribute.array.byteOffset, attribute.array.length), output = new Uint32Array(array.buffer);
    for (let i = 0; i < vertices.length; i++) for (let j = 0; j < attribute.itemSize; j++) output[i * attribute.itemSize + j] = input[vertices[i] * attribute.itemSize + j];
    geometry.setAttribute(name, new THREE.BufferAttribute(array, attribute.itemSize, attribute.normalized));
  }
  geometry.setIndex(new THREE.BufferAttribute(compact, 1));
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  geometry.userData = {...source.userData};
  drawGeometries.set(source, geometry);
  return geometry;
}
