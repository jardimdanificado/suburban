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
  await page.waitForFunction(()=>window.cartazismoCopySamples?.length);
  const result=await page.evaluate(async()=>{
    const {drawAdvertisement,ADVERTISEMENT_COMPOSITIONS,drawNoticePoster,NOTICE_POSTER_LAYOUTS}=await import('../js/city_advertisement_identity.js');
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
      ['Água mineral por R$ 123.456.789,00.','market'],
      ['Açúcar por R$ 4,99. Pacote de 1.000 g.','market'],
      ['Ferragens por R$ 20,00. Entrega na Av. Brasil.','toolmaker'],
      ['Café por R$ 8,50. Primeiro o café. Depois a conversa.','market'],
    ].map(([message,companyType])=>({message,companyType,companyName:'Mercado da Praça'}));
    const copySamples=window.cartazismoCopySamples;
    fixtures.push(...copySamples);
    const job={kind:'job',title:'Panificação',details:'3 vagas disponíveis',amount:1800,period:'BASE / HORA',issuer:'Padaria da Praça'},
      rent={kind:'rent',title:'Moradia',details:'2 cômodos · térreo',amount:500,period:'/ DIA',issuer:'Casa das Flores'},
      notices=[job,rent,{...job,amount:0},{...rent,amount:0},{...job,amount:null},{...rent,amount:null},
        {...job,amount:12345678900},{...rent,amount:12345678900},{...job,period:''},{...rent,period:''}];
    const logo={background:'#b62e36',foreground:'#fff1c8',pattern:1},violations=[],outputs=[],noticeImages=[];
    const sizes=[[512,256,0,0],[256,128,17,23],[320,180,0,0],[1024,512,0,0],[128,64,8,9]];
    let commercialCount=0,noticeCount=0;
    const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    function render(draw,item,width,height,x,y,meta){
      const canvas=document.createElement('canvas');canvas.width=width+x;canvas.height=height+y;
      const ctx=canvas.getContext('2d'),fillText=ctx.fillText.bind(ctx),painted=[];
      ctx.fillText=function(text,px,py,...args){
        const m=this.measureText(text),box={left:px-m.actualBoundingBoxLeft,right:px+m.actualBoundingBoxRight,top:py-m.actualBoundingBoxAscent,bottom:py+m.actualBoundingBoxDescent};
        if(text&&this.font.includes('Suburban')){
          painted.push({text:String(text),...box});
          if(box.left<x-.3||box.right>x+width+.3||box.top<y-.3||box.bottom>y+height+.3)violations.push({type:'bounds',width,height,...meta,text,box});
        }
        return fillText(text,px,py,...args);
      };
      draw(ctx,item,x,y,width,height);
      for(let a=0;a<painted.length;a++)for(let b=a+1;b<painted.length;b++){
        if(overlaps(painted[a],painted[b]))violations.push({type:'overlap',width,height,...meta,first:painted[a].text,second:painted[b].text});
      }
      return canvas;
    }
    for(const [width,height,x,y]of sizes){
      for(let id=0;id<ADVERTISEMENT_COMPOSITIONS.length;id++)for(let f=0;f<fixtures.length;f++){
        const item={...fixtures[f],id,companyLogo:logo},
          canvas=render(drawAdvertisement,item,width,height,x,y,{category:'commercial',id,f});
        if(width===512&&id===2)outputs.push(canvas.toDataURL());
        commercialCount++;
      }
      for(let id=0;id<NOTICE_POSTER_LAYOUTS.length/2;id++)for(let f=0;f<notices.length;f++){
        const canvas=render(drawNoticePoster,{...notices[f],id},width,height,x,y,{category:notices[f].kind,id,f});
        if(width===512&&f<2)noticeImages.push(canvas.toDataURL());
        noticeCount++;
      }
    }
    async function sheet(images,columns=3){
      const canvas=document.createElement('canvas');canvas.width=512*columns;canvas.height=256*Math.ceil(images.length/columns);
      const ctx=canvas.getContext('2d');
      for(let i=0;i<images.length;i++){
        const image=new Image();image.src=images[i];await image.decode();ctx.drawImage(image,(i%columns)*512,Math.floor(i/columns)*256);
      }
      return canvas.toDataURL();
    }
    const commercialImages=[...document.querySelectorAll('#grid .card canvas')].slice(0,ADVERTISEMENT_COMPOSITIONS.length).map(c=>c.toDataURL()),
      everydayImages=[...document.querySelectorAll('#everyday canvas')].map(c=>c.toDataURL());
    return {count:commercialCount+noticeCount,commercialCount,noticeCount,commercialLayouts:ADVERTISEMENT_COMPOSITIONS.length,noticeLayouts:NOTICE_POSTER_LAYOUTS.length,
      copySamples:copySamples.map(({companyType,message})=>({companyType,message})),
      violations,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status})),edges:await sheet(outputs),six:await sheet(commercialImages),notices:await sheet(noticeImages),everyday:await sheet(everydayImages)};
  });
  const out=output;await mkdir(out,{recursive:true});
  for(const key of ['six','edges','notices','everyday']){await writeFile(`${out}/${key}.png`,Buffer.from(result[key].split(',')[1],'base64'));delete result[key];}
  result.errors=errors;result.browser=browser.version();result.externalNetwork='blocked';result.output=out;
  await writeFile(out+'/verification.json',JSON.stringify(result,null,2));
  await page.screenshot({path:out+'/gallery.png',fullPage:true});
  await page.locator('#everyday').screenshot({path:out+'/copy-gallery.png'});
  console.log(JSON.stringify(result,null,2));
  if(errors.length||result.violations.length)process.exitCode=1;
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
