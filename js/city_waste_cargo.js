import {cc0PropMaterial} from './cc0_surface_textures.js';

// A driver can have several orders on the same route. Only the current leg
// represents the parcel being shown, including while waiting for storage.
export function indexWasteLoads(city, loads = new Map()) {
  loads.clear();
  for (const shipment of city?.logistics?.shipments ?? []) {
    if (!shipment.pickedUp || shipment.driverId == null ||
        (shipment.good !== 'lixo' && shipment.good !== 'fezes') ||
        shipment.status === 'delivered' || shipment.status === 'cancelled') continue;
    const driver = city.society.citizen(shipment.driverId);
    if (driver?.deliveryId === shipment.id && driver.deliveryLeg !== 'pickup') {
      loads.set(driver.id, shipment.good);
    }
  }
  return loads;
}

export const wasteBagColor = good => good === 'fezes' ? 0x53645e : 0x394955;

export function wasteBagMaterial(THREE) {
  const material = cc0PropMaterial(THREE, 'plastic', 0xffffff, {normalStrength: .55});
  material.roughness = .45;
  return material;
}

// Each row describes height, radius and gathering towards the tied neck.
// The bottom sits on the support. A wider back lets the hands cradle the bag.
const rows = [
  [0, 0, 0], [0, .68, .035], [.09, .92, .035], [.30, 1, .045],
  [.49, .95, .055], [.65, .75, .09], [.78, .40, .18], [.82, .13, .14],
  [.85, .17, .05], [.88, .12, .04], [.97, .29, .26], [1, 0, 0],
];
export function wasteBagGeometry(THREE, {x=0, y=0, z=0, width=.48, depth=.39, height=.42}={}) {
  const segments = 24, stride = segments + 1, positions = [], uv = [], indices = [];
  for (const [row, [t, radius, gather]] of rows.entries()) {
    for (let i=0; i<=segments; i++) {
      const angle = i / segments * Math.PI * 2;
      const fold = Math.sin(7*angle + 2*t) + .4*Math.cos(4*angle - t);
      const r = .5 * radius * (1 + gather*fold);
      const lean = t > .78 ? (t-.78)*.32 : 0;
      positions.push(x+width*(r*Math.sin(angle)+lean), y+height*(t+(row===10?.035*fold:0)), z+depth*r*Math.cos(angle));
      uv.push(2*i/segments, t);
      if (!row || !i) continue;
      const a = row*stride+i-1, b = a-stride;
      if (row > 1) indices.push(b, b+1, a);
      if (row < rows.length-1) indices.push(a, b+1, a+1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Average the two copies of the seam normal while keeping the UV split.
  const normals = geometry.attributes.normal;
  for (let row=1; row<rows.length-1; row++) {
    const a = row*stride, b = a+segments;
    const n = new THREE.Vector3().fromBufferAttribute(normals, a)
      .add(new THREE.Vector3().fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, n.x, n.y, n.z);
    normals.setXYZ(b, n.x, n.y, n.z);
  }
  geometry.computeBoundingSphere();
  return geometry;
}
