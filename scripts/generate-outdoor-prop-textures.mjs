// Rebuild painted seams/wear, then bake the bundled CC0 grain and fibers.
// Requires Python 3 with Pillow; no npm dependencies are needed.
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {outdoorPropAtlasPixels} from '../js/outdoor_prop_materials.js';

const output=fileURLToPath(new URL('../data/textures/outdoor-props/',import.meta.url));
const {width,height,data,normal}=outdoorPropAtlasPixels();
mkdirSync(output,{recursive:true});
const encode=`from PIL import Image
from pathlib import Path
import sys
image = Image.frombytes('RGBA', (int(sys.argv[2]), int(sys.argv[3])), Path(sys.argv[4]).read_bytes())
image.save(sys.argv[1], format='PNG', optimize=True)
`;
const temporary=mkdtempSync(join(tmpdir(),'suburban-prop-atlas-'));
try{
 for(const [name,pixels]of [['color',data],['normal',normal]]){
  const path=`${output}${name}.png`,raw=join(temporary,`${name}.rgba`);
  writeFileSync(raw,pixels);
  execFileSync('python3',['-c',encode,path,String(width),String(height),raw],{timeout:30000});
  console.log(`${path} (${width}×${height})`);
 }
 execFileSync('python3',[fileURLToPath(new URL('./bake-cc0-prop-atlas.py',import.meta.url))],{timeout:60000,stdio:'inherit'});
}finally{
 rmSync(temporary,{recursive:true,force:true});
}
