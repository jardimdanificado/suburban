import {bindClothingPhotoCapture,captureClothingCityPhoto} from '../js/city_clothing_photo_capture.js';
import {makeCampaignShirtPrint} from '../js/city_clothing_campaign_prints.js';

// A small, explicit city demonstration. Both images are actual offscreen
// photographs of this scene, with different viewpoints, people and lighting.
export async function createClothingPhotoFixtures(THREE,gpu,models){
  const scene=new THREE.Scene(),resources=[],materials=[];
  const material=color=>{const value=new THREE.MeshLambertMaterial({color});materials.push(value);return value;};
  const mesh=(geometry,color,x,y,z)=>{resources.push(geometry);const value=new THREE.Mesh(geometry,material(color));value.position.set(x,y,z);scene.add(value);return value;};
  const box=(w,h,d,color,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),color,x,y,z);
  box(19,.12,17,0x9aaa70,0,-.08,0);box(19,.06,3,0x555c61,0,.02,4.2);box(3,.06,17,0x555c61,-4.7,.025,0);
  for(let i=-4;i<5;i++)box(.68,.012,.1,0xe8dfb7,i*1.9,.06,4.2);
  box(6.3,.12,5.6,0xd5c2a1,.8,.03,-.3);box(1.4,.16,5.6,0xe6d3ac,.8,.12,-.3);
  box(1.7,.18,1.7,0x7b8372,.8,.21,-.7);mesh(new THREE.CylinderGeometry(.72,.8,.32,12),0xb9d3d5,.8,.46,-.7);
  mesh(new THREE.CylinderGeometry(.21,.3,.58,10),0xc7c3ac,.8,.84,-.7);
  function house(x,z,color,height=2.4){
    box(2.6,height,2.8,color,x,height/2,z);const roof=mesh(new THREE.ConeGeometry(2.25,1.1,4),0x9c523f,x,height+.52,z);roof.rotation.y=Math.PI/4;
    box(.6,1.25,.06,0x4b594e,x,height*.27,z+1.43);box(.64,.64,.07,0xa4ccd0,x-.78,height*.65,z+1.44);box(.64,.64,.07,0xa4ccd0,x+.78,height*.65,z+1.44);
  }
  house(-1.8,-5.3,0xd79f69);house(2,-5.3,0xc9d7b7,2.8);house(6,-4.7,0xe5c9a9,2.2);house(6.3,1.1,0xc59480,2.7);house(-7.6,-1.8,0xc9d1a8);
  for(const [x,z]of [[-2.2,-2.2],[3.7,-1.5],[-1.9,1.7],[3.8,1.8],[-7.4,6.5],[6.9,6.6]]){
    mesh(new THREE.CylinderGeometry(.14,.2,1.5,6),0x76543e,x,.75,z);mesh(new THREE.IcosahedronGeometry(1.03,0),0x527d4b,x,1.8,z);
  }
  for(const [x,z]of [[-1.7,.6],[3.3,.6]]){box(1.4,.12,.42,0x966c42,x,.5,z);box(.11,.5,.32,0x525d53,x-.5,.25,z);box(.11,.5,.32,0x525d53,x+.5,.25,z);}
  for(const [x,z]of [[-3,2.5],[4.7,2.4]]){mesh(new THREE.CylinderGeometry(.055,.055,2.8,6),0x4e5754,x,1.4,z);mesh(new THREE.SphereGeometry(.2,8,6),0xf0e8c0,x,2.92,z);}
  const citizens=[];
  for(const [i,[x,z]]of [[-1.1,2.6],[1.8,2.1],[2.8,-2.6],[-3.3,4.8],[4.7,4.5]].entries()){
    const outfit=models.outfits.get('idle:0:camisa'),person=new THREE.Group();
    const body=new THREE.Mesh(outfit.body,material([0xc68e6a,0x986b4e,0xe0b88b][i%3])),clothes=new THREE.Mesh(outfit.clothes,material([0x467184,0xb56a4a,0xe3cf8c,0x647e58,0xa96d85][i]));
    person.add(body,clothes);person.scale.setScalar(1.18);person.position.set(x,.09,z);person.rotation.y=.45+i*.7;scene.add(person);citizens.push(person);
  }
  const sky=new THREE.HemisphereLight(0xe8f4ff,0x6c694b,2.1),sun=new THREE.DirectionalLight(0xfff0cf,2.5);sun.position.set(-4,10,8);scene.add(sky,sun);
  const camera=new THREE.PerspectiveCamera(46,4/3,.1,70),city={minute:720,municipalIdentity:{name:'Cidade de demonstração'},buildings:[{entity:{x:.8,y:-.7,properties:{name:'Praça das árvores · meio-dia'}}}]};
  const host={renderer:gpu,scene,camX:.8,camY:-.7};
  scene.background=new THREE.Color(0xbad9e3);camera.position.set(9.8,8.3,13.8);camera.lookAt(.5,.8,-1);
  bindClothingPhotoCapture(host,THREE,city,camera);
  const squarePhoto=captureClothingCityPhoto(city);
  city.minute=1080;city.buildings=[{entity:{x:-3.7,y:4.2,properties:{name:'Rua das casas · entardecer'}}}];host.camX=-3.7;host.camY=4.2;
  scene.background=new THREE.Color(0xd8ac93);sky.color.setHex(0xf7cba5);sky.intensity=1.35;sun.color.setHex(0xffb67b);sun.intensity=2.6;sun.position.set(-10,3.5,5);
  camera.position.set(-9,4.3,10.6);camera.lookAt(.1,1,-2.7);citizens[0].position.set(-2.3,.09,4.9);citizens[1].position.set(.5,.09,4.6);
  bindClothingPhotoCapture(host,THREE,city,camera);
  const streetPhoto=captureClothingCityPhoto(city);
  const load=photo=>new Promise((resolve,reject)=>{const canvas=new Image();canvas.onload=()=>resolve({photo,canvas,label:photo.title,version:1});canvas.onerror=()=>reject(Error('Falha ao carregar fotografia da cidade de demonstração.'));canvas.src=photo.dataURL;});
  const [square,street]=await Promise.all([load(squarePhoto),load(streetPhoto)]);
  for(const geometry of resources)geometry.dispose();for(const value of materials)value.dispose();

  const candidate={id:901,bodyHeightCm:172,bodyWeightKg:76,bodyMetricsSeed:901,political:{partyId:7},wardrobe:[{color:'#285c4d'}],wearingIndex:0,entity:{id:901,properties:{name:'Lia da Praça',render:{color:0xb67a55,size:1}}}};
  const flag={background:'#285c4d',foreground:'#f8e6b8',colors:['#285c4d','#f8e6b8','#d8a950','#f8e6b8'],backgroundStyle:'solid',texts:[],emblems:[{skin:'favorite-glyph:42',x:.3,y:.18,w:.4,h:.64,color:'#f8e6b8'}]},party={id:7,active:true,name:'Partido da Praça',short:'PP',number:27,flag};
  const nomination={citizenId:candidate.id,partyId:party.id,name:'Lia da Praça',candidateNumber:27,partyNumber:27,promises:[]},election={id:'demonstracao-1',status:'campaign',voteAt:4000,candidates:[nomination],councilCandidates:[]};
  const campaignCity={initialSeed:901,minute:1900,politics:{active:election,party:id=>id===party.id?party:null,canRun:()=>true},society:{citizen:id=>id===candidate.id?candidate:null}};
  const campaign=makeCampaignShirtPrint(campaignCity,party,1),pose=campaign.picture.data.candidatePose;
  models.ensurePortraitPoseLoaded(pose.clip,pose.frame);await models._portraitChain;
  return {square,street,campaign,candidate,party,campaignCity,campaignHost:{renderer:gpu,cityCitizenModels:models},evidence:{cityName:city.municipalIdentity.name,locations:[square.photo.place,street.photo.place],moments:[square.photo.capturedAt,street.photo.capturedAt],candidateName:campaign.candidateName,candidateNumber:campaign.candidateNumber,electionId:campaign.electionId}};
}
