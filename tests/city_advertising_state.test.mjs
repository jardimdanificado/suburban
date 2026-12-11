import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from './helpers/city.mjs';
import {CityStateGraph,bindCityState} from '../js/city_state.js';
import {advertisementIdentity} from '../js/city_advertisement_identity.js';

test('advertising orders, escrow and installed identity survive save restoration and incremental snapshots',()=>{
  const city=setup({starter:true,population:24}),company=city.economy.businesses[0],seller=city.citizens[3];
  const support={kind:'street-graffiti',surface:'sign',key:'advertisement:sign:fixture',buildingId:company.id,
    position:{x:company.door.x+2,y:company.door.y,z:1.15},approach:{x:company.door.x+2,y:company.door.y+1},width:1.2,height:.65};
  const identity=advertisementIdentity(city,company,seller),owners=[{accountId:'treasury',share:1,amount:290}];
  const job={id:91,status:'working',kind:'art-installation',progress:4,required:12,workerId:seller.id,
    payerAccountId:company.accountId,accountId:'gig:91',buildingId:company.id,point:{...support.approach},artworkFacadeSupport:support,
    artwork:{kind:'banner',message:'Produto por R$ 12,90.',materialUsed:'panfletos'},
    advertisement:{...identity,format:'poster',areaBuildingId:company.id,owners,permissionFee:290,laborFee:660,duration:10080,authorizedAt:city.minute}};
  city.accounts.set(job.accountId,{balance:990,name:'Reserva publicitária'});city.gigs.jobs.push(job);
  const piece={id:101,kind:'banner',message:job.artwork.message,...identity,commercial:true,support,
    permissionPaid:290,permissionPaidAt:city.minute,owners,expiresAt:city.minute+10080,advertisingPermission:{authorized:true,source:'paid-advertisement'},
    layers:[],entity:{x:support.position.x,y:support.position.y,properties:{name:'Anúncio de teste'}}};
  piece.entity.properties.cityUrbanArt=piece;city.justice.art.push(piece);
  city.gigs.lastAdvertisingMinute=city.minute;city.gigs.advertisingCursor=9;
  const sender=new CityStateGraph(),receiver=new CityStateGraph(),copy=receiver.apply(structuredClone(sender.encode({city}))).city;
  bindCityState(copy);
  const savedJob=copy.gigs.jobs.find(item=>item.id===job.id),savedPiece=copy.justice.art.find(item=>item.id===piece.id);
  assert.equal(copy.gigs.city,copy);assert.equal(typeof copy.gigs.createAdvertisementOrder,'function');
  assert.deepEqual(savedJob.advertisement,job.advertisement);assert.equal(savedJob.artworkFacadeSupport,savedPiece.support);
  assert.equal(savedJob.advertisement.companyLogo,savedPiece.companyLogo);assert.equal(savedJob.advertisement.owners,savedPiece.owners);
  assert.equal(savedPiece.entity.properties.cityUrbanArt,savedPiece);assert.equal(savedPiece.permissionPaid,290);
  assert.deepEqual(savedPiece.advertisingPermission,piece.advertisingPermission);assert.equal(savedPiece.expiresAt,piece.expiresAt);
  assert.equal(copy.accounts.get(job.accountId).balance,990);assert.equal(copy.gigs.advertisingCursor,9);
  job.progress=8;city.accounts.get(job.accountId).balance=700;piece.expiresAt+=60;city.gigs.advertisingCursor=10;
  const delta=receiver.apply(structuredClone(sender.encode({city}))).city;bindCityState(delta);
  assert.equal(delta.gigs.jobs.find(item=>item.id===job.id),savedJob);assert.equal(savedJob.progress,8);
  assert.equal(delta.justice.art.find(item=>item.id===piece.id),savedPiece);assert.equal(savedPiece.expiresAt,piece.expiresAt);
  assert.equal(delta.accounts.get(job.accountId).balance,700);assert.equal(delta.gigs.advertisingCursor,10);
});

test('legacy installed advertisements recover their merchant type when city state is restored',()=>{
  const city=setup({starter:true,population:24}),company=city.economy.businesses[0],piece={
    id:9101,kind:'banner',companyId:company.id,commercial:true,message:'Visite nosso estabelecimento.',
    layers:[],entity:{x:company.entity.x,y:company.entity.y,destroyed:false,properties:{}}
  };
  city.justice.art.push(piece);city.justice.ensureState();
  assert.equal(piece.companyType,company.type);
});
