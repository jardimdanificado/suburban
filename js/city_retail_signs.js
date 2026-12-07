import {drawPixelText} from './pixel_text.js?v=pixel-text-1';

const RETAIL_TYPES=new Set([
 'market','greengrocer','bakery','restaurant','juice_bar','petiscaria','bar','clothing_store',
 'sports_shop','thrift_store','pharmacy','artisan','publisher','cycle_shop','boat_shop','jeweler',
 'shoemaker','pottery'
]);
const PALETTES=[
 {board:0x176f68,trim:0xffd24e,bulbs:[0xff4f6d,0xffd34e,0x63e4d0,0xfff2cf]},
 {board:0xc63f63,trim:0xffdf65,bulbs:[0x64e6ce,0xffef7a,0x8ce65f,0xff8e54]},
 {board:0x315f9b,trim:0xffc94c,bulbs:[0xff6178,0xffe66d,0x6bf0cf,0xffa24d]},
 {board:0xe47a29,trim:0x4f9c64,bulbs:[0xffe56b,0xf56c8e,0x67ded1,0xfff3ce]},
 {board:0x68458e,trim:0xffcd4a,bulbs:[0xff7080,0x70e5d2,0xffe971,0xff9b4b]},
 {board:0x39744a,trim:0xffd249,bulbs:[0xff5e68,0xffe36b,0x5cdbd0,0xfff0ce]}
];
const SLOGANS={
 market:['PREÇO QUE SAMBA SOZINHO','TUDO FRESCO, ATÉ O BOATO','PROMOÇÃO COM PASSINHO'],
 greengrocer:['BANANA COM ESTRELA','FRUTA EM RITMO DE FESTA','TOMATE DE ALTO ASTRAL'],
 bakery:['PÃO QUENTE, JUÍZO FRIO','BOLINHO COM VIDA PRÓPRIA','CALORIAS EM FANTASIA'],
 restaurant:['PRATO FEITO, SAMBA DESFEITO','A FOME SAI DANÇANDO','MOLHO COM PERSONALIDADE'],
 juice_bar:['SUCO QUE PUXA TRIO','FRUTA NO LIQUIDIFICADOR, FOLIA NO COPO','GELO COM CARTEIRA ASSINADA'],
 petiscaria:['PETISCO, PIMENTA E OPINIÃO','PORÇÃO MAIOR QUE O PLANO','MOLHO EM CLIMA DE CARNAVAL'],
 bar:['REFRIGERANTE COM SWING','GELO, LIMÃO E DECISÕES','COPO CHEIO, HISTÓRIA LONGA'],
 clothing_store:['MODA EM VOLUME MÁXIMO','ROUPA QUE CHEGA ANTES','BRILHO APROVADO PELO ESPELHO'],
 sports_shop:['TÊNIS COM SONHO OLÍMPICO','ENERGIA DE CAMPEÃO DE BAIRRO','BOLA COM AGENDA CHEIA'],
 thrift_store:['SEGUNDA VIDA, PRIMEIRO DRAMA','MODA COM PASSADO ILUSTRE','ACHADO DE ALTO ESCÂNDALO'],
 pharmacy:['XAROPE COM SWING','CURATIVO PARA O COTIDIANO','VITAMINA EM RITMO DE FESTA'],
 artisan:['ARTESANATO COM OPINIÃO','FEITO À MÃO, QUASE ÀS PRESSAS','CESTA COM PRESENÇA DE PALCO'],
 publisher:['LIVRO, PAPEL E REVELAÇÃO','LEITURA COM EFEITO ESPECIAL','HISTÓRIA MAIS LONGA QUE A FILA'],
 cycle_shop:['PEDAL, PURPURINA E PRESSA','BICICLETA COM PERSONALIDADE','RODA LIVRE, JUÍZO OPCIONAL'],
 boat_shop:['BARCO PRONTO PARA O DRAMA','NAVEGUE COM ESTILO EXAGERADO','VENTO, VELA E VAIDADE'],
 jeweler:['BRILHO QUE PEDE DOCUMENTO','BIJUTERIA COM EGO DE JOIA','GLAMOUR DE ALTO GIRO'],
 shoemaker:['SAPATO PRONTO PARA O DESFILE','PISADA COM PERSONALIDADE','PASSO FIRME, CADARÇO SOLTO'],
 pottery:['VASO COM PRESENÇA DE ESTRELA','CERÂMICA DE ALTO DRAMA','BARRO QUE VIROU CELEBRIDADE']
};
const hash=value=>{let out=2166136261;for(const char of String(value??''))out=Math.imul(out^char.charCodeAt(0),16777619);return out>>>0;};

export function isRetailSignType(type){return RETAIL_TYPES.has(type);}

export function addRetailSign(THREE,parent,{type,id,name,width=1.8,height=.62,x=0,y=0,z=0}){
 if(!isRetailSignType(type))return null;
 const seed=hash(`${type}:${id}`),palette=PALETTES[seed%PALETTES.length],group=new THREE.Group();
 const frame=new THREE.Mesh(new THREE.BoxGeometry(width,height,.13),new THREE.MeshLambertMaterial({color:palette.trim}));
 frame.castShadow=true;frame.receiveShadow=true;group.add(frame);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=180;
 const ctx=canvas.getContext('2d');
 const board=`#${palette.board.toString(16).padStart(6,'0')}`,trim=`#${palette.trim.toString(16).padStart(6,'0')}`;
 ctx.fillStyle=board;ctx.fillRect(0,0,512,180);ctx.fillStyle=trim;ctx.fillRect(7,7,498,166);ctx.fillStyle=board;ctx.fillRect(13,13,486,154);
 ctx.textAlign='center';ctx.textBaseline='middle';
 const title=String(name||({market:'MERCADINHO',greengrocer:'HORTIFRUTI',bakery:'PADARIA'}[type]||type.replaceAll('_',' '))).toLocaleUpperCase('pt-BR');
 ctx.fillStyle='#fff4d4';ctx.font='bold 42px monospace';drawPixelText(ctx,title.length>28?`${title.slice(0,26)}…`:title,256,57,456);
 const slogans=SLOGANS[type]||['OFERTA EM RITMO DE FESTA','PREÇO COM PERSONALIDADE'];
 const slogan=slogans[(seed>>>5)%slogans.length];ctx.fillStyle=trim;ctx.font='bold 23px monospace';drawPixelText(ctx,slogan,256,136,462);
 const texture=new THREE.CanvasTexture(canvas);texture.magFilter=texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.1,height-.1),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false}));
 face.position.z=.071;face.userData.marketSignTexture=texture;face.userData.skipStaticMerge=true;group.add(face);
 const pennantColors=[0xff526b,0xffd44f,0x52d6c3,0x8e65bd,0xff874f],flags=[];
 for(let i=0;i<5;i++){
  const shape=new THREE.Shape();shape.moveTo(-.065,.045);shape.lineTo(.065,.045);shape.lineTo(0,-.09);shape.closePath();
  const flag=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:pennantColors[(i+seed)%pennantColors.length],side:THREE.DoubleSide}));
  flag.position.set((i-2)*Math.min(.14,width*.15),height*.5+.025,.082);flag.userData.skipStaticMerge=true;group.add(flag);flags.push(flag);
 }
 const bulbs=[];
 for(let i=0;i<5;i++){
  const color=palette.bulbs[(i+seed)%palette.bulbs.length],material=new THREE.MeshBasicMaterial({color,toneMapped:false});
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.045,7,5),material);bulb.position.set((i-2)*width*.19,height*.5+.025,.105);bulb.userData.skipStaticMerge=true;group.add(bulb);
  bulbs.push({material,color,phase:(i*.71+(seed%19)*.11)});
 }
 group.position.set(x,y,z);group.userData.retailSignAnimation={bulbs,phase:(seed%31)*.17,lastTick:-1};
 parent.add(group);return group;
}

export function animateRetailSign(sign,time){
 const animation=sign?.userData?.retailSignAnimation;if(!animation)return;
 const tick=Math.floor(time*8);if(tick===animation.lastTick)return;animation.lastTick=tick;
 for(const {material,color,phase} of animation.bulbs){
  const glow=.68+.32*(.5+.5*Math.sin(time*2.1+phase+animation.phase));
  material.color.setHex(color).multiplyScalar(glow);
 }
}
