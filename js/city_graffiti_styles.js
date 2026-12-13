// Shared between simulation, renderer and previews. Append new choices so the
// original nine remain in their established order.
export const GRAFFITI_STYLES=Object.freeze(['pixo','tag','stencil','bubble','spray','irregular','stacked','bomb','rasurada','block','3d','calligraffiti','throwup','blackletter']);
export const VECTOR_GRAFFITI_STYLES=Object.freeze(['pixo','tag','bomb','bubble','stencil','block','3d','calligraffiti','throwup','blackletter']);
export const PIXO_GRAFFITI_STYLES=Object.freeze(['pixo','tag','rasurada','spray']);
export const MEDIUM_GRAFFITI_STYLES=Object.freeze(['stencil','calligraffiti','irregular','stacked','blackletter']);
export const LARGE_GRAFFITI_STYLES=Object.freeze(['bomb','bubble','block','3d','throwup']);
export const COLORFUL_GRAFFITI_STYLES=Object.freeze(['bomb','bubble','block','3d','calligraffiti','throwup','irregular','stacked','blackletter']);
export const isVectorGraffitiStyle=style=>VECTOR_GRAFFITI_STYLES.includes(style);
export const isPixoGraffitiStyle=style=>PIXO_GRAFFITI_STYLES.includes(style);
export const isColorfulGraffitiStyle=style=>COLORFUL_GRAFFITI_STYLES.includes(style);
export function isGraffitiStyleAllowedForSupport(style,support){
 if(!support)return true;
 const patch=support.paint||support.paper||support;
 const width=Math.max(.1,Number(patch.width??support.width)||.86);
 const height=Math.max(.1,Number(patch.height??support.height)||(support.surface==='wall'?1.64:.86));
 const area=width*height;
 if(LARGE_GRAFFITI_STYLES.includes(style))return (width>=2.4&&height>=1.4)||(width>=1.5&&height>=2.4&&area>=4.5);
 if(MEDIUM_GRAFFITI_STYLES.includes(style))return width>=1.5&&height>=1.2&&area>=2.5;
 return true;
}
export function allowedGraffitiStylesForSupport(support,styles=GRAFFITI_STYLES){
 const allowed=styles.filter(style=>isGraffitiStyleAllowedForSupport(style,support));
 return allowed.length?allowed:[...PIXO_GRAFFITI_STYLES];
}
export const GRAFFITI_LETTER_FAMILIES=Object.freeze({
 pixo:Object.freeze(['travessa','arco','forquilha','dobra','grade','meandro']),
 tag:Object.freeze(['retorno','laço','corte','espiral']),
 bomb:Object.freeze(['lobo','cunha','gancho','quilha']),bubble:Object.freeze(['ar','almofada','gomos','anel']),
 stencil:Object.freeze(['placa','curva']),block:Object.freeze(['painel','chanfro']),'3d':Object.freeze(['painel','chanfro']),
 calligraffiti:Object.freeze(['fita','angular']),throwup:Object.freeze(['lobo','cunha','gancho','quilha']),
 blackletter:Object.freeze(['textura','rotunda']),
});
