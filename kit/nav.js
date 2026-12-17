/* Lab kit navigator, driven by EO.LAB: a menu link, you-are-here chapter pill, prev and next, story-arc tabs,
   a contents overlay with badges and next-up, a reading beam, keyboard shortcuts and a welcome-back prompt.
   EO.LAB = { brand, short, home, homeLabel, arcs: { key: { n, s, c } }, chapters: [{ id, t, arc, ic, z }], icons: { ic: svgInner } } */
{
  const { $, $$, esc } = EO;
  const LAB = EO.LAB;
  const ARCS = LAB.arcs, CH = LAB.chapters;
  const icon = (k) => '<svg class="ti" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + ((LAB.icons || {})[k] || '<circle cx="20" cy="20" r="12" style="fill:var(--arc)"/>') + '</g></svg>';

  // ---------- markup ----------
  const nav = $('#nav');
  nav.className = 'nav';
  nav.setAttribute('aria-label', 'Lab navigation');
  nav.innerHTML =
    '<div class="in">' +
    '<a class="menu-link" href="' + esc(LAB.home) + '" title="' + esc(LAB.homeLabel || 'Back to the menu') + '" aria-label="' + esc(LAB.homeLabel || 'Back to the menu') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg></a>' +
    '<a class="home" href="#top" aria-label="Back to the cover"><span class="full">' + esc(LAB.brand) + '</span><span class="short">' + esc(LAB.short) + '</span></a>' +
    '<div class="chap"><button class="arrow" id="nav-prev" aria-label="Previous chapter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg></button>' +
    '<button class="pill" id="nav-toc" aria-haspopup="dialog" aria-expanded="false" aria-controls="toc"><span class="num"></span><span class="ttl">Contents</span><span class="hint">All chapters</span><svg class="caret" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' +
    '<button class="arrow" id="nav-next" aria-label="Next chapter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button></div>' +
    '<div class="arcs" id="nav-arcs" aria-label="Story arcs"></div>' +
    '<button class="snd" id="snd" aria-pressed="false" title="Sound effects"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Sound off</span></button>' +
    '<button class="meter" id="prog" aria-label="Badges earned. Open the contents"><span class="lbl">Badges</span><span class="cells"></span><span class="cnt">0</span></button>' +
    '</div><div class="fuse" aria-hidden="true"><div class="ticks" id="nav-ticks"></div><div class="beam" id="nav-beam"></div></div>';
  const tocEl = document.createElement('div');
  tocEl.className = 'toc';
  tocEl.id = 'toc';
  tocEl.hidden = true;
  tocEl.setAttribute('role', 'dialog');
  tocEl.setAttribute('aria-modal', 'true');
  tocEl.setAttribute('aria-labelledby', 'toc-h');
  tocEl.innerHTML = '<div class="toc-back" data-close></div><div class="toc-in"><div class="toc-head"><h2 id="toc-h">In this issue</h2><div class="row"><a class="btn" href="' + esc(LAB.home) + '">' + esc(LAB.homeLabel || 'Back to the menu') + '</a><button class="btn" data-go="-1">Back to the cover</button><button class="btn pri" id="toc-x" data-close>Close</button></div></div>' +
    '<div class="toc-next" id="toc-next"></div><div id="toc-body"></div><p class="tip">Shortcuts: press <kbd>C</kbd> for contents, <kbd>[</kbd> and <kbd>]</kbd> to flip chapters, <kbd>L</kbd> to change your level, <kbd>Esc</kbd> to close.</p></div>';
  nav.after(tocEl);
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.id = 'toast';
  toast.hidden = true;
  toast.setAttribute('role', 'status');
  tocEl.after(toast);

  const secs = CH.map((c) => document.getElementById(c.id));
  const pill = $('#nav-toc'), prev = $('#nav-prev'), next = $('#nav-next'), arcs = $('#nav-arcs');
  const tocBody = $('#toc-body');
  let cur = -1;
  const goalsOf = (i) => (secs[i] ? [...new Set($$('[data-goal]', secs[i]).map((g) => g.dataset.goal))] : []);
  const done = () => EO.get('done', {});

  const go = (i) => {
    if (i < -1 || i >= CH.length) return;
    const el = i === -1 ? $('#top') : secs[i];
    if (!el) return;
    el.scrollIntoView({ behavior: EO.reduced() ? 'auto' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', '#' + (i === -1 ? 'top' : CH[i].id)); } catch (e) { /* sandboxed */ }
  };
  EO.goChapter = go;
  arcs.innerHTML = Object.entries(ARCS).map(([k, a]) => '<button class="arc-tab" data-arc="' + k + '" style="--arc:' + a.c + '">' + esc(a.s) + '</button>').join('');
  arcs.addEventListener('click', (e) => { const b = e.target.closest('.arc-tab'); if (!b) return; go(CH.findIndex((c) => c.arc === b.dataset.arc)); EO.snd('whoosh'); });
  prev.addEventListener('click', (e) => { go(cur - 1); EO.hit('ZIP!', e, 'whoosh', { size: 22, c: 'blue' }); });
  next.addEventListener('click', (e) => { go(cur + 1); EO.hit('ZOOM!', e, 'whoosh', { size: 22, c: 'blue' }); });

  const paint = () => {
    const c = CH[cur];
    pill.classList.toggle('cover', cur < 0);
    pill.querySelector('.num').textContent = cur < 0 ? '' : cur;
    pill.querySelector('.ttl').textContent = cur < 0 ? 'Contents' : c.t;
    pill.style.setProperty('--arc', cur < 0 ? 'var(--yellow)' : ARCS[c.arc].c);
    pill.setAttribute('aria-label', (cur < 0 ? 'Cover' : 'Chapter ' + cur + ', ' + c.t) + '. Open the contents');
    prev.disabled = cur < 0;
    next.disabled = cur >= CH.length - 1;
    prev.title = cur < 0 ? 'You are on the cover' : cur === 0 ? 'Back to the cover' : 'Previous: ' + CH[cur - 1].t;
    next.title = cur >= CH.length - 1 ? 'Last chapter' : 'Next: ' + CH[cur + 1].t;
    prev.setAttribute('aria-label', prev.title);
    next.setAttribute('aria-label', next.title);
    $$('.arc-tab', arcs).forEach((b) => b.classList.toggle('on', cur >= 0 && b.dataset.arc === c.arc));
  };

  const beam = $('#nav-beam'), ticks = $('#nav-ticks');
  let maxScroll = 1, queued = false;
  const onScroll = () => {
    const y = scrollY;
    beam.style.width = Math.min(100, (y / maxScroll) * 100).toFixed(2) + '%';
    const line = y + nav.offsetHeight + 80;
    let i = -1;
    secs.forEach((s, k) => { if (s && s.offsetTop <= line) i = k; });
    if (y >= maxScroll - 4 && y > 0) i = CH.length - 1;
    if (i !== cur) { cur = i; paint(); if (cur >= 0) EO.set('last', CH[cur].id); }
  };
  const measure = () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    ticks.innerHTML = secs.map((s, i) => (s ? '<i style="left:' + Math.min(99.6, Math.max(0, ((s.offsetTop - nav.offsetHeight) / maxScroll) * 100)).toFixed(2) + '%;background:' + ARCS[CH[i].arc].c + '"></i>' : '')).join('');
    onScroll();
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } }, { passive: true });
  const roNav = new ResizeObserver(measure);
  roNav.observe(document.body);

  // ---------- contents overlay ----------
  const toc = $('#toc');
  let lastFocus = null;
  const nextUp = () => { const d = done(); return CH.findIndex((_, i) => goalsOf(i).some((g) => !d[g])); };
  const renderToc = () => {
    const d = done(), nu = nextUp();
    $('#toc-next').innerHTML = nu >= 0
      ? '<span class="lbl">Next up</span><span class="msg">Chapter ' + nu + ', <b>' + esc(CH[nu].t) + '</b>: ' + esc(CH[nu].z) + '</span><button class="btn pri" data-go="' + nu + '">Go!</button>'
      : '<span class="lbl">Every badge!</span><span class="msg">You earned every badge in this issue. Now explain the dominant term to someone else.</span>';
    tocBody.innerHTML = Object.entries(ARCS).map(([k, a]) =>
      '<section class="arc" style="--arc:' + a.c + ';--n:' + CH.filter((c) => c.arc === k).length + '"><h3>' + esc(a.n) + '</h3><div class="tcs">' +
      CH.map((c, i) => ({ c, i })).filter((x) => x.c.arc === k).map(({ c, i }) => {
        const g = goalsOf(i), got = g.filter((id) => d[id]).length;
        return '<button class="tc' + (i === cur ? ' here' : '') + (g.length && got === g.length ? ' full' : '') + '" data-go="' + i + '" style="--i:' + i + '">' +
          '<span class="tn">Chapter ' + i + '</span>' + icon(c.ic) + '<span class="tt">' + esc(c.t) + '</span><span class="tz">' + esc(c.z) + '</span>' +
          '<span class="tb">' + (g.length ? g.map((id) => '<i class="' + (d[id] ? 'on' : '') + '"></i>').join('') + '<em>' + got + ' of ' + g.length + (g.length > 1 ? ' badges' : ' badge') + '</em>' : '<em>No badges, just exploring</em>') + '</span></button>';
      }).join('') + '</div></section>').join('');
  };
  const focusables = () => $$('button, a[href]', toc).filter((el) => !el.disabled && el.offsetParent !== null);
  const openToc = (at) => {
    if (!toc.hidden) return;
    renderToc();
    lastFocus = document.activeElement;
    toc.hidden = false;
    document.documentElement.classList.add('toc-open');
    pill.setAttribute('aria-expanded', 'true');
    const here = toc.querySelector('.tc.here') || $('#toc-x');
    here.focus({ preventScroll: true });
    if (here.scrollIntoView) here.scrollIntoView({ block: 'nearest' });
    EO.hit('FLIP!', at || pill, 'whoosh', { size: 26 });
  };
  const closeToc = () => {
    if (toc.hidden) return;
    toc.hidden = true;
    document.documentElement.classList.remove('toc-open');
    pill.setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  pill.addEventListener('click', (e) => (toc.hidden ? openToc(e) : closeToc()));
  $('#prog').addEventListener('click', (e) => openToc(e));
  toc.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeToc(); return; }
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const i = +b.dataset.go;
    closeToc();
    go(i);
    EO.hit(i < 0 ? 'BACK TO THE COVER!' : 'WHOOSH!', e, 'whoosh', { c: 'blue', size: 30 });
  });
  document.addEventListener('keydown', (e) => {
    if (!toc.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeToc(); return; }
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    const t = e.target, tag = (t.tagName || '').toLowerCase();
    if (e.ctrlKey || e.metaKey || e.altKey || tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
    if (e.key === 'c' || e.key === 'C') { e.preventDefault(); openToc(); }
    else if (e.key === ']') { go(cur + 1); EO.snd('whoosh'); }
    else if (e.key === '[') { go(cur - 1); EO.snd('whoosh'); }
  });

  // ---------- badge meter ----------
  EO.progressHooks = EO.progressHooks || [];
  EO.progressHooks.push((n, total) => {
    const m = $('#prog');
    m.querySelector('.cnt').textContent = n + '/' + total;
    m.querySelector('.cells').innerHTML = Array.from({ length: total }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('');
    m.querySelector('.cells').style.gridTemplateColumns = 'repeat(' + total + ',6px)';
    m.setAttribute('aria-label', n + ' of ' + total + ' badges earned. Open the contents');
    if (!toc.hidden) renderToc();
  });

  // ---------- welcome back ----------
  const li = CH.findIndex((c) => c.id === EO.get('last', ''));
  if (li > 0 && !location.hash && scrollY < 80) {
    toast.innerHTML = '<span>Welcome back! Pick up at <b>Chapter ' + li + ', ' + esc(CH[li].t) + '</b>?</span><button class="btn pri" data-go="' + li + '">Let\'s go</button><button class="btn" data-x>Start over</button>';
    toast.hidden = false;
    const hide = () => { toast.hidden = true; };
    toast.addEventListener('click', (e) => {
      if (e.target.closest('[data-go]')) { hide(); go(li); EO.hit('ZOOM!', e, 'whoosh', { c: 'blue' }); }
      else if (e.target.closest('[data-x]')) hide();
    });
    setTimeout(hide, 12000);
  }
  paint();
}
