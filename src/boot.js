/* ============================================================
   Cesta · arranque
   ============================================================ */
(function boot(){
  load(); applyTheme(); shell(); bindEvents();
  const inv = /^#unir=/.test(location.hash) ? parseInvite(location.hash) : null;
  if(inv) history.replaceState(null, '', location.pathname + location.search);
  ghBoot(); mdbLoad();
  if(inv){
    if(S.set.guide && S.people.length){
      render();
      confirmSheet(`Este móvil ya tiene su propia lista. ¿Unirte a la lista compartida${inv.h ? ' de «' + esc(inv.h) + '»' : ''}? Lo que hay aquí se sustituye por lo compartido.`, 'Unirme', () => joinWith(inv), false);
    } else joinWith(inv);
  } else render();
  if(location.hash === '#super'){ UI.superStore = S.set.store || defStore(); wake(true); }
})();
