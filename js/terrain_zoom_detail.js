// Fine geometry disappears below a few screen pixels. Keep the same ground
// textures and height field; only the visible mesh density changes with zoom.
const CLOSE=Object.freeze({band:2,grassAxis:24,smallDetails:true,coastSteps:4,waterSteps:4,beachSteps:12,foamSteps:8});
const MID=Object.freeze({band:1,grassAxis:12,smallDetails:true,coastSteps:2,waterSteps:2,beachSteps:6,foamSteps:4});
const FAR=Object.freeze({band:0,grassAxis:0,smallDetails:false,coastSteps:1,waterSteps:1,beachSteps:3,foamSteps:2});
const MOBILE_CLOSE=Object.freeze({band:1,grassAxis:8,smallDetails:false,coastSteps:2,waterSteps:2,beachSteps:6,foamSteps:4});
const MOBILE_MID=Object.freeze({band:1,grassAxis:4,smallDetails:false,coastSteps:1,waterSteps:1,beachSteps:3,foamSteps:2});
// At overview scale the surface texture carries the canopy color; small tufts
// retain relief without enlarged blades or flower clusters.
const OVERVIEW=Object.freeze({...FAR,grassAxis:4,smallDetails:false});
export function terrainZoomDetail(zoom,perspective=false,mobile=false,pixelsPerTile=Infinity){
  const close = mobile ? MOBILE_CLOSE : CLOSE;
  if (perspective) return close;
  if (!(zoom >= .55) || pixelsPerTile < 4) return FAR;
  if (pixelsPerTile < 12) return OVERVIEW;
  if (mobile) return zoom >= .85 ? close : MOBILE_MID;
  return zoom >= .85 && pixelsPerTile >= 24 ? close : MID;
}
