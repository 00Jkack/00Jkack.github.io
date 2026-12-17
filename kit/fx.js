/* Comic effects: onomatopoeia bursts, synthesized sound, haptics, drag-and-drop, goal celebrations */
{
  const { $, $$, clamp, esc } = EO;

  // ---------- starburst lettering ----------
  const burstPts = (spikes) => {
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const a = (Math.PI * i) / spikes - Math.PI / 2;
      const r = i % 2 ? 31 + Math.random() * 5 : 46 + Math.random() * 6;
      pts.push((Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1));
    }
    return pts.join(' ');
  };
  const where = (at) => {
    if (at && typeof at === 'string') at = $(at);
    if (at && 'clientX' in at && (at.clientX || at.clientY)) return { x: at.clientX, y: at.clientY - 18 };
    if (at && at.currentTarget && at.currentTarget.getBoundingClientRect) at = at.currentTarget;
    else if (at && at.target && at.target.getBoundingClientRect && !at.getBoundingClientRect) at = at.target;
    if (at && at.getBoundingClientRect) { const r = at.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    if (at && 'x' in at) return at;
    return { x: innerWidth / 2, y: innerHeight / 3 };
  };
  let live = 0;
  EO.sfx = (text, at, opt = {}) => {
    if (live >= 6) return;
    const p = where(at);
    const fs = opt.size || 34;
    const w = Math.max(fs * 2.6, text.length * fs * 0.56 + fs * 1.5), h = fs * 2.4;
    const el = document.createElement('div');
    el.className = 'sfx' + (opt.c ? ' c-' + opt.c : '');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'width:' + w + 'px;height:' + h + 'px;left:' + clamp(p.x + (opt.dx || 0), w / 2 + 4, innerWidth - w / 2 - 4) + 'px;top:' + clamp(p.y + (opt.dy || 0), h / 2 + 60, innerHeight - h / 2 - 4) + 'px;--fs:' + fs + 'px;--r:' + (opt.rot ?? Math.random() * 14 - 7).toFixed(1) + 'deg';
    el.innerHTML = '<svg viewBox="-50 -50 100 100" preserveAspectRatio="none"><polygon points="' + burstPts(opt.spikes || 13) + '"/></svg><span>' + esc(text) + '</span>';
    document.body.appendChild(el);
    live++;
    setTimeout(() => { el.remove(); live--; }, 1000);
  };

  // ---------- synthesized sound ----------
  const A = { on: !!EO.sget('sound', false), ctx: null, out: null };
  EO.audioCtx = () => {
    if (!A.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { A.ctx = new C(); } catch (e) { return null; }
      A.out = A.ctx.createGain();
      A.out.gain.value = 0.55;
      A.out.connect(A.ctx.destination);
    }
    if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {});
    return A.ctx;
  };
  const tone = (type, f0, f1, dur, vol = 0.25, delay = 0) => {
    const c = EO.audioCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(A.out);
    o.start(t);
    o.stop(t + dur + 0.03);
  };
  let noiseBuf = null;
  const noise = (dur, f0, f1, vol = 0.25, delay = 0, q = 1.4) => {
    const c = EO.audioCtx();
    if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + delay;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(A.out);
    s.start(t);
    s.stop(t + dur + 0.03);
  };
  const SOUNDS = {
    click: () => tone('square', 1700, 1700, 0.025, 0.04),
    tick: () => tone('sine', 2400, 2400, 0.03, 0.09),
    pop: () => tone('sine', 520, 1500, 0.09, 0.22),
    zap: () => { tone('sawtooth', 1500, 160, 0.3, 0.2); tone('square', 3000, 400, 0.12, 0.05); },
    ping: () => { tone('sine', 1760, 1760, 0.6, 0.24); tone('sine', 3520, 3520, 0.3, 0.06); },
    bonk: () => { tone('triangle', 240, 70, 0.24, 0.38); noise(0.05, 400, 200, 0.25); },
    ding: () => { tone('sine', 1318.5, 1318.5, 0.9, 0.2); tone('sine', 1975.5, 1975.5, 0.7, 0.1); },
    whoosh: () => noise(0.45, 260, 2600, 0.28),
    kachunk: () => { noise(0.06, 1000, 400, 0.4); tone('square', 120, 60, 0.08, 0.22); noise(0.07, 800, 300, 0.35, 0.1); tone('square', 95, 50, 0.1, 0.26, 0.1); },
    sizzle: () => noise(0.6, 3800, 6500, 0.14, 0, 0.7),
    snap: () => { noise(0.035, 3200, 1800, 0.45); tone('square', 900, 380, 0.05, 0.1); },
    womp: () => { tone('sawtooth', 320, 130, 0.32, 0.13); tone('sawtooth', 250, 90, 0.5, 0.11, 0.3); },
    fanfare: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('triangle', f, f, i === 3 ? 0.55 : 0.17, 0.2, i * 0.1)),
    beep: () => tone('square', 1250, 1250, 0.07, 0.07)
  };
  EO.snd = (name) => { if (!A.on) return; try { (SOUNDS[name] || SOUNDS.click)(); } catch (e) { /* audio refused */ } };
  EO.buzz = (ms) => { if (!A.on || !navigator.vibrate) return; try { navigator.vibrate(ms); } catch (e) { /* not allowed here */ } };
  EO.hit = (text, at, snd, opt) => { EO.sfx(text, at, opt); EO.snd(snd); EO.buzz(14); };
  EO.soundOn = () => A.on;

  // ---------- sound toggle in the masthead ----------
  const sb = $('#snd');
  const paintSnd = () => {
    if (!sb) return;
    sb.setAttribute('aria-pressed', A.on);
    sb.querySelector('span').textContent = A.on ? 'Sound on' : 'Sound off';
    sb.querySelector('.w').style.opacity = A.on ? 1 : 0.2;
  };
  if (sb) sb.addEventListener('click', () => {
    A.on = !A.on;
    EO.sset('sound', A.on);
    paintSnd();
    if (A.on) { EO.audioCtx(); SOUNDS.ding(); EO.sfx('DING!', sb, { size: 28, dy: 40 }); }
  });
  paintSnd();

  // ---------- one-shot effects for buttons, by id ----------
  const MAP = {
    'shot-fire': ['PEW!', 'zap', { c: 'red' }],
    'shot-stop': ['CLICK!', 'snap', { c: 'ink' }],
    'esr-shutter': ['KA-CHUNK!', 'kachunk'],
    'esr-auto': ['WHIRRR!', 'whoosh', { c: 'blue' }],
    'esr-new': ['ZZAP!', 'zap'],
    'fr-peek': ['PEEK!', 'pop', { c: 'blue' }],
    'fr-new': ['THUNK!', 'kachunk'],
    'air-std': ['FWOOSH!', 'whoosh', { c: 'blue' }],
    'air-hill': ['WHOOSH!', 'whoosh', { c: 'blue' }],
    'pc-meas': ['BEEP!', 'beep', { c: 'ink', size: 26 }],
    'pc-all': ['WHIRRR!', 'whoosh'],
    'pc-new': ['CLUNK!', 'kachunk'],
    'sorter-reset': ['SHUFFLE!', 'whoosh', { c: 'blue' }],
    'rx-go': ['GO!', 'pop', { c: 'green' }],
    'vq-go': ['GO!', 'pop', { c: 'green' }],
    'esr-up': ['TIK', 'tick', { c: 'ink', size: 20 }],
    'esr-dn': ['TIK', 'tick', { c: 'ink', size: 20 }]
  };
  EO.addFx = (m) => Object.assign(MAP, m);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a.btn');
    if (!b || b.disabled) return;
    const m = MAP[b.id];
    if (m) EO.hit(m[0], e, m[1], m[2]);
    else if (b.matches('.seg button, .btn, .card, .pyr button') && !b.closest('.ask, #bins, .opts, .trace-pool, .stations, #het-listen')) EO.snd('click');
  }, true);

  // ---------- drag and drop (pointer events; touch friendly) ----------
  EO.drag = (el, opt) => {
    let st = null;
    const hitTest = (x, y) => opt.targets().find((t) => { const r = t.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || el.dataset.drag !== 'on') return;
      st = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.moved && Math.hypot(dx, dy) < 6) return;
      if (!st.moved) { st.moved = true; el.style.transition = 'none'; el.classList.add('dragging'); EO.snd('pop'); }
      el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + clamp(dx / 25, -9, 9).toFixed(1) + 'deg)';
      const over = hitTest(e.clientX, e.clientY);
      opt.targets().forEach((t) => t.classList.toggle('over', t === over));
    });
    const end = (e, cancel) => {
      if (!st) return;
      const moved = st.moved;
      st = null;
      el.classList.remove('dragging');
      opt.targets().forEach((t) => t.classList.remove('over'));
      const over = moved && !cancel ? hitTest(e.clientX, e.clientY) : null;
      el.style.transition = 'transform .28s cubic-bezier(.2,1.5,.4,1)';
      el.style.transform = '';
      if (over) opt.onDrop(over, e);
    };
    el.addEventListener('pointerup', (e) => end(e, false));
    el.addEventListener('pointercancel', (e) => end(e, true));
  };

  // ---------- goal celebration ----------
  const baseDone = EO.done;
  const cheers = ['SHAZAM!', 'KA-POW!', 'WHAM!', 'BOOM!', 'ZOWIE!'];
  EO.done = (id) => {
    const had = !!EO.get('done', {})[id];
    baseDone(id);
    if (had) return;
    const g = document.querySelector('[data-goal="' + id + '"]');
    EO.sfx(cheers[Math.floor(Math.random() * cheers.length)], g, { size: 52, c: 'red', spikes: 16 });
    EO.snd('fanfare');
    EO.buzz([20, 40, 30]);
    const p = $('#prog');
    if (p && p.animate && !EO.reduced()) p.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-3deg)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  };
}
