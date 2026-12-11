/* Issue navigation: you-are-here chapter pill, prev/next, story-arc tabs, contents overlay with badges,
   a laser-beam reading fuse, keyboard shortcuts and a welcome-back prompt */
{
  const { $, $$, esc } = EO;

  const ARCS = {
    start: { n: 'Start here', s: 'Start', c: 'var(--yellow)' },
    inch: { n: 'The inch', s: 'Inch', c: 'var(--red)' },
    mile: { n: 'The mile', s: 'Mile', c: 'var(--blue)' },
    light: { n: 'Light labs', s: 'Light', c: 'var(--ochre)' },
    quantum: { n: 'Quantum and angle', s: 'Quantum', c: 'var(--cyan)' },
    train: { n: 'Training', s: 'Training', c: 'var(--good)' }
  };
  const CH = [
    { id: 'case', t: 'The case', arc: 'start', ic: 'case', z: 'A whodunit: which uncertainty really decides the answer?' },
    { id: 'big', t: 'Big picture', arc: 'start', ic: 'pyr', z: 'Value, uncertainty and chain. The Air Force pyramid and the seven constants.' },
    { id: 'toolbox', t: 'Toolbox', arc: 'start', ic: 'tool', z: 'How nature anchors every EO quantity.' },
    { id: 'sort', t: 'Sort', arc: 'start', ic: 'sort', z: 'Intrinsic, primary or artifact? Eighteen cards and a few traps.' },
    { id: 'inch', t: 'One inch', arc: 'inch', ic: 'inch', z: 'Iodine laser to micrometer: beat notes, fringes, heat and budgets.' },
    { id: 'mile', t: 'One mile', arc: 'mile', ic: 'mile', z: 'Time a laser pulse by hand, beat range walk, build the budget.' },
    { id: 'watts', t: 'Light to watts', arc: 'light', ic: 'watt', z: 'Be the servo in an electrical-substitution radiometer.' },
    { id: 'ir', t: 'Infrared', arc: 'light', ic: 'ir', z: 'Planck curves, fixed points and the moment metal starts to glow.' },
    { id: 'eye', t: 'Photometry', arc: 'light', ic: 'eye', z: '683 lumens per watt, night-vision goggles and cockpit whiteout.' },
    { id: 'quantum', t: 'Quantum', arc: 'quantum', ic: 'qu', z: 'Josephson voltage steps and quantum Hall plateaus.' },
    { id: 'angle', t: 'Angle', arc: 'quantum', ic: 'ang', z: 'Calibrate a polygon with nothing but 360°.' },
    { id: 'risk', t: 'Risk', arc: 'train', ic: 'risk', z: 'TUR, false accepts and the 2 % rule.' },
    { id: 'drills', t: 'Drills', arc: 'train', ic: 'drill', z: 'Reflex trainer, trace-it chains and the VIM quiz.' },
    { id: 'path', t: 'Path', arc: 'train', ic: 'path', z: 'Your checklist for becoming the best at this.' }
  ];
  // small drawn icons: ink strokes with a fill in the arc colour
  const A = 'style="fill:var(--arc)"';
  const ICON = {
    case: '<circle cx="17" cy="17" r="10" ' + A + '/><path d="M24.5 24.5 35 35"/>',
    pyr: '<path d="M20 5 35 33H5Z" ' + A + '/><path d="M11.5 22h17M15.5 14h9"/>',
    tool: '<rect x="5" y="15" width="30" height="19" rx="2" ' + A + '/><path d="M14 15v-5h12v5M5 23h30"/>',
    sort: '<path d="M4 15h9v19H4zM16 15h9v19h-9zM28 15h9v19h-9z" ' + A + '/><path d="M20 3v8M16.5 7.5 20 11l3.5-3.5"/>',
    inch: '<path d="M6 18h21v14H6z" ' + A + '/><path d="M6 18l6-6h21l-6 6M33 12v14l-6 6"/><path d="M2 6h14" style="stroke:var(--red)"/>',
    mile: '<circle cx="26" cy="20" r="11" ' + A + '/><circle cx="26" cy="20" r="4.5"/><path d="M2 20h11" stroke-dasharray="3 3"/>',
    watt: '<circle cx="20" cy="20" r="15" ' + A + '/><path d="M22 8l-8 13h7l-3 11 9-14h-7z" style="fill:#fff"/>',
    ir: '<path d="M20 4c5 7 12 11 12 20a12 12 0 0 1-24 0c0-5 3-8 5-11 1 4 3 6 5 6-2-6 0-10 2-15z" ' + A + '/>',
    eye: '<path d="M3 20s7-11 17-11 17 11 17 11-7 11-17 11S3 20 3 20z" style="fill:#fff"/><circle cx="20" cy="20" r="6" ' + A + '/>',
    qu: '<path d="M4 34h8v-8h8v-8h8v-8h8"/><circle cx="36" cy="10" r="3.5" ' + A + '/>',
    ang: '<path d="M20 4 33 12v16l-13 8-13-8V12z" ' + A + '/><path d="M20 20 33 12M20 20v16"/>',
    risk: '<path d="M29 25c2 4 4.5 8 8 8h-8z" style="fill:var(--red)"/><path d="M3 33c8 0 9-24 17-24s9 24 17 24"/>',
    drill: '<circle cx="20" cy="22" r="13" ' + A + '/><path d="M20 22v-8M16 4h8M30 10l3-3"/>',
    path: '<path d="M5 35c6-2 8-10 14-10s8-6 6-12" stroke-dasharray="3 4"/><path d="M27 4v14M27 5h9l-3 4 3 4h-9" ' + A + '/>'
  };
  const icon = (k) => '<svg class="ti" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</g></svg>';

  const secs = CH.map((c) => document.getElementById(c.id));
  const nav = $('.nav'), pill = $('#nav-toc'), prev = $('#nav-prev'), next = $('#nav-next'), arcs = $('#nav-arcs');
  const toc = $('#toc'), tocBody = $('#toc-body');
  let cur = -1; // -1 is the cover

  const goalsOf = (i) => (secs[i] ? [...new Set($$('[data-goal]', secs[i]).map((g) => g.dataset.goal))] : []);
  const done = () => EO.get('done', {});

  // ---------- moving around ----------
  const go = (i) => {
    if (i < -1 || i >= CH.length) return;
    const el = i === -1 ? $('#top') : secs[i];
    if (!el) return;
    el.scrollIntoView({ behavior: EO.reduced() ? 'auto' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', '#' + (i === -1 ? 'top' : CH[i].id)); } catch (e) { /* sandboxed */ }
  };
  arcs.innerHTML = Object.entries(ARCS).map(([k, a]) => '<button class="arc-tab" data-arc="' + k + '" style="--arc:' + a.c + '">' + a.s + '</button>').join('');
  arcs.addEventListener('click', (e) => {
    const b = e.target.closest('.arc-tab');
    if (!b) return;
    go(CH.findIndex((c) => c.arc === b.dataset.arc));
    EO.snd('whoosh');
  });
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

  // ---------- where am I: chapter tracking and the laser-beam fuse ----------
  const beam = $('#nav-beam'), ticks = $('#nav-ticks');
  let maxScroll = 1, queued = false;
  const onScroll = () => {
    const y = scrollY;
    beam.style.width = Math.min(100, (y / maxScroll) * 100).toFixed(2) + '%';
    const line = y + nav.offsetHeight + 80;
    let i = -1;
    secs.forEach((s, k) => { if (s && s.offsetTop <= line) i = k; });
    if (y >= maxScroll - 4 && y > 0) i = CH.length - 1;
    if (i !== cur) {
      cur = i;
      paint();
      if (cur >= 0) EO.set('last', CH[cur].id);
    }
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
  let lastFocus = null;
  const nextUp = () => { const d = done(); return CH.findIndex((_, i) => goalsOf(i).some((g) => !d[g])); };
  const renderToc = () => {
    const d = done(), nu = nextUp();
    $('#toc-next').innerHTML = nu >= 0
      ? '<span class="lbl">Next up</span><span class="msg">Chapter ' + nu + ', <b>' + CH[nu].t + '</b>: ' + CH[nu].z + '</span><button class="btn pri" data-go="' + nu + '">Go!</button>'
      : '<span class="lbl">Every badge!</span><span class="msg">You earned every badge in this issue. Now explain the dominant term to someone else.</span>';
    tocBody.innerHTML = Object.entries(ARCS).map(([k, a]) =>
      '<section class="arc" style="--arc:' + a.c + ';--n:' + CH.filter((c) => c.arc === k).length + '"><h3>' + a.n + '</h3><div class="tcs">' +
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

  // ---------- keyboard: C opens contents, [ and ] flip chapters, Esc closes ----------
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

  // ---------- the badge meter ----------
  EO.progressHooks = EO.progressHooks || [];
  EO.progressHooks.push((n, total) => {
    const m = $('#prog');
    m.querySelector('.cnt').textContent = n + '/' + total;
    m.querySelector('.cells').innerHTML = Array.from({ length: total }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('');
    m.setAttribute('aria-label', n + ' of ' + total + ' badges earned. Open the contents');
    if (!toc.hidden) renderToc();
  });

  // ---------- welcome back ----------
  const li = CH.findIndex((c) => c.id === EO.get('last', ''));
  if (li > 0 && !location.hash && scrollY < 80) {
    const t = $('#toast');
    t.innerHTML = '<span>Welcome back! Pick up at <b>Chapter ' + li + ', ' + esc(CH[li].t) + '</b>?</span><button class="btn pri" data-go="' + li + '">Let\'s go</button><button class="btn" data-x>Start over</button>';
    t.hidden = false;
    const hide = () => { t.hidden = true; };
    t.addEventListener('click', (e) => {
      if (e.target.closest('[data-go]')) { hide(); go(li); EO.hit('ZOOM!', e, 'whoosh', { c: 'blue' }); }
      else if (e.target.closest('[data-x]')) hide();
    });
    setTimeout(hide, 12000);
  }

  paint();
  EO.renderProgress();
}
