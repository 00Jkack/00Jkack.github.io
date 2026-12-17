/* The level ladder: four floors of explanation, from no background at all to graduate level.
   Content: <div class="lv" data-lv="1..4" data-t="short teaser">…</div>. Blocks at or below your floor are open;
   higher floors wait behind elevator doors you can open one at a time. The floor is shared across every lab. */
{
  const { $, $$ } = EO;
  const FL = [
    { k: 1, s: 'G', n: 'Ground floor', who: 'Anyone: mechanical, chemical, civil or just curious. Analogies and plain words.' },
    { k: 2, s: 'B', n: 'Bench', who: 'Calibration technicians: how it is done at the bench and what to watch for.' },
    { k: 3, s: 'E', n: 'Engineer', who: 'Electrical engineering degree: the equations and the uncertainty math.' },
    { k: 4, s: 'D', n: 'Deep end', who: 'Graduate level: the physics underneath and where research is heading.' }
  ];
  EO.floors = FL;
  let lvl = EO.clamp(+EO.sget('level', 1) || 1, 1, 4);
  const opened = new Set();
  const blocks = $$('.lv');
  blocks.forEach((b, i) => {
    const k = EO.clamp(+b.dataset.lv || 1, 1, 4), f = FL[k - 1];
    b.classList.add('lv' + k);
    const body = document.createElement('div');
    body.className = 'lv-body';
    while (b.firstChild) body.appendChild(b.firstChild);
    b.innerHTML = '<div class="lv-tag"><span class="lv-f">' + f.s + '</span><span>' + f.n + '</span></div>';
    b.appendChild(body);
    const door = document.createElement('button');
    door.className = 'lv-door';
    door.type = 'button';
    door.innerHTML = '<span class="lv-f">' + f.s + '</span><span class="lv-dt"><b>' + f.n + ' floor</b>' + (b.dataset.t ? ': ' + EO.esc(b.dataset.t) : '') + '</span><span class="lv-up">Ride up</span>';
    door.addEventListener('click', (e) => {
      opened.add(i);
      apply();
      EO.hit('DING! ' + f.n.toUpperCase(), e, 'ding', { c: 'green', size: 26 });
      body.querySelector('h3, h4, p')?.scrollIntoView?.({ block: 'nearest' });
    });
    b.appendChild(door);
  });
  const apply = () => {
    blocks.forEach((b, i) => { const k = +b.dataset.lv || 1; b.classList.toggle('closed', !(k <= lvl || opened.has(i))); });
    const el = $('#lvbtn');
    if (el) {
      el.querySelector('.lv-f').textContent = FL[lvl - 1].s;
      el.querySelector('.lv-n').textContent = FL[lvl - 1].n;
      el.dataset.lv = lvl;
      el.setAttribute('aria-label', 'Your level: ' + FL[lvl - 1].n + '. Change level');
    }
    $$('[data-setlv]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.setlv === lvl));
    document.documentElement.dataset.level = lvl;
  };
  EO.setLevel = (k, at) => {
    lvl = EO.clamp(k, 1, 4);
    opened.clear();
    EO.sset('level', lvl);
    apply();
    if (at) EO.hit('FLOOR ' + FL[lvl - 1].s + ': ' + FL[lvl - 1].n.toUpperCase() + '!', at, 'ding', { c: 'green', size: 28 });
  };
  EO.getLevel = () => lvl;

  // elevator in the top bar
  const bar = $('.nav .in');
  if (bar) {
    const btn = document.createElement('button');
    btn.className = 'elev';
    btn.id = 'lvbtn';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Your level (press L)';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10 12 6l4 4M8 14l4 4 4-4"/></svg><span class="lv-f"></span><span class="lv-n"></span>';
    bar.insertBefore(btn, $('#snd', bar) || null);
    const pop = document.createElement('div');
    pop.className = 'elev-pop';
    pop.id = 'lvpop';
    pop.hidden = true;
    pop.innerHTML = '<div class="elev-h">Pick your floor</div>' + FL.slice().reverse().map((f) => '<button data-setlv="' + f.k + '" class="lvb' + f.k + '"><span class="lv-f">' + f.s + '</span><span><b>' + f.n + '</b><small>' + f.who + '</small></span></button>').join('') +
      '<p class="elev-note">Everything at or below your floor is open. Higher floors wait behind elevator doors you can open one at a time.</p>';
    document.body.appendChild(pop);
    const place = () => { const r = btn.getBoundingClientRect(); pop.style.top = r.bottom + 10 + 'px'; pop.style.left = Math.max(8, Math.min(innerWidth - 336, r.right - 326)) + 'px'; };
    const open = () => { place(); pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); (pop.querySelector('[aria-pressed=true]') || pop.querySelector('button')).focus(); EO.snd('pop'); };
    const close = () => { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', () => (pop.hidden ? open() : close()));
    pop.addEventListener('click', (e) => { const b = e.target.closest('[data-setlv]'); if (b) { EO.setLevel(+b.dataset.setlv, b); close(); btn.focus(); } });
    document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !pop.hidden) { close(); btn.focus(); return; }
      const tag = (e.target.tagName || '').toLowerCase();
      if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey && !e.altKey && tag !== 'input' && tag !== 'textarea' && tag !== 'select' && !$('#toc:not([hidden])')) { e.preventDefault(); pop.hidden ? open() : close(); }
    });
    addEventListener('resize', () => { if (!pop.hidden) place(); });
  }
  // floor pickers placed in a page (hub, covers)
  document.addEventListener('click', (e) => { const b = e.target.closest('.floor-pick [data-setlv]'); if (b) EO.setLevel(+b.dataset.setlv, b); });
  apply();
}
