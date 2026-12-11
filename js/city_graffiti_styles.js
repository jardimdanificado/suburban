// Shared between simulation, renderer and previews. Append new choices so the
// original nine remain in their established order.
export const GRAFFITI_STYLES=Object.freeze(['pixo','tag','stencil','bubble','spray','irregular','stacked','bomb','rasurada','block','3d','calligraffiti','throwup']);
export const VECTOR_GRAFFITI_STYLES=Object.freeze(['pixo','tag','bomb','bubble','stencil','block','3d','calligraffiti','throwup']);
export const isVectorGraffitiStyle=style=>VECTOR_GRAFFITI_STYLES.includes(style);
export const GRAFFITI_LETTER_FAMILIES=Object.freeze({
 pixo:Object.freeze(['travessa','arco','forquilha','dobra','grade','meandro']),
 tag:Object.freeze(['retorno','laço','corte','espiral']),
 bomb:Object.freeze(['lobo','cunha','gancho','quilha']),bubble:Object.freeze(['ar','almofada','gomos','anel']),
 stencil:Object.freeze(['placa','curva']),block:Object.freeze(['painel','chanfro']),'3d':Object.freeze(['painel','chanfro']),
 calligraffiti:Object.freeze(['fita','angular']),throwup:Object.freeze(['lobo','cunha','gancho','quilha']),
});
