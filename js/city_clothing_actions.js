import {craftClothingPattern,createClothingLine} from './city_clothing.js';

const PHOTO_LAYOUTS=new Set(['foto-cartao-postal','foto-cartao-costas']);
const text=value=>String(value||'').slice(0,120);
function fail(city,message){city.lastError=message;return false;}
function photoSnapshot(photo){
  if(photo?.kind!=='city-scene'||typeof photo.dataURL!=='string'||photo.dataURL.length>512*1024||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.dataURL))return null;
  if(!Number.isInteger(photo.width)||photo.width<1||photo.width>512||!Number.isInteger(photo.height)||photo.height<1||photo.height>512||!Number.isFinite(photo.capturedAt)||!Number.isFinite(photo.place?.x)||!Number.isFinite(photo.place?.y))return null;
  return Object.freeze({kind:'city-scene',dataURL:photo.dataURL,width:photo.width,height:photo.height,capturedAt:photo.capturedAt,cityName:text(photo.cityName),title:text(photo.title||photo.place.label),place:Object.freeze({x:photo.place.x,y:photo.place.y,label:text(photo.place.label)})});
}

/** Commands run identically in the local city and authoritative worker.
 * Only immutable photographic data enters the saved simulation graph. */
export function clothingAction(city,action,data={}){
  const building=city.building(data.buildingId);
  if(!building||building.entity?.destroyed||!['tailor','clothing_store'].includes(building.type))return fail(city,'Selecione uma confecção ou loja de roupas disponível.');
  if(action==='pattern')return craftClothingPattern(city,building,{applyToStock:true});
  if(action==='line')return createClothingLine(city,building);
  if(action!=='photo-line')return fail(city,'Ação de roupas desconhecida.');
  const photo=photoSnapshot(data.photo);
  if(!photo||!PHOTO_LAYOUTS.has(data.layoutId))return fail(city,'A fotografia ou a disposição da estampa é inválida.');
  const serial=(city.clothingPhotoSerial||0)+1,photoId=`city-photo-${serial}`;
  const saved=Object.freeze({...photo,photoId}),artPrint=Object.freeze({kind:'city-photo',garmentUV:'panels-v1',layoutId:data.layoutId,cacheKey:photoId+':'+data.layoutId,picture:Object.freeze({kind:'city-scene',photo:saved}),background:'#f3eee3',message:saved.title});
  const line=createClothingLine(city,building,{piece:'camiseta',artPrint,color:'#f3eee3',name:`${saved.title||'Fotografia da cidade'} · D${Math.floor(saved.capturedAt/1440)+1}`});
  if(!line)return fail(city,'Não foi possível criar a linha fotográfica.');
  city.clothingPhotoSerial=serial;city.clothingPhotos??=[];city.clothingPhotos.push(saved);
  if(city.clothingPhotos.length>24)city.clothingPhotos.splice(0,city.clothingPhotos.length-24);
  return line;
}
