// Coordinates describe an upright garment panel: neckline at y=0, hem at y=1.
// Motifs and palettes are supplied by the clothing pattern generator.
const slot=(x,y,w,h,surface='front',group='a')=>({x,y,w,h,repeatGroup:group,detailGroup:group,surface});
const row=(y,count=5,size=.14,surface='front',group='a')=>Array.from({length:count},(_,i)=>slot(.07+i*(.86-size)/(count-1),y,size,size,surface,group));
const column=(x,count=4,size=.16,surface='front',group='a')=>Array.from({length:count},(_,i)=>slot(x,.12+i*(.78-size)/(count-1),size,size,surface,group));
const grid=(columns,rows,size,{stagger=0,alternating=false}={})=>Array.from({length:columns*rows},(_,i)=>{
  const r=Math.floor(i/columns),c=i%columns,stepX=(.9-size-stagger)/(columns-1),stepY=(.88-size)/(rows-1);
  return slot(.05+c*stepX+(r%2?stagger:0),.06+r*stepY,size,size,'both',alternating&&(r+c)%2?'b':'a');
});
const layouts=[
  // Small and oversized placements keep generous unprinted fabric around them.
  {id:'peito-esquerdo',name:'Emblema no peito esquerdo',family:'Localizadas',slots:[slot(.64,.18,.18,.18)]},
  {id:'peito-direito',name:'Emblema no peito direito',family:'Localizadas',slots:[slot(.18,.18,.18,.18)]},
  {id:'peito-central',name:'Peito central pequeno',family:'Localizadas',slots:[slot(.39,.17,.22,.22)]},
  {id:'centro-amplo',name:'Desenho central amplo',family:'Localizadas',slots:[slot(.22,.22,.56,.56)]},
  {id:'frente-maxi',name:'Desenho maxi na frente',family:'Localizadas',slots:[slot(.08,.12,.84,.78)]},
  {id:'centro-inferior',name:'Desenho abaixo da cintura',family:'Localizadas',slots:[slot(.34,.64,.32,.3)]},
  {id:'lateral-ampla',name:'Desenho lateral amplo',family:'Localizadas',slots:[slot(.05,.3,.42,.55)]},
  {id:'dupla-no-peito',name:'Dois emblemas no peito',family:'Localizadas',slots:[slot(.18,.2,.22,.22),slot(.6,.2,.22,.22,'front','b')]},

  {id:'faixa-peito',name:'Faixa horizontal no peito',family:'Faixas',slots:row(.25,4,.18)},
  {id:'faixa-cintura',name:'Faixa na cintura',family:'Faixas',slots:row(.62,4,.18)},
  {id:'coluna-esquerda',name:'Coluna na lateral esquerda',family:'Faixas',slots:column(.72)},
  {id:'coluna-direita',name:'Coluna na lateral direita',family:'Faixas',slots:column(.12)},
  {id:'diagonal-descendente',name:'Diagonal descendente',family:'Faixas',slots:Array.from({length:4},(_,i)=>slot(.1+i*.21,.15+i*.19,.17,.17))},
  {id:'diagonal-ascendente',name:'Diagonal ascendente',family:'Faixas',slots:Array.from({length:4},(_,i)=>slot(.1+i*.21,.72-i*.19,.17,.17))},
  {id:'faixas-horizontais-duplas',name:'Duas faixas horizontais',family:'Faixas',slots:[...row(.24,4,.17),...row(.64,4,.17,'front','b')]},
  {id:'colunas-duplas',name:'Duas colunas verticais',family:'Faixas',slots:[...column(.2,4,.15),...column(.65,4,.15,'front','b')]},

  {id:'barra-simples',name:'Barra de pequenos motivos',family:'Barras e molduras',slots:row(.82,5,.13,'both')},
  {id:'barra-dupla',name:'Barra em duas fileiras',family:'Barras e molduras',slots:[...row(.65,5,.13,'both'),...row(.83,5,.13,'both','b')]},
  {id:'gola-em-arco',name:'Arco junto à gola',family:'Barras e molduras',slots:[slot(.14,.2,.12,.12,'both'),slot(.29,.13,.12,.12,'both'),slot(.44,.1,.12,.12,'both'),slot(.59,.13,.12,.12,'both'),slot(.74,.2,.12,.12,'both')]},
  {id:'moldura-lateral',name:'Moldura nas duas laterais',family:'Barras e molduras',slots:[...column(.06,5,.12,'both'),...column(.82,5,.12,'both')]},
  {id:'moldura-completa',name:'Moldura em toda a borda',family:'Barras e molduras',slots:[...row(.05,4,.12,'both'),...row(.83,4,.12,'both'),...Array.from({length:4},(_,i)=>slot(.06,.23+i*.14,.12,.12,'both')),...Array.from({length:4},(_,i)=>slot(.82,.23+i*.14,.12,.12,'both'))]},
  {id:'barra-em-degraus',name:'Barra em degraus',family:'Barras e molduras',slots:Array.from({length:8},(_,i)=>slot(.063+i*.112,.84-Math.floor(i/2)*.105,.09,.09,'both'))},

  {id:'triangulo',name:'Três motivos em triângulo',family:'Geométricas',slots:[slot(.39,.18,.22,.22),slot(.17,.57,.22,.22),slot(.61,.57,.22,.22)]},
  {id:'triangulo-invertido',name:'Triângulo invertido',family:'Geométricas',slots:[slot(.17,.22,.22,.22),slot(.61,.22,.22,.22),slot(.39,.61,.22,.22)]},
  {id:'losango',name:'Quatro motivos em losango',family:'Geométricas',slots:[slot(.41,.13,.18,.18),slot(.14,.41,.18,.18),slot(.68,.41,.18,.18),slot(.41,.69,.18,.18)]},
  {id:'cruz-de-motivos',name:'Cruz de cinco motivos',family:'Geométricas',slots:[slot(.41,.15,.18,.18),slot(.41,.4,.18,.18),slot(.41,.65,.18,.18),slot(.16,.4,.18,.18),slot(.66,.4,.18,.18)]},
  {id:'anel-de-motivos',name:'Anel de oito motivos',family:'Geométricas',slots:Array.from({length:8},(_,i)=>{const angle=-Math.PI/2+i*Math.PI/4;return slot(.43+Math.cos(angle)*.28,.43+Math.sin(angle)*.29,.14,.14);})},
  {id:'centro-com-satelites',name:'Centro com quatro satélites',family:'Geométricas',slots:[slot(.32,.32,.36,.36),slot(.12,.16,.17,.17,'front','b'),slot(.71,.16,.17,.17,'front','b'),slot(.12,.7,.17,.17,'front','b'),slot(.71,.7,.17,.17,'front','b')]},

  {id:'grade-3x3',name:'Grade espaçada 3 × 3',family:'Estampas corridas',repeated:true,slots:grid(3,3,.18)},
  {id:'grade-4x4',name:'Microestampa 4 × 4',family:'Estampas corridas',repeated:true,slots:grid(4,4,.12)},
  {id:'meia-gota',name:'Repetição em meia gota',family:'Estampas corridas',repeated:true,slots:grid(3,4,.15,{stagger:.12})},
  {id:'xadrez-de-motivos',name:'Xadrez de dois motivos',family:'Estampas corridas',repeated:true,slots:grid(4,4,.16,{alternating:true})},
  {id:'fileiras-alternadas',name:'Fileiras alternadas',family:'Estampas corridas',repeated:true,slots:Array.from({length:12},(_,i)=>{const r=Math.floor(i/4);return slot(.065+(i%4)*.225,.12+r*.29,.17,.17,'both',r%2?'b':'a');})},
  {id:'espalhada-organica',name:'Motivos espalhados',family:'Estampas corridas',repeated:true,slots:[[.08,.08],[.39,.04],[.72,.12],[.24,.28],[.6,.32],[.06,.5],[.4,.54],[.76,.56],[.23,.76],[.59,.81]].map(([x,y],i)=>slot(x,y,.14,.14,'both',i%3?'a':'b'))},
  {id:'diagonais-corridas',name:'Diagonais de motivos',family:'Estampas corridas',repeated:true,slots:Array.from({length:12},(_,i)=>{const r=Math.floor(i/3),c=i%3;return slot(.055+c*.28+r*.035,.06+r*.235,.14,.14,'both',c%2?'b':'a');})},
  {id:'escala-alternada',name:'Motivos grandes e pequenos',family:'Estampas corridas',repeated:true,slots:Array.from({length:12},(_,i)=>{const r=Math.floor(i/3),c=i%3,size=(r+c)%2?.1:.19;return slot(.06+c*.3+(.19-size)/2,.05+r*.23+(.19-size)/2,size,size,'both',(r+c)%2?'b':'a');})},

  {id:'peito-e-costas-maxi',name:'Peito pequeno e costas maxi',family:'Frente e costas',slots:[slot(.64,.18,.18,.18),slot(.16,.18,.68,.68,'back')]},
  {id:'frente-maxi-nuca',name:'Frente maxi e emblema na nuca',family:'Frente e costas',slots:[slot(.17,.2,.66,.66),slot(.41,.07,.18,.18,'back')]},
  {id:'peito-coluna-costas',name:'Peito e coluna nas costas',family:'Frente e costas',slots:[slot(.39,.2,.22,.22),...column(.42,4,.16,'back')]},
  {id:'barra-frente-medalhao-costas',name:'Barra na frente e medalhão atrás',family:'Frente e costas',slots:[...row(.8,5,.13),slot(.28,.25,.44,.44,'back','b')]}
];

// Extended compositions are authored as paths, borders, clusters and panel pairs.
// Their variants change placement, spacing and motif counts as well as scale.
const rounded=value=>Math.round(value*10000)/10000;
const centered=(x,y,size,surface='front',group='a',height=size)=>slot(rounded(x-size/2),rounded(y-height/2),size,height,surface,group);
const line=(x1,y1,x2,y2,count,size,surface='front',alternate=false)=>Array.from({length:count},(_,i)=>{
  const t=count===1?.5:i/(count-1);return centered(x1+(x2-x1)*t,y1+(y2-y1)*t,size,surface,alternate&&i%2?'b':'a');
});
const arc=(cx,cy,rx,ry,count,from,to,size,surface='front')=>Array.from({length:count},(_,i)=>{
  const a=from+(to-from)*i/(count-1);return centered(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,size,surface);
});
const add=(id,name,family,slots,repeated=false)=>layouts.push({id,name,family,slots,repeated});
const localPlacements=[
  ['gola-minima','Selo mínimo junto à gola',[[.5,.12,.1]]],
  ['peito-alto-largo','Peito alto e largo',[[.5,.24,.52,.22]]],
  ['placa-central-retrato','Placa central vertical',[[.5,.48,.3,.62]]],
  ['placa-central-paisagem','Placa central horizontal',[[.5,.44,.74,.32]]],
  ['etiqueta-barra-esquerda','Etiqueta na barra esquerda',[[.83,.88,.12]]],
  ['etiqueta-barra-direita','Etiqueta na barra direita',[[.17,.88,.12]]],
  ['selo-ombro-esquerdo','Selo junto ao ombro esquerdo',[[.8,.13,.14]]],
  ['selo-ombro-direito','Selo junto ao ombro direito',[[.2,.13,.14]]],
  ['centro-baixo-maxi','Desenho baixo e largo',[[.5,.69,.7,.42]]],
  ['lateral-direita-alta','Desenho alto na lateral direita',[[.25,.32,.3,.42]]],
  ['lateral-esquerda-baixa','Desenho baixo na lateral esquerda',[[.76,.66,.3,.42]]],
  ['quadrado-solar','Quadrado sob a gola',[[.5,.32,.36]]],
  ['selo-e-assinatura','Selo alto e assinatura baixa',[[.73,.23,.2],[.36,.82,.12]]],
  ['dois-centros-escala','Centro duplo em duas escalas',[[.5,.34,.4],[.5,.78,.16]]],
  ['par-deslocado','Par deslocado na diagonal',[[.3,.3,.29],[.66,.67,.2]]],
  ['par-vertical-lateral','Dupla vertical na lateral',[[.74,.3,.23],[.74,.7,.23]]],
  ['dupla-inferior','Dupla junto à barra',[[.31,.79,.23],[.69,.79,.23]]],
  ['grande-e-selo-alto','Grande desenho e selo superior',[[.49,.61,.58],[.74,.15,.13]]],
  ['grande-e-selo-baixo','Grande desenho e selo inferior',[[.5,.37,.52],[.22,.86,.12]]],
  ['dupla-horizontal-assimetrica','Dupla horizontal assimétrica',[[.32,.45,.4],[.76,.45,.18]]],
  ['triplo-selo-peito','Três selos compactos no peito',[[.36,.25,.1],[.5,.25,.1],[.64,.25,.1]]],
  ['triplo-selo-lateral','Três selos laterais',[[.8,.28,.1],[.8,.43,.1],[.8,.58,.1]]],
  ['centro-e-pontos','Desenho central e pontos baixos',[[.5,.39,.45],[.36,.82,.09],[.64,.82,.09]]],
  ['cantos-em-escala','Cantos em escalas diferentes',[[.21,.2,.18],[.73,.74,.34]]]
];
for(const [id,name,points]of localPlacements)add(id,name,'Localizadas',points.map(([x,y,w,h],i)=>centered(x,y,w,'front',i?'b':'a',h||w)));

const bandForms=[
  ['v','Faixa em V',(n,s)=>[...line(.15,.2,.5,.69,n,s),...line(.5,.69,.85,.2,n,s).slice(1)]],
  ['v-invertido','Faixa em V invertido',(n,s)=>[...line(.15,.76,.5,.27,n,s),...line(.5,.27,.85,.76,n,s).slice(1)]],
  ['onda','Faixa ondulada',(n,s,dense)=>Array.from({length:n*2+1},(_,i)=>centered(.1+i*.8/(n*2),.46+Math.sin(i*Math.PI/n)*s*1.8,dense))],
  ['escada','Faixa em escada',(n,s,dense)=>Array.from({length:n*2},(_,i)=>centered(.5+(Math.floor(i/2)/(n-1)-.5)*(.48+2*s),.14+i*.72/(n*2-1),dense))],
  ['cruzada','Faixas que se cruzam',(n,s)=>{
    const down=line(.17,.2,.83,.8,n,s),up=line(.83,.2,.17,.8,n,s,'front',true);
    // Odd counts put both middle motifs at the crossing. Split them vertically.
    if(n%2){const mid=(n-1)/2;down[mid].y-=s*.75;up[mid].y+=s*.75;}
    return [...down,...up];
  }],
  ['tripla','Três faixas horizontais',(n,s)=>[...line(.16,.23,.84,.23,n,s),...line(.16,.5,.84,.5,n,s,'front',true),...line(.16,.77,.84,.77,n,s)]],
  ['trilho','Faixa em trilho',(n,s)=>[...line(.32,.16,.32,.84,n,s),...line(.68,.16,.68,.84,n,s,'front',true),centered(.5,.5,s)]],
  ['serpentina','Faixa serpentina',(n,s,dense)=>Array.from({length:n*2},(_,i)=>centered(.5+Math.sin(i*Math.PI/(n-1))*(.09+2*s),.13+i*.74/(n*2-1),dense))]
];
// Paths that double back need a smaller motif at tight bends.
for(const [id,name,build]of bandForms)for(const [i,[n,size,dense]]of [[3,.1,.1],[4,.1,.07],[4,.14,.08],[5,.09,.06]].entries()){
  const slots=build(n,size,dense).slice(0,16);add(`faixa-${id}-${i+1}`,`${name} · composição ${i+1}`,'Faixas',slots);
}

const borderForms=[
  ['barra-arco','Barra em arco',(n,s)=>arc(.5,.72,.35,.16,n,Math.PI,0,s,'both')],
  ['barra-v','Barra em ponta',(n,s)=>[...line(.12,.7,.5,.89,n,s,'both'),...line(.5,.89,.88,.7,n,s,'both').slice(1)]],
  ['barra-v-invertido','Barra com ponta alta',(n,s)=>[...line(.12,.89,.5,.67,n,s,'both'),...line(.5,.67,.88,.89,n,s,'both').slice(1)]],
  ['gola-dupla','Gola com arco duplo',(n,s)=>[...arc(.5,.13,.34,.23,n,0,Math.PI,s,'both'),...arc(.5,.13,.22,.11,n,0,Math.PI,s,'both')]],
  ['moldura-u','Moldura em U',(n,s)=>[...line(.12,.24,.12,.86,n,s,'both'),...line(.88,.24,.88,.86,n,s,'both'),...line(.3,.86,.7,.86,n-1,s,'both')]],
  ['moldura-u-invertido','Moldura em U invertido',(n,s)=>[...line(.12,.14,.12,.77,n,s,'both'),...line(.88,.14,.88,.77,n,s,'both'),...line(.3,.14,.7,.14,n-1,s,'both')]],
  ['moldura-cantos','Moldura de cantos abertos',(n,s)=>[...line(.11,.14,.4,.14,n,s,'both'),...line(.6,.14,.89,.14,n,s,'both'),...line(.11,.86,.4,.86,n,s,'both'),...line(.6,.86,.89,.86,n,s,'both')]],
  ['moldura-meia','Meia moldura lateral',(n,s)=>[...line(.13,.15,.13,.85,n+1,s,'both'),...line(.34,.85,.8,.85,n,s,'both')]],
  ['moldura-portico','Moldura em pórtico',(n,s)=>[...arc(.5,.42,.34,.27,n+2,Math.PI,2*Math.PI,s,'both'),...line(.16,.53,.16,.86,n-1,s,'both'),...line(.84,.53,.84,.86,n-1,s,'both')]],
  ['bordas-desencontradas','Bordas desencontradas',(n,s)=>[...line(.13,.14,.68,.14,n,s,'both'),...line(.32,.86,.87,.86,n,s,'both')]],
  ['barra-densa-peito','Barra e selo no peito',(n,s)=>[...line(.12,.86,.88,.86,n+2,s,'both'),centered(.73,.25,.19)]],
  ['gola-e-punho','Gola e cantos inferiores',(n,s)=>[...arc(.5,.11,.3,.17,n+1,0,Math.PI,s,'both'),...line(.12,.7,.12,.87,2,s,'both'),...line(.88,.7,.88,.87,2,s,'both')]],
  ['moldura-losango','Moldura em losango',(n,s)=>[...line(.5,.12,.85,.5,n,s,'both'),...line(.85,.5,.5,.88,n,s,'both').slice(1),...line(.5,.88,.15,.5,n,s,'both').slice(1),...line(.15,.5,.5,.12,n,s,'both').slice(1,-1)]]
];
for(const [id,name,build]of borderForms)for(const [i,[n,size]]of [[3,.09],[4,.075]].entries())add(`${id}-${i+1}`,`${name} · ${i===0?'aberta':'ritmada'}`,'Barras e molduras',build(n,size));

const geometryForms=[
  ['orbita','Órbita elíptica',(n,s)=>arc(.5,.5,.31,.2,n,0,2*Math.PI*(n-1)/n,s)],
  ['orbita-alta','Órbita vertical',(n,s)=>arc(.5,.5,.2,.34,n,0,2*Math.PI*(n-1)/n,s)],
  ['espiral','Espiral de motivos',(n,s)=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*3/(n-1),r=.1+i*.26/(n-1);return centered(.5+Math.cos(a)*r,.5+Math.sin(a)*r,s);})],
  ['leque','Leque aberto',(n,s)=>arc(.5,.69,.39,.4,n,Math.PI,2*Math.PI,s)],
  ['raios','Raios em torno do centro',(n,s)=>[centered(.5,.5,s*1.7),...arc(.5,.5,.29,.3,n-1,0,2*Math.PI*(n-2)/(n-1),s)]],
  ['ampulheta','Ampulheta de motivos',(n,s)=>Array.from({length:n},(_,i)=>{const y=.16+i*.68/(n-1),x=.5+(i%2?1:-1)*(.025+Math.abs(y-.5)*.78);return centered(x,y,s);})],
  ['diamantes-duplos','Dois losangos encaixados',(n,s)=>[...arc(.5,.5,.32,.34,n/2,-Math.PI/2,Math.PI*1.5-2*Math.PI/(n/2),s),...arc(.5,.5,.16,.17,n/2,-Math.PI/2,Math.PI*1.5-2*Math.PI/(n/2),s*.8)]],
  ['constelacao','Constelação assimétrica',(n,s)=>Array.from({length:n},(_,i)=>centered(.14+((i*7)%13)*.06,.14+((i*5+2)%14)*.055,i%3===0?s*1.3:s))]
];
for(const [id,name,build]of geometryForms)for(const [i,[n,size]]of [[6,.11],[8,.09],[10,.075],[12,.065]].entries())add(`${id}-${i+1}`,`${name} · ${n} motivos`,'Geométricas',build(n,size));
add('quadrado-central-aberto','Quadrado central aberto','Geométricas',[...line(.26,.26,.74,.26,3,.11),...line(.26,.74,.74,.74,3,.11),centered(.26,.5,.11),centered(.74,.5,.11)]);
add('tres-aneis','Três anéis alinhados','Geométricas',[...arc(.25,.43,.12,.12,4,0,Math.PI*1.5,.075),...arc(.5,.57,.12,.12,4,0,Math.PI*1.5,.075),...arc(.75,.43,.12,.12,4,0,Math.PI*1.5,.075)]);

const textileForms=[
  ['duas-colunas','Duas colunas corridas',(size,v)=>Array.from({length:8},(_,i)=>centered(.26+(i%2)*.48+Math.sin(Math.floor(i/2)*Math.PI)*v,.12+Math.floor(i/2)*.25,size,'both'))],
  ['duas-fileiras','Duas fileiras corridas',(size,v)=>Array.from({length:8},(_,i)=>centered(.13+(i%4)*.245,.28+Math.floor(i/4)*.45+(i%2?v:0),size,'both'))],
  ['ondas-corridas','Ondas corridas',(size,v)=>Array.from({length:12},(_,i)=>{const r=Math.floor(i/3),c=i%3;return centered(.18+c*.32,.12+r*.24+Math.sin(c*Math.PI/2)*v,size,'both',r%2?'b':'a');})],
  ['zigue-zague','Zigue-zague corrido',(size,v)=>Array.from({length:12},(_,i)=>{const r=Math.floor(i/3),c=i%3;return centered(.16+c*.32+(r%2?v:0),.13+r*.235,size,'both',c%2?'b':'a');})],
  ['diagonais-escalonadas','Diagonais escalonadas',(size,v)=>Array.from({length:12},(_,i)=>{const r=Math.floor(i/4),c=i%4;return centered(.12+c*.24,.17+r*.255+c*v,size,'both');})],
  ['ladrilho-losango','Ladrilho em losango',(size,v)=>Array.from({length:13},(_,i)=>{const r=Math.floor(i/3),c=i%3;return centered(.2+c*.29+(r%2?v:0),.12+r*.18,size,'both',(r+c)%2?'b':'a');})],
  ['arcos-corridos','Arcos em repetição',(size,v)=>[...arc(.5,.18,.36,.12+v,4,Math.PI,0,size,'both'),...arc(.5,.45,.36,.12+v,4,Math.PI,0,size,'both'),...arc(.5,.72,.36,.12+v,4,Math.PI,0,size,'both')]],
  ['malha-alternada','Malha com escala alternada',(size,v)=>Array.from({length:16},(_,i)=>{const r=Math.floor(i/4),c=i%4;return centered(.13+c*.245,.13+r*.245,size*((r+c)%2?1:1+v*3),'both',(r+c)%2?'a':'b');})]
];
for(const [id,name,build]of textileForms)for(const [i,[size,shift]]of [[.075,.025],[.1,.04],[.12,.055],[.14,.07]].entries())add(`${id}-${i+1}`,`${name} · ritmo ${i+1}`,'Estampas corridas',build(size,shift),true);

const pairedForms=[
  ['selo-constelacao','Selo e constelação',(v)=>[centered(.73,.24,.12+v*.02),...geometryForms[7][2](6+v*2,.075).map(s=>({...s,surface:'back'}))]],
  ['faixa-frente-coluna-costas','Faixa à frente e coluna atrás',(v)=>[...line(.17,.31+v*.06,.83,.31+v*.06,3+v,.11),...line(.5,.15,.5,.85,3+v,.12,'back')]],
  ['frente-central-costas-barras','Frente central e barras atrás',(v)=>[centered(.5,.44,.3+v*.08),...line(.17,.2,.83,.2,3+v,.095,'back'),...line(.17,.82,.83,.82,3+v,.095,'back')]],
  ['frente-diagonal-costas-anel','Diagonal e anel atrás',(v)=>[...line(.15,.15,.85,.85,3+v,.12),...arc(.5,.49,.27,.3,4+v*2,0,2*Math.PI*(3+v*2)/(4+v*2),.1,'back')]],
  ['barra-frente-selo-costas','Barra à frente e selo atrás',(v)=>[...line(.16,.78-v*.04,.84,.78-v*.04,4+v,.09),centered(.5,.23+v*.1,.18+v*.06,'back')]],
  ['selo-frente-triplo-costas','Selo à frente e três quadros atrás',(v)=>[centered(.29,.24+v*.05,.14),...line(.5,.21,.5,.79,3,.16+v*.025,'back')]],
  ['dupla-frente-leque-costas','Dupla à frente e leque atrás',(v)=>[centered(.29,.3+v*.07,.16),centered(.71,.3+v*.07,.16),...arc(.5,.64,.36,.36,4+v,Math.PI,2*Math.PI,.11,'back')]]
];
for(const [id,name,build]of pairedForms)for(let variant=0;variant<4;variant++)add(`${id}-${variant+1}`,`${name} · composição ${variant+1}`,'Frente e costas',build(variant));

const photo=(x,y,w,h,surface='front',fit='cover')=>({x,y,w,h,surface,fit});
const photoPlacements=[
  ['foto-peito-retrato','Retrato pequeno no peito',[photo(.62,.17,.2,.27,'front','contain')]],
  ['foto-peito-paisagem','Paisagem pequena no peito',[photo(.57,.2,.3,.2)]],
  ['foto-retrato-frente','Retrato central',[photo(.3,.21,.4,.56,'front','contain')]],
  ['foto-paisagem-central','Paisagem central',[photo(.15,.29,.7,.4)]],
  ['foto-quadrada-central','Fotografia quadrada central',[photo(.24,.24,.52,.52)]],
  ['foto-poster-frente','Pôster grande na frente',[photo(.14,.13,.72,.76)]],
  ['foto-cartao-postal','Cartão postal horizontal',[photo(.1,.36,.8,.38,'front','contain')]],
  ['foto-panoramica','Panorâmica sobre o peito',[photo(.08,.25,.84,.23)]],
  ['foto-diptico-horizontal','Díptico lado a lado',[photo(.1,.24,.38,.53),photo(.52,.24,.38,.53)]],
  ['foto-diptico-vertical','Díptico vertical',[photo(.24,.12,.52,.34),photo(.24,.54,.52,.34)]],
  ['foto-triptico-horizontal','Tríptico horizontal',[photo(.08,.29,.26,.43),photo(.37,.29,.26,.43),photo(.66,.29,.26,.43)]],
  ['foto-triptico-vertical','Tira vertical de três fotos',[photo(.33,.1,.34,.23),photo(.33,.385,.34,.23),photo(.33,.67,.34,.23)]],
  ['foto-quatro-quadros','Quatro momentos em grade',[photo(.15,.15,.32,.32),photo(.53,.15,.32,.32),photo(.15,.53,.32,.32),photo(.53,.53,.32,.32)]],
  ['foto-contato-seis','Folha de contato com seis fotos',[photo(.12,.12,.35,.22),photo(.53,.12,.35,.22),photo(.12,.39,.35,.22),photo(.53,.39,.35,.22),photo(.12,.66,.35,.22),photo(.53,.66,.35,.22)]],
  ['foto-vertical-lateral','Tira fotográfica lateral',[photo(.66,.16,.22,.68,'front','contain')]],
  ['foto-colagem-assimetrica','Colagem assimétrica',[photo(.12,.15,.52,.5),photo(.69,.15,.19,.23),photo(.69,.43,.19,.22),photo(.12,.7,.76,.18)]],
  ['foto-poster-costas','Pôster grande nas costas',[photo(.13,.14,.74,.73,'back')]],
  ['foto-retrato-costas','Retrato nas costas',[photo(.27,.18,.46,.64,'back','contain')]],
  ['foto-panoramica-costas','Panorâmica nas costas',[photo(.09,.26,.82,.3,'back')]],
  ['foto-cartao-costas','Cartão postal nas costas',[photo(.14,.39,.72,.4,'back','contain')]],
  ['foto-peito-poster-costas','Peito pequeno e pôster atrás',[photo(.65,.19,.18,.22,'front','contain'),photo(.16,.17,.68,.68,'back')]],
  ['foto-frente-nuca','Fotografia frontal e miniatura na nuca',[photo(.2,.24,.6,.52),photo(.4,.08,.2,.18,'back','contain')]],
  ['foto-diptico-frente-costas','Díptico entre frente e costas',[photo(.2,.22,.6,.57,'front'),photo(.2,.22,.6,.57,'back')]],
  ['foto-triptico-costas','Três lembranças nas costas',[photo(.14,.18,.72,.3,'back'),photo(.14,.55,.32,.28,'back'),photo(.54,.55,.32,.28,'back')]]
];
for(const [id,name,imageSlots]of photoPlacements)layouts.push({id,name,family:'Fotografias',purpose:'photo',slots:[],imageSlots});

export const CLOTHING_PRINT_LAYOUTS=Object.freeze(layouts.map(layout=>Object.freeze({
  ...layout,repeated:layout.repeated===true,slots:Object.freeze(layout.slots.map(item=>Object.freeze(item))),
  ...(layout.imageSlots?{imageSlots:Object.freeze(layout.imageSlots.map(item=>Object.freeze(item)))}:{})
})));
export const PHOTO_PRINT_LAYOUTS=Object.freeze(CLOTHING_PRINT_LAYOUTS.filter(layout=>layout.purpose==='photo'));

const layoutsById=new Map(CLOTHING_PRINT_LAYOUTS.map(layout=>[layout.id,layout]));
export const getClothingPrintLayout=id=>layoutsById.get(id);

// Saved patterns include their original positions. Reflow only crowded catalog
// prints when preparing the texture, keeping the saved art and palette intact.
export function clothingPrintEmblems(pattern){
  const emblems=pattern.emblems||[],layout=getClothingPrintLayout(pattern.layoutId),slots=layout?.slots;
  if(pattern.garmentUV!=='panels-v1'||!slots||slots.length!==emblems.length||emblems.some((e,i)=>e.surface!==slots[i].surface))return emblems;
  if(emblems.every(({x,y,w,h},i)=>x===slots[i].x&&y===slots[i].y&&w===slots[i].w&&h===slots[i].h))return emblems;
  const clearance=layout.repeated?.04:.02;
  for(let i=1;i<emblems.length;i++)for(let j=0;j<i;j++){
    const a=emblems[i],b=emblems[j];
    if(a.surface!==b.surface&&a.surface!=='both'&&b.surface!=='both')continue;
    const gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h);
    if(gap<clearance-1e-6)return slots.map(({x,y,w,h},index)=>({...emblems[index],x,y,w,h}));
  }
  return emblems;
}
