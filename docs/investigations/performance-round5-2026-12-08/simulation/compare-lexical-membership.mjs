import {writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'.'),out=process.argv[3],target=pathToFileURL(resolve(root,'js/vocabulario.js')).href;
registerHooks({load(url,context,next){const result=next(url,context);if(url===target){let source=String(result.source);source+=source.includes('function verboNoCatalogo(')?'\nexport {verboNoCatalogo as __member, normalizaLexema as __normalize};':'\nconst __member=key=>catalogoVerbal().has(key);export {__member, normalizaLexema as __normalize};';return {...result,source};}return result;}});
const words=await import(target),{CENAS}=await import(pathToFileURL(resolve(root,'js/gerador_textos.js')).href);
const firstAt=performance.now(),firstCpu=process.threadCpuUsage();words.aquecerCatalogos();const used=process.threadCpuUsage(firstCpu),warmMs=performance.now()-firstAt;
const hash=createHash('sha256'),positive=[],counts={total:0,members:0};
const candidates=[...words.vocabulario.palavras,'','pôr','por','ser','ir','ter','dar','ver','conter','manter','rever','prover','compor','repor','sobrepor','contrapor','transpor','mão','cidadãos','maçãs','progresso','falar','trabalhando','Casa','ABC','civilização-xyzt','inventazir','inventazando',null,undefined,42];
const at=performance.now();for(const raw of candidates){const key=words.__normalize(raw),member=words.__member(key);counts.total++;counts.members+=Number(member);hash.update(JSON.stringify([raw,member]));if(member)positive.push(key);}
const memberMs=performance.now()-at;
const infoHash=createHash('sha256');let infos=0;const infoAt=performance.now();for(const raw of candidates){infoHash.update(JSON.stringify(words.classificarPalavraCompleta(raw)));infos++;}
const infoMs=performance.now()-infoAt;
const sceneHash=createHash('sha256');let scenes=0;for(const [theme,rows]of Object.entries(CENAS)){sceneHash.update(JSON.stringify([theme,rows]));scenes+=rows.length;}
let rngCalls=0,seed=1337;const rng=()=>{rngCalls++;return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;};const textHash=createHash('sha256');for(let i=0;i<256;i++)textHash.update(words.gerarFrase({tema:words.TEMAS_DO_JOGO[i%words.TEMAS_DO_JOGO.length],random:rng}));
const result={node:process.version,root,warmMs,warmCpuMs:(used.user+used.system)/1000,memberMs,counts,memberHash:hash.digest('hex'),infoMs,infos,infoHash:infoHash.digest('hex'),scenes,sceneHash:sceneHash.digest('hex'),rngCalls,rngSeed:seed,textHash:textHash.digest('hex'),scope:'Cold aquecerCatalogos includes scene construction and lexical work; timing excludes module loading. Full normalized vocabulary plus edge cases compared for membership and every public lexical info field. Scene content/order and seeded phrases independently hashed.'};if(out)writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
