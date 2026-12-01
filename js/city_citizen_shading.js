/** Smooth coincident corners without joining creases or opposite cloth linings.
 * Normal derivatives use the same weights, preserving animated skirt lighting.
 */
export function smoothCitizenNormals(positions,normals,derivatives=[]){
  const groups=new Map(),result=new Float32Array(normals.length),changes=derivatives.map(values=>new Float32Array(values.length));
  for (let i = 0; i < positions.length; i += 3) {
    const key = `${Math.round(positions[i]*1e6)},${Math.round(positions[i+1]*1e6)},${Math.round(positions[i+2]*1e6)}`;
    let group = groups.get(key);
    if (!group) groups.set(key, group = []);
    group.push(i);
  }
  const delta = new Float64Array(derivatives.length * 3);
  for (const group of groups.values()) {
    for (const i of group) {
      let x = 0, y = 0, z = 0;
      delta.fill(0);
      for (const j of group) {
        const dot = normals[i]*normals[j] + normals[i+1]*normals[j+1] + normals[i+2]*normals[j+2];
        if (dot < .25) continue;
        x += normals[j]; y += normals[j+1]; z += normals[j+2];
        for (let d = 0; d < derivatives.length; d++) {
          const values = derivatives[d], offset = d * 3;
          delta[offset] += values[j];
          delta[offset+1] += values[j+1];
          delta[offset+2] += values[j+2];
        }
      }
      const length = Math.hypot(x,y,z) || 1;
      result[i] = x / length; result[i+1] = y / length; result[i+2] = z / length;
      for (let d = 0; d < changes.length; d++) {
        for (let axis = 0; axis < 3; axis++) changes[d][i+axis] = delta[d*3+axis] / length;
      }
    }
  }
  return {normals:result,derivatives:changes};
}
