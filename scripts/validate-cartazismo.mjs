import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
// Uses an installed browser; no dependency is added to the application.
const playwright=process.env.SUBURBAN_BENCH_PLAYWRIGHT,chromiumPath=process.env.SUBURBAN_BENCH_CHROMIUM;
if(!playwright||!chromiumPath)throw Error('Set SUBURBAN_BENCH_PLAYWRIGHT to the Playwright module and SUBURBAN_BENCH_CHROMIUM to the browser executable.');
const {chromium}=await import(pathToFileURL(resolve(playwright)).href);
const root=fileURLToPath(new URL('../',import.meta.url));
const output=resolve(process.argv[2]||'/tmp/suburban-cartazismo');
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!path.startsWith(root))throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.ttf':'font/ttf'})[extname(path)]||'application/octet-stream');res.end(await readFile(path));}catch{res.statusCode=404;res.end();}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({executablePath:resolve(chromiumPath),headless:true,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1640,height:1100},deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('https://**/*',route=>route.abort());
 await page.goto(`http://127.0.0.1:${server.address().port}/tests/advertisement_layouts_preview.html`,{waitUntil:'networkidle'});
 await page.waitForSelector('.card canvas');
 const result=await page.evaluate(async()=>{
  const {drawAdvertisement}=await import('../js/city_advertisement_identity.js');
  const fixtures=[
   ['Banana prata (unidade) por R$ 2,50.','greengrocer'],
   ['Açúcar cristal (pacote de 500g) por R$ 4,99.','market'],
   ['Filé de peixe por R$ 18,90/kg.','fishery'],
   ['Arroz por R$ 1.234,56.','market'],
   ['R$ 2,50 o quilo da banana.','greengrocer'],
   ['Café por R$ 12,90 o pacote de 500g.','market'],
   ['Lavagem de roupas delicadas, secagem e entrega gratuitas no bairro.','laundromat'],
   ['Consulta especializada para crianças com agendamento gratuito.','clinic'],
   ['Banco Master 150% CDI','bank'],
   ['Produto especial '.repeat(45),'market'],
   ['Supermercado'.repeat(10)+' por R$ 2,50.','market'],
   ['Água mineral por R$ 123.456.789,00.','market']
  ];
  const logo={background:'#b62e36',foreground:'#fff1c8',pattern:1},violations=[];
  let count=0;
  const outputs=[];
  for(const [width,height,x,y]of [[512,256,0,0],[256,128,17,23],[320,180,0,0],[1024,512,0,0],[128,64,8,9]]){
   for(let id=0;id<6;id++)for(let f=0;f<fixtures.length;f++){
    const [message,companyType]=fixtures[f],canvas=document.createElement('canvas');canvas.width=width+x;canvas.height=height+y;
    const ctx=canvas.getContext('2d'),fillText=ctx.fillText.bind(ctx),painted=[];
    ctx.fillText=function(text,px,py,...args){
     const m=this.measureText(text),box={left:px-m.actualBoundingBoxLeft,right:px+m.actualBoundingBoxRight,top:py-m.actualBoundingBoxAscent,bottom:py+m.actualBoundingBoxDescent};
     if(text&&this.font.includes('Suburban')){
      const label=String(text),region=label==='R$'||this.font.includes('Suburban Preco')?'price':label.includes('MERCADO DA PRAÇA')?'merchant':'copy';
      painted.push({text:label,region,...box});
      if(box.left<x-.3||box.right>x+width+.3||box.top<y-.3||box.bottom>y+height+.3)violations.push({type:'bounds',width,height,id,f,text,box});
     }
     return fillText(text,px,py,...args);
    };
    drawAdvertisement(ctx,{id,companyType,companyName:'Mercado da Praça',companyLogo:logo,message},x,y,width,height);
    for(const p of painted.filter(p=>p.region==='price'))for(const c of painted.filter(p=>p.region!=='price')){
      if(p.left<c.right&&p.right>c.left&&p.top<c.bottom&&p.bottom>c.top)violations.push({type:'overlap',width,height,id,f,price:p.text,copy:c.text});
    }
    if(width===512&&id===2)outputs.push(canvas.toDataURL());
    count++;
   }
  }
  const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=256*4;
  const sctx=sheet.getContext('2d');
  for(let i=0;i<outputs.length;i++){const image=new Image();image.src=outputs[i];await image.decode();sctx.drawImage(image,(i%3)*512,Math.floor(i/3)*256);}
  const six=document.createElement('canvas');six.width=1536;six.height=512;const s=six.getContext('2d');
  [...document.querySelectorAll('.card canvas')].slice(0,6).forEach((c,i)=>s.drawImage(c,(i%3)*512,Math.floor(i/3)*256));
  return {count,violations,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),edges:sheet.toDataURL(),six:six.toDataURL()};
 });
 const out=output;await mkdir(out,{recursive:true});
 for(const key of ['six','edges']){await writeFile(`${out}/${key}.png`,Buffer.from(result[key].split(',')[1],'base64'));delete result[key];}
 result.errors=errors;result.browser=browser.version();result.externalNetwork='blocked';result.output=out;
 await writeFile(out+'/verification.json',JSON.stringify(result,null,2));
 await page.screenshot({path:out+'/gallery.png',fullPage:true});
 console.log(JSON.stringify(result,null,2));
 if(errors.length||result.violations.length)process.exitCode=1;
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
