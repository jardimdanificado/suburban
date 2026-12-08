import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const words=await import(pathToFileURL(resolve(process.argv[2]||'.','js/vocabulario.js')).href),mode=process.argv[3]||'warm';
const cpu=process.threadCpuUsage(),at=performance.now();let result;if(mode==='warm'){words.aquecerCatalogos();}else result=words.classificarPalavraCompleta('casa');const used=process.threadCpuUsage(cpu);console.log(JSON.stringify({root:process.argv[2],mode,wallMs:performance.now()-at,cpuMs:(used.user+used.system)/1000,result}));
