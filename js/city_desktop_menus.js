/** Utility menus; management sections are reached through toolbar buttons and tabs. */
export function desktopMenus(d){
  const item=(label,click,extra={})=>({label,click,...extra}),separator={separator:true};
  return [
    {id:'tools',label:'Ferramentas',items:[
      item('Menu principal (Esc)',()=>d.controls.mainMenu?.()),
      separator,
      item('Jogar como partido',()=>{d.hidden=false;d.element.hidden=false;d.openModule('mayor');}),
      item('Jogar como personagem',()=>d.controls.play?.()),
      item('Favoritos',()=>d.openModule('favorites')),
      item('Histórico personalizado',()=>d.openModule('custom-history')),
      item('Caixa de avisos',()=>d.openSimulationInbox({manual:true})),
      item('Mundo, comércio e migração',()=>d.openModule('world')),
      item('Opções',()=>d.controls.options?.()),
      item('Editor de mapa',()=>d.controls.editor?.()),
      item('Novo Mundo…',()=>d.openNewGame()),
      item('Centralizar câmera',()=>d.controls.center?.()),
      item('Modo 2D tático',()=>d.controls.toggleRenderMode?.(),{checked:()=>d.chromeState?.renderMode==='2d'}),
      item(d.controls.freeCameraActive?.()?'Sair da câmera livre':'Câmera livre',()=>d.controls.observe?.(d.controls.freeCameraActive?.()?'off':'free'),{checked:()=>!!d.controls.freeCameraActive?.()}),
      separator,
      item('Pausar / continuar',()=>d.controls.pause?.(),{checked:()=>!!d.chromeState?.paused}),
      item('Alterar velocidade',()=>d.controls.speed?.())
    ]},
    {id:'windows',label:'Janelas',items:()=>[
      item('Organizar em cascata',()=>d.manager.cascade()),
      item('Ocultar / mostrar janelas',()=>d.toggle()),
      item('Fechar não fixadas (Del)',()=>d.closeAll()),
      item('Fechar todas (Shift+Del)',()=>d.closeAll(true)),
      separator,
      ...d.manager.windows.map(w=>item(w.title,()=>{d.hidden=false;d.manager.raise(w.id);if(w.shaded)d.manager.shade(w.id);},{checked:()=>d.manager.activeId===w.id}))
    ]}
  ];
}
