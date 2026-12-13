// Original blackletter-inspired skeletons for Suburban. The paths encode
// broken crowns, narrow stems, pointed shoulders and firm foot strokes. A
// fixed-angle broad nib turns this ductus into ink; it is not a system font.
const P=(width,...paths)=>({width,paths});
const TEXTURA={
 A:P(.72,'M.06 1 L.06 .08 L.31 .34 L.51 .08 L.51 1','M.06 .64 L.52 .57'),
 B:P(.68,'M.08 1 L.08 .04 L.48 .04 L.62 .23 L.57 .39 L.34 .5 L.58 .54 L.67 .75 L.56 .96 L.08 .96'),
 C:P(.7,'M.63 .13 L.5 .04 L.24 .09 L.08 .3 L.07 .73 L.24 .94 L.52 .98 L.66 .88'),
 D:P(.72,'M.08 .98 L.08 .04 L.35 .04 L.6 .2 L.66 .74 L.5 .96 Z'),
 E:P(.64,'M.61 .06 L.08 .06 L.08 .96 L.62 .96','M.09 .51 L.47 .47'),
 F:P(.63,'M.08 .98 L.08 .05 L.62 .05','M.09 .48 L.47 .45'),
 G:P(.74,'M.63 .13 L.5 .04 L.23 .09 L.08 .3 L.07 .73 L.24 .94 L.58 .94 L.59 .57 L.39 .57'),
 H:P(.76,'M.08 .04 L.08 .98','M.66 .04 L.66 .98','M.08 .54 L.66 .49'),
 I:P(.38,'M.08 .06 L.3 .06','M.19 .06 L.19 .96','M.07 .96 L.31 .96'),
 J:P(.59,'M.11 .06 L.56 .06 L.56 .73 L.45 .93 L.23 .98 L.08 .86'),
 K:P(.74,'M.08 .04 L.08 .98','M.65 .06 L.36 .43 L.08 .57','M.35 .49 L.68 .96'),
 L:P(.62,'M.08 .04 L.08 .96 L.61 .96'),
 M:P(.91,'M.07 .98 L.07 .05 L.26 .39 L.46 .08 L.64 .4 L.64 .98'),
 N:P(.78,'M.08 .98 L.08 .05 L.63 .72 L.63 .05 L.72 .05 L.72 .98'),
 O:P(.76,'M.38 .04 L.2 .1 L.08 .3 L.08 .73 L.24 .94 L.5 .96 L.66 .77 L.66 .31 L.52 .1 Z'),
 P:P(.67,'M.08 .98 L.08 .04 L.49 .04 L.64 .22 L.59 .42 L.43 .51 L.08 .51'),
 Q:P(.77,'M.38 .04 L.2 .1 L.08 .3 L.08 .73 L.24 .94 L.5 .96 L.66 .77 L.66 .31 L.52 .1 Z','M.49 .78 L.75 1.04'),
 R:P(.73,'M.08 .98 L.08 .04 L.49 .04 L.64 .22 L.59 .42 L.43 .51 L.08 .51','M.36 .51 L.69 .98'),
 S:P(.69,'M.63 .14 L.52 .05 L.23 .08 L.08 .24 L.12 .42 L.55 .57 L.64 .75 L.52 .92 L.22 .96 L.08 .86'),
 T:P(.7,'M.05 .06 L.66 .06','M.35 .06 L.35 .98'),
 U:P(.76,'M.08 .04 L.08 .72 L.22 .94 L.49 .96 L.66 .76 L.66 .04'),
 V:P(.76,'M.06 .04 L.24 .67 L.4 .97 L.56 .66 L.73 .04'),
 W:P(.99,'M.06 .04 L.2 .97 L.38 .54 L.53 .97 L.72 .04 L.91 .97'),
 X:P(.72,'M.08 .05 L.63 .97','M.63 .05 L.08 .97'),
 Y:P(.73,'M.07 .05 L.36 .48 L.65 .05','M.36 .48 L.36 .98'),
 Z:P(.7,'M.08 .06 L.63 .06 L.09 .94 L.65 .94'),
 0:P(.68,'M.34 .04 L.18 .12 L.08 .34 L.08 .72 L.22 .94 L.47 .96 L.6 .76 L.6 .3 L.49 .1 Z'),
 1:P(.47,'M.08 .24 L.31 .04 L.4 .04 L.4 .96','M.17 .96 L.53 .96'),
 2:P(.65,'M.09 .2 L.23 .05 L.47 .05 L.62 .21 L.59 .4 L.1 .94 L.64 .94'),
 3:P(.65,'M.11 .1 L.48 .05 L.62 .2 L.57 .39 L.34 .49 L.56 .54 L.63 .77 L.49 .94 L.11 .9'),
 4:P(.67,'M.47 .04 L.08 .66 L.67 .66','M.49 .04 L.49 .96'),
 5:P(.64,'M.6 .06 L.14 .06 L.11 .44 L.45 .4 L.61 .56 L.6 .78 L.47 .95 L.11 .91'),
 6:P(.67,'M.56 .08 L.34 .05 L.15 .22 L.08 .67 L.21 .91 L.47 .96 L.61 .79 L.59 .61 L.44 .48 L.1 .58'),
 7:P(.65,'M.08 .06 L.63 .06 L.27 .96'),
 8:P(.67,'M.34 .49 L.14 .37 L.12 .18 L.27 .05 L.48 .05 L.61 .19 L.57 .37 Z','M.34 .49 L.15 .6 L.13 .79 L.27 .94 L.5 .94 L.62 .78 L.57 .6 Z'),
 9:P(.67,'M.59 .43 L.24 .52 L.1 .38 L.12 .18 L.28 .05 L.49 .06 L.61 .24 L.58 .72 L.43 .94 L.12 .92'),
 '&':P(.78,'M.61 .92 L.24 .47 L.15 .31 L.2 .12 L.41 .06 L.57 .18 L.53 .34 L.26 .54 L.11 .71 L.17 .89 L.4 .95 L.64 .73 L.73 .55'),
};

const ROTUNDA={
 C:P(.75,'M.63 .16 Q.42 -.05 .19 .17 Q.02 .34 .08 .67 Q.12 .99 .42 .97 Q.57 .98 .68 .84'),
 D:P(.76,'M.08 .98 L.08 .04 L.35 .04 Q.69 .11 .68 .52 Q.7 .91 .38 .98 Z'),
 G:P(.77,'M.63 .16 Q.42 -.05 .19 .17 Q.02 .34 .08 .67 Q.12 .99 .42 .97 L.64 .88 L.64 .57 L.42 .57'),
 O:P(.79,'M.38 .04 Q.08 .04 .08 .51 Q.08 .98 .39 .98 Q.69 .98 .69 .51 Q.69 .04 .38 .04 Z'),
 Q:P(.8,'M.38 .04 Q.08 .04 .08 .51 Q.08 .98 .39 .98 Q.69 .98 .69 .51 Q.69 .04 .38 .04 Z','M.49 .78 Q.61 .96 .78 1.04'),
 S:P(.71,'M.63 .16 Q.47 -.04 .23 .08 Q.05 .19 .12 .39 Q.17 .53 .53 .6 Q.7 .69 .59 .86 Q.45 1.03 .18 .91 L.08 .83'),
 U:P(.78,'M.08 .04 L.08 .68 Q.08 .98 .38 .98 Q.68 .98 .68 .68 L.68 .04'),
 0:P(.7,'M.36 .04 Q.09 .04 .08 .51 Q.08 .98 .37 .98 Q.65 .98 .64 .51 Q.64 .04 .36 .04 Z'),
};

function hash(v){let h=2166136261;for(const c of String(v)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return(h^(h>>>16))>>>0;}
const CACHE=new Map();
export function blackletterProfile(writerSeed=0){
 const h=hash('blackletter:'+writerSeed),family=h&1;
 return{family,familyName:family?'rotunda':'textura',width:(family?.56:.5)+((h>>>5)&255)/255*.04,
  slant:family?.025:.045,tracking:family?.028:.035,rise:(h>>>14&255)/255*.024-.012,arch:0,flourish:0,
  nibAngle:(family?36:42)*Math.PI/180+(((h>>>8)&31)/31-.5)*.08,nibAspect:.055,
  pressure:family?[.82,1,.96,.92,.78]:[.88,1,.94,.98,.84]};
}
export function blackletterGlyph(base,writerSeed=0){
 const profile=blackletterProfile(writerSeed),table=profile.family?ROTUNDA:TEXTURA;
 const source=table[base]||TEXTURA[base];if(!source)return null;
 const key=writerSeed+':'+base;if(CACHE.has(key))return CACHE.get(key);
 const glyph=Object.freeze({...source,family:profile.family,familyName:profile.familyName});
 if(CACHE.size>=640)CACHE.delete(CACHE.keys().next().value);CACHE.set(key,glyph);return glyph;
}
