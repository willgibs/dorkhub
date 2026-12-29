/* Runs in the head, before anything is drawn. The build puts it in the page, and its hash in the page's security policy, the
   only script it lets run from inside a page. The page arrives drawn as a first visitor has it (src/app/19-first.js); this
   gives it the theme this reader chose, and says how much of the drawing is true for them. */
(() => {
  const d = document.documentElement, { at, here } = d.dataset; let world = '', keys = '', set = {};
  try {
    world = localStorage.getItem('dorkhub:world:v1') || ''; keys = localStorage.getItem('dorkhub:auth:v1') || '';
    /* the settings are the last thing in the record, and flat: read alone, however long the record is */
    const s = world.lastIndexOf('"settings":{'); if (s >= 0) set = JSON.parse(world.slice(s + 11, world.indexOf('}', s) + 1));
  } catch (e) { /* storage is off, or not ours */ }
  /* the front page arrives dark, and stays so */
  if (at !== '/' && (set.theme === 'light' || set.theme === 'dark')) d.dataset.theme = set.theme;
  const other = at !== location.pathname || (history.state && history.state.y)
    /* a page: their own copy of it, the sidebar beside it, the page they came from named above it, or another voice */
    || (here && (world.includes(`${JSON.stringify(here)}:`) || set.side === 'open' || document.referrer.startsWith(`${location.origin}/`) || /[?&](v|in|q)=/.test(location.search)));
  /* a front page for a wide screen, to compare (src/app/13-fronts.js): kept for the visit */
  let front = new URLSearchParams(location.search).get('front') || ''; try { if (front) sessionStorage.setItem('dorkhub:front', front); else front = sessionStorage.getItem('dorkhub:front') || ''; } catch (e) { /* not kept */ }
  if (/^(dawn|light|crest|still|sky)$/.test(front) && innerWidth >= 1100) d.dataset.front = front;
  d.dataset.wait = other || (d.dataset.front && location.pathname === '/') ? 'hold' : world || keys ? 'back' : 'new';
  /* the heading, the title and the sentence under it rise in in their own font, not another first: they wait for it, for half
     a second at most */
  const rise = () => { d.dataset.type = ''; }; setTimeout(rise, 500); document.fonts.load('600 40px Inter').then(rise, rise);
  /* a press before the script has come is kept for it; Enter in the composer is a press of its button */
  const keep = b => { document.querySelectorAll('[data-early]').forEach(x => x.removeAttribute('data-early')); if (b) b.dataset.early = ''; };
  addEventListener('click', e => { const b = e.target.closest('button'); if (b && d.dataset.wait) keep(b); }, true);
  addEventListener('keydown', e => { if (d.dataset.wait && e.target.id === 'seedIn' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); keep(document.getElementById('seedGo')); } }, true);
})();
