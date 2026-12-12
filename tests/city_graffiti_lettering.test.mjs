import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutGraffitiLettering, drawGraffitiLettering } from '../js/city_graffiti_lettering.js';
import {VECTOR_GRAFFITI_STYLES,GRAFFITI_LETTER_FAMILIES} from '../js/city_graffiti_styles.js';

const STYLES = VECTOR_GRAFFITI_STYLES;
const EPS = 1e-6;
const completeText = plan => plan.glyphs.map(glyph => glyph.char).join('');
const commands = glyph => glyph.paths.flat();
const pathSignature = plan => plan.glyphs.map(glyph => glyph.paths.map(path => path.map(cmd => cmd.op).join('')).join('/')).join('|');

function checkBounds(plan, text, width, height) {
  assert.equal(plan.text, text);
  assert.equal(completeText(plan), text, 'layout must retain every grapheme, whitespace and explicit newline');
  const b = plan.bounds;
  for (const value of [b.x, b.y, b.width, b.height, b.minX, b.minY, b.maxX, b.maxY]) assert(Number.isFinite(value));
  assert(b.minX >= -EPS && b.minY >= -EPS, `ink starts outside ${width}x${height}: ${JSON.stringify(b)}`);
  assert(b.maxX <= width + EPS && b.maxY <= height + EPS, `ink exceeds ${width}x${height}: ${JSON.stringify(b)}`);
  assert(b.width >= 0 && b.height >= 0);
  for (const glyph of plan.glyphs) {
    assert(Number.isFinite(glyph.advance));
    for (const command of commands(glyph)) {
      assert(['M', 'L', 'Q', 'C', 'Z'].includes(command.op), `unsupported vector command ${command.op}`);
      for (const [key, value] of Object.entries(command)) if (key !== 'op') assert(Number.isFinite(value), `nonfinite ${key} in ${glyph.char}`);
    }
  }
}

// This records real drawing commands, independent of the layout's reported bounds.
// The context deliberately has no browser font rasterizer and cannot hide clipping.
function recordingContext() {
  const ctx = { canvas: { width: 1200, height: 800 }, globalAlpha: 1, lineWidth: 1, records: [], stack: [], path: [] };
  for (const op of ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect']) {
    ctx[op] = (...args) => { assert(args.every(Number.isFinite), `${op} requires finite coordinates`); ctx.path.push({ op, args }); };
  }
  ctx.beginPath = () => { ctx.path = []; };
  ctx.closePath = () => ctx.path.push({ op: 'closePath', args: [] });
  for (const op of ['stroke', 'fill']) ctx[op] = (...args) => ctx.records.push({ op, args, path: structuredClone(ctx.path), lineWidth: ctx.lineWidth, lineCap: ctx.lineCap, alpha: ctx.globalAlpha, color: op === 'stroke' ? ctx.strokeStyle : ctx.fillStyle });
  ctx.fillRect = (...args) => ctx.records.push({ op: 'fillRect', args, alpha: ctx.globalAlpha, color: ctx.fillStyle });
  ctx.save = () => ctx.stack.push({ globalAlpha: ctx.globalAlpha, lineWidth: ctx.lineWidth, fillStyle: ctx.fillStyle, strokeStyle: ctx.strokeStyle, lineCap: ctx.lineCap, lineJoin: ctx.lineJoin });
  ctx.restore = () => Object.assign(ctx, ctx.stack.pop() || {});
  ctx.createLinearGradient = () => ({ addColorStop() {} });
  ctx.createRadialGradient = () => ({ addColorStop() {} });
  ctx.fillText = ctx.strokeText = () => assert.fail('lettering must be original paths, independent of installed fonts');
  ctx.clip = () => assert.fail('fitting must account for ink bounds instead of cropping overflow');
  return ctx;
}

for (const style of STYLES) {
  test(`${style}: preserves whole text and fits narrow walls, bands, pillars and square surfaces`, () => {
    const messages = [
      'SUBURBAN',
      '  A RUA É NOSSA!  ',
      'AÇÃO, MEMÓRIA E CRIAÇÃO.\nNINGUÉM APAGA A RUA.',
      'UMAPALAVRASEMNENHUMESPAÇOPARATESTAROENCAIXE',
      'ÁGUA E CHÃO; A CIDADE VIVE. '.repeat(24).slice(0, 640),
    ];
    for (const [width, height] of [[256, 488], [768, 128], [96, 640], [256, 256], [1152, 896], [32, 32]]) {
      for (const text of messages) {
        const plan = layoutGraffitiLettering(text, { style, width, height, seed: 19, writerSeed: 701, tool: 'spray' });
        checkBounds(plan, text, width, height);
        assert(plan.fontSize > 0 && Number.isFinite(plan.fontSize));
        assert(plan.glyphs.filter(g => !/\s/u.test(g.char)).every(g => g.paths.length > 0), 'every visible character needs a vector mark');
      }
    }
  });
}

test('rendering is reproducible in any call order and does not consume global randomness', () => {
  const opts = { style: 'tag', width: 650, height: 220, seed: 16, writerSeed: 504 };
  const expected = layoutGraffitiLettering('RUA 2026', opts);
  const originalRandom = Math.random;
  Math.random = () => { throw new Error('global randomness would change saved artwork between renders'); };
  try {
    layoutGraffitiLettering('OUTRO AUTOR', { ...opts, seed: 999, writerSeed: 9 });
    assert.deepEqual(layoutGraffitiLettering('RUA 2026', opts), expected);
    const a = recordingContext(), b = recordingContext();
    drawGraffitiLettering(a, 'RUA 2026', opts);
    drawGraffitiLettering(b, 'RUA 2026', opts);
    assert.deepEqual(a.records, b.records);
  } finally { Math.random = originalRandom; }
});

test('writer identity persists between executions while a different writer changes the letter drawing', () => {
  for (const style of STYLES) {
    const base = { style, width: 750, height: 230, writerSeed: 77 };
    const first = layoutGraffitiLettering('SUBURBAN', { ...base, seed: 1 });
    const next = layoutGraffitiLettering('SUBURBAN', { ...base, seed: 9999 });
    const other = layoutGraffitiLettering('SUBURBAN', { ...base, writerSeed: 81, seed: 1 });
    assert.deepEqual(first.writer, next.writer, `${style}: execution id must not choose a new writer`);
    assert.equal(pathSignature(first), pathSignature(next), `${style}: repeated writing must retain the same letter construction`);
    assert.notDeepEqual(first.writer, other.writer);
    assert.notDeepEqual(first.glyphs.map(g => g.paths), other.glyphs.map(g => g.paths), `${style}: writer variation must affect the actual drawing`);
  }
});

test('all Portuguese accents, digits and punctuation have ink and preserve composed/decomposed input', () => {
  const text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 ÀÁÂÃÄÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÇ àáâãäèéêëìíîïòóôõöùúûüç A\u0301 C\u0327 !?.,:;—–-_ /\\ “Rua” \'cidade\' ()[]{} +%=#$@&*°|<> ·•…−ºª';
  for (const style of STYLES) {
    const plan = layoutGraffitiLettering(text, { style, width: 1200, height: 700, seed: 1, writerSeed: 91 });
    checkBounds(plan, text, 1200, 700);
    assert.equal(plan.glyphs.filter(g => g.kind === 'fallback').length, 0, `${style}: Portuguese repertoire must have designed vectors`);
    const plain = layoutGraffitiLettering('A C', { style, width: 500, height: 180, seed: 1, writerSeed: 91 });
    const accented = layoutGraffitiLettering('Á Ç', { style, width: 500, height: 180, seed: 1, writerSeed: 91 });
    assert(accented.glyphs[0].paths.length > plain.glyphs[0].paths.length, 'acute accent must be drawn, not stripped');
    assert(accented.glyphs[2].paths.length > plain.glyphs[2].paths.length, 'cedilla must be drawn, not stripped');
  }
});

test('unsupported text hands back the whole message before painting any partial inscription', () => {
  const text = 'RUA 🙂 漢字 ☂';
  const opts = { style: 'pixo', width: 600, height: 220, writerSeed: 8, seed: 3 };
  assert.equal(layoutGraffitiLettering(text, opts), null);
  const ctx = recordingContext();
  assert.equal(drawGraffitiLettering(ctx, text, opts), null);
  assert.equal(ctx.records.length, 0, 'caller must be able to render the full text with its Unicode fallback');
});

test('ordinary names and phrases retain whole words instead of growing into stacks of fragments', () => {
  for (const style of STYLES) for (const writerSeed of [0,17,42,81]) {
    for (const text of ['LINDONALDO DOS INFERNOS?', 'MEMÓRIA E MORADIA JÁ!', 'XANTAZARINA']) {
      const plan=layoutGraffitiLettering(text,{style,width:256,height:488,writerSeed});
      checkBounds(plan,text,256,488);
      assert.deepEqual(plan.lines.flatMap(line=>line.text.trim().split(/\s+/u)),text.split(/\s+/u),
        `${style}/${writerSeed}: line breaks must preserve recognizable words`);
    }
  }
  const screenshot=layoutGraffitiLettering('LINDONALDO DOS INFERNOS?',{style:'bomb',width:256,height:488,writerSeed:42});
  assert.deepEqual(screenshot.lines.map(line=>line.text.trim()),['LINDONALDO','DOS INFERNOS?']);
  assert(screenshot.bounds.width>256*.89,'the horizontal rows should use the available single-tile width');
  assert(screenshot.bounds.width>screenshot.bounds.height*2,'the phrase should read as a horizontal piece inside the tall wall');
  for(const style of STYLES){
    const plan=layoutGraffitiLettering(screenshot.text,{style,width:256,height:488,writerSeed:42});
    assert.deepEqual(plan.lines.map(line=>line.text.trim()),['LINDONALDO','DOS INFERNOS?'],`${style}: avoid an orphan short word between two long rows`);
  }
});

test('wide surfaces favor continuous phrases and short names use one line outside deliberate pixo columns', () => {
  for (const style of STYLES) {
    const phrase=layoutGraffitiLettering('A RUA É NOSSA',{style,width:768,height:256,writerSeed:42});
    assert.equal(phrase.lines.length,1,`${style}: the phrase fits across the wall without an automatic second row`);
    assert(phrase.bounds.width>768*.9,`${style}: avoid leaving half the horizontal band unused`);
    for (const [width,height] of [[256,256],[256,488],[768,256]]) {
      const name=layoutGraffitiLettering('SUBURBAN',{style,width,height,writerSeed:42});
      assert.equal(name.lines.length,1,`${style}: an ordinary name must not be split to enlarge its letters`);
      checkBounds(name,'SUBURBAN',width,height);
    }
  }
});

test('balanced rows preserve whitespace, combining marks and mandatory blank lines', () => {
  const text='  AC\u0327A\u0303O  NA RUA\r\n\r\n  MORADIA JÁ!\n';
  for (const style of STYLES) {
    const plan=layoutGraffitiLettering(text,{style,width:768,height:512,writerSeed:42});
    checkBounds(plan,text,768,512);
    assert.deepEqual(plan.lines.map(line=>line.text),['  AC\u0327A\u0303O  NA RUA','','  MORADIA JÁ!','']);
  }
  const textWithoutSpaces='UMAPALAVRASEMNENHUMESPAÇOPARATESTAROENCAIXE';
  const plan=layoutGraffitiLettering(textWithoutSpaces,{style:'bomb',width:96,height:640,writerSeed:42});
  assert(plan.lines.length>1,'exceptionally long unspaced strings retain a fitting fallback');
  checkBounds(plan,textWithoutSpaces,96,640);
});

test('families use different letter constructions and roller has a different paint treatment from spray', () => {
  const plans = STYLES.map(style => layoutGraffitiLettering('SUBURBAN', { style, width: 700, height: 250, seed: 11, writerSeed: 77 }));
  const shapes=new Map(plans.map(p=>[p.style,JSON.stringify(p.glyphs.map(g=>g.paths))]));
  assert.equal(shapes.get('throwup'),shapes.get('bomb'),'hollow execution intentionally retains the author bomb anatomy');
  assert.equal(new Set(plans.filter(p=>p.style!=='throwup').map(p=>shapes.get(p.style))).size,STYLES.length-1,'other repertories need their own geometry or volume fitting');
  for (const style of STYLES) {
    const opts = { style, width: 700, height: 250, seed: 11, writerSeed: 77 };
    const spray = recordingContext(), roller = recordingContext();
    const a = drawGraffitiLettering(spray, 'SUBURBAN', { ...opts, tool: 'spray' });
    const b = drawGraffitiLettering(roller, 'SUBURBAN', { ...opts, tool: 'roller' });
    assert.notDeepEqual(a.material, b.material, `${style}: tool must change material`);
    assert.notDeepEqual(spray.records, roller.records, `${style}: tool must change paint commands`);
    assert(spray.records.some(r => r.op === 'fill') && roller.records.some(r => r.op === 'fill'), 'both tools must deposit vector ink');
    assert.equal(spray.stack.length, 0); assert.equal(roller.stack.length, 0);
  }
});

test('drawing preserves caller alpha and restores canvas state without requiring font metrics', () => {
  const ctx = recordingContext();
  ctx.globalAlpha = .24; ctx.lineWidth = 9; ctx.strokeStyle = '#aabbcc';
  const plan = drawGraffitiLettering(ctx, 'MEMÓRIA!', { style: 'tag', width: 700, height: 250, x: 13, y: 17, seed: 4, writerSeed: 8, color: '#111111' });
  assert.equal(completeText(plan), 'MEMÓRIA!');
  assert.equal(ctx.globalAlpha, .24); assert.equal(ctx.lineWidth, 9); assert.equal(ctx.strokeStyle, '#aabbcc');
  assert(ctx.records.length > 0);
  assert(ctx.records.every(r => r.alpha >= 0 && r.alpha <= .24 + EPS), 'paint must multiply inherited opacity');
});

// Independent, densely sampled curve envelope of the commands actually painted.
// It checks the final paint (including wide outlines, shadows and pigment dots),
// rather than trusting the layout's own bounds as a proof of fitting.
function paintedBounds(records) {
  const points = [];
  const include = (x, y, r = 0) => { points.push([x-r,y-r],[x+r,y+r]); };
  for (const record of records) {
    if (record.alpha <= 0) continue;
    if (record.op === 'fillRect') {
      const [x,y,w,h] = record.args; include(x,y);include(x+w,y+h);continue;
    }
    const radius = record.op === 'stroke' ? record.lineWidth/2 : 0;
    let prev, start, firstTangent, lastTangent;
    const cap = () => {
      if (record.lineCap !== 'square' || !firstTangent || !lastTangent) return;
      for (const [at,tangent,side] of [[start,firstTangent,-1],[prev,lastTangent,1]]) {
        const length=Math.hypot(...tangent);if(length<=1e-9)continue;
        const tx=tangent[0]/length,ty=tangent[1]/length;
        for(const normal of [-1,1])include(at[0]+side*tx*radius-normal*ty*radius,at[1]+side*ty*radius+normal*tx*radius);
      }
    };
    for (const c of record.path || []) {
      const a = c.args;
      if (c.op === 'moveTo') { cap();prev = start = [a[0],a[1]];firstTangent=lastTangent=null;include(...prev,radius); }
      else if (c.op === 'lineTo') { const tangent=[a[0]-prev[0],a[1]-prev[1]];firstTangent??=tangent;lastTangent=tangent;include(a[0],a[1],radius);prev = [a[0],a[1]]; }
      else if (c.op === 'quadraticCurveTo' || c.op === 'bezierCurveTo') {
        const from = prev;firstTangent??=[a[0]-from[0],a[1]-from[1]];lastTangent=[a[a.length-2]-a[a.length-4],a[a.length-1]-a[a.length-3]];
        for (let step = 1; step <= 64; step++) {
          const t=step/64, u=1-t;
          const x=c.op==='quadraticCurveTo' ? u*u*from[0]+2*u*t*a[0]+t*t*a[2] : u*u*u*from[0]+3*u*u*t*a[0]+3*u*t*t*a[2]+t*t*t*a[4];
          const y=c.op==='quadraticCurveTo' ? u*u*from[1]+2*u*t*a[1]+t*t*a[3] : u*u*u*from[1]+3*u*u*t*a[1]+3*u*t*t*a[3]+t*t*t*a[5];
          include(x,y,radius);
        }
        prev=a.slice(-2);
      } else if (c.op==='arc') include(a[0],a[1],a[2]+radius);
      else if (c.op==='closePath') prev=start;
    }
    cap();
  }
  return points.reduce((b,[x,y])=>({minX:Math.min(b.minX,x),minY:Math.min(b.minY,y),maxX:Math.max(b.maxX,x),maxY:Math.max(b.maxY,y)}),
    {minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity});
}

test('painted vector curves, outlines, shadows and pigment stay inside the assigned surface', () => {
  for (const style of STYLES) for (const tool of ['spray', 'roller']) {
    for (const [width,height] of [[96,640],[768,96],[128,128],[640,256]]) {
      const ctx=recordingContext(),x=13,y=17;
      const plan=drawGraffitiLettering(ctx,'ÁGUA, CHÃO!\nMEMÓRIA 26',{style,tool,width,height,x,y,writerSeed:7,seed:39});
      assert(plan && ctx.records.length);
      const ink=paintedBounds(ctx.records);
      assert(ink.minX>=x-EPS&&ink.minY>=y-EPS&&ink.maxX<=x+width+EPS&&ink.maxY<=y+height+EPS,`${style}/${tool} painted outside ${width}x${height}: ${JSON.stringify(ink)}`);
    }
  }
});

test('empty/whitespace-only text keeps its content and invalid dimensions decline cleanly', () => {
  for (const text of ['', '  \n\t  ']) {
    const ctx=recordingContext(),plan=drawGraffitiLettering(ctx,text,{style:'pixo',width:200,height:200});
    assert.equal(completeText(plan),text);assert.equal(ctx.records.length,0);
  }
  for (const width of [0,-1,Infinity,NaN]) assert.equal(layoutGraffitiLettering('RUA',{style:'tag',width,height:200}),null);
});

test('zero-padding layouts reserve square-cap corners and pigment beyond the letter centreline', () => {
  const failures=[];
  for (const style of STYLES) for (const tool of ['spray','roller']) for (const text of ['AXW','ÁÇÕ!']) {
    for (const seed of [1,4,19,81]) {
      const ctx=recordingContext(),width=700,height=260;
      const plan=drawGraffitiLettering(ctx,text,{style,tool,width,height,padding:0,writerSeed:77,seed});
      const ink=paintedBounds(ctx.records),b=plan.bounds;
      if(!(ink.minX>=-EPS&&ink.minY>=-EPS&&ink.maxX<=width+EPS&&ink.maxY<=height+EPS))failures.push(`${style}/${tool}/${text}/${seed} paint escapes surface: ${JSON.stringify(ink)}`);
      if(!(ink.minX>=b.minX-.02&&ink.minY>=b.minY-.02&&ink.maxX<=b.maxX+.02&&ink.maxY<=b.maxY+.02))failures.push(`${style}/${tool}/${text}/${seed} bounds omit paint: ink=${JSON.stringify(ink)} bounds=${JSON.stringify(b)}`);
    }
  }
  assert.deepEqual(failures,[]);
});

test('a short name forms upright balanced columns on pillars, retaining paint bounds and every character', () => {
  for (const tool of ['spray','roller']) for (const [width,height] of [[256,488],[48,640]]) {
    const ctx=recordingContext(),text='SUBURBAN';
    const plan=drawGraffitiLettering(ctx,text,{style:'pixo',tool,width,height,x:13,y:17,padding:0,writerSeed:42,seed:39,...(width===256?{orientation:'vertical'}:{})});
    assert.equal(plan.orientation,'vertical');assert.equal(plan.columnCount,width===256?2:1);
    assert.equal(plan.lines.map(line=>line.text).join(''),text);assert.equal(completeText(plan),text);
    const ink=paintedBounds(ctx.records);
    assert(ink.minX>=13-EPS&&ink.minY>=17-EPS&&ink.maxX<=13+width+EPS&&ink.maxY<=17+height+EPS);
    for(const line of plan.lines)for(let i=1;i<line.glyphs.length;i++){
      assert(line.glyphs[i].bounds.minY>line.glyphs[i-1].bounds.maxY,'each upright column reads from top to bottom');
    }
    const horizontal=layoutGraffitiLettering(text,{style:'pixo',tool,width:1000,height:260,writerSeed:42,orientation:'horizontal'});
    for(let i=0;i<plan.glyphs.length;i++){
      const actual=plan.glyphs[i].paths.flat(),reference=horizontal.glyphs[i].paths.flat();
      const a0=actual[0],b0=reference[0];
      for(let j=0;j<actual.length;j++)for(const key of ['x','y']){
        assert(Math.abs((actual[j][key]-a0[key])/plan.fontSize-(reference[j][key]-b0[key])/horizontal.fontSize)<.05,
          'a column preserves the author’s upright construction instead of rotating or flattening letters');
      }
    }
  }
  const phrase=layoutGraffitiLettering('A RUA É NOSSA',{style:'pixo',width:96,height:640});
  assert.equal(phrase.orientation,'horizontal','a phrase keeps its word boundaries instead of rotating as a signature');
  const wideName=layoutGraffitiLettering('MMMMMMMMMMMM',{style:'pixo',width:80,height:144,writerSeed:1,orientation:'vertical'});
  assert.equal(completeText(wideName),'MMMMMMMMMMMM');
  assert(wideName.lines.every(line=>line.glyphs.length===12/wideName.columnCount),'columns balance letter counts before fitting');
  const forced=layoutGraffitiLettering('SUBURBAN',{style:'pixo',width:96,height:640,orientation:'horizontal'});
  assert.equal(forced.orientation,'horizontal');assert.equal(forced.lines.length,1);
});

test('tag initials and exits change construction within a consistent author hand', () => {
  const plan=layoutGraffitiLettering('NNN SSS RRR',{style:'tag',width:1000,height:260,writerSeed:42,seed:19});
  const topology=g=>g.paths.slice(0,g.bodyPathCount).map(p=>p.map(c=>c.op).join('')).join('/');
  assert.notEqual(topology(plan.glyphs[1]),topology(plan.glyphs[2]),'final N must include the author’s actual low exit');
  const attack=g=>(g.paths[0][1].y1-g.entry.y)/plan.fontSize;
  assert(Math.abs(attack(plan.glyphs[4])-attack(plan.glyphs[5]))>.1,'initial S must open with a more extended attack');
  assert(plan.lines[0].flourishes.length===0,'a phrase must not receive a repeated signature flourish');
  const multi=layoutGraffitiLettering('SUBURBAN\nSUBURBAN\nSUBURBAN',{style:'tag',width:700,height:700,writerSeed:0});
  assert(multi.lines.every(line=>line.flourishes.length===0),'multiline copy must not repeat a return beneath every line');
  for(const line of plan.lines)for(const connector of line.connectors){
    const start=connector[0],end=connector.at(-1);
    assert(line.glyphs.some(g=>g.exit&&Math.hypot(g.exit.x-start.x,g.exit.y-start.y)<EPS));
    assert(line.glyphs.some(g=>g.entry&&Math.hypot(g.entry.x-end.x,g.entry.y-end.y)<EPS));
  }
});

test('each author family changes the letter topology and the word retains its rhythm across executions', () => {
  for(const [style,names] of Object.entries(GRAFFITI_LETTER_FAMILIES)){
    const count=names.length;
    const families=new Map();
    for(let writerSeed=0;writerSeed<80&&families.size<count;writerSeed++){
      const plan=layoutGraffitiLettering('SUBURBAN SERENO',{style,width:1000,height:300,writerSeed,seed:1});
      if(!families.has(plan.writer.familyName))families.set(plan.writer.familyName,plan);
    }
    assert.equal(families.size,count,`${style}: every designed hand should be reachable`);
    assert.equal(new Set([...families.values()].map(pathSignature)).size,count,`${style}: identity must change construction, not merely width or slant`);
    for(const plan of families.values()){
      const repeat=layoutGraffitiLettering(plan.text,{style,width:1000,height:300,writerSeed:plan.writerSeed,seed:999});
      assert.deepEqual(repeat.glyphs.map(g=>g.paths),plan.glyphs.map(g=>g.paths));
      const gaps=plan.glyphs.slice(1).filter(g=>g.kind==='letter').map(g=>g.x-plan.glyphs[plan.glyphs.indexOf(g)-1].x);
      assert(new Set(gaps.map(n=>n.toFixed(3))).size>2,'spacing should respond to different letter silhouettes');
    }
  }
});
