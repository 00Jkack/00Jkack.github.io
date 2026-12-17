/* Stats lab, part 1: two new cast members, the cases, the bean machine, the dice tower, the shooting gallery,
   the shape shooter with its matching game, and the lever lab. */
(function () {
  'use strict';
  const { $, $$ } = EO;
  const st = EO.st;
  const INK = '#111014';
  const g4 = (v) => (isFinite(v) ? (+v.toPrecision(4)).toString().replace('-', '−') : '–');

  // ---------- cast: a die and a clipboard ----------
  const eyes = (x, y, s, mood) => {
    const r = mood === 'shock' ? 2.2 : 3.4;
    const lid = mood === 'smug' ? '<path d="M-16,-6 h14 M2,-6 h14" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' : '';
    const brow = mood === 'worry' ? '<path d="M-15,-13 l11,4 M15,-13 l-11,4" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' :
      mood === 'shock' ? '<path d="M-15,-15 q6,-5 11,-1 M15,-15 q-6,-5 -11,-1" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' : '';
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><ellipse cx="-9" cy="0" rx="7" ry="8.5" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="9" cy="0" rx="7" ry="8.5" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="-9" cy="1.5" r="' + r + '" fill="' + INK + '"/><circle cx="9" cy="1.5" r="' + r + '" fill="' + INK + '"/>' + lid + brow + '</g>';
  };
  const mouth = (x, y, s, mood) => {
    if (mood === 'shock') return '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + 6 * s + '" ry="' + 8 * s + '" fill="' + INK + '"/>';
    const d = { smug: 'M-10,0 q12,8 20,-5', worry: 'M-11,4 q5,-6 11,0 t11,0', happy: 'M-11,-2 q11,13 22,0', angry: 'M-10,4 q10,-8 20,0' }[mood] || 'M-9,0 q9,7 18,0';
    return '<path transform="translate(' + x + ',' + y + ') scale(' + s + ')" d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>';
  };
  if (EO.cast) {
    EO.cast.die = (m) => '<rect x="22" y="16" width="116" height="116" rx="22" fill="#fff" stroke="' + INK + '" stroke-width="3.4"/>' +
      [[44, 38], [116, 38], [44, 110], [116, 110]].map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="#d8172f"/>').join('') + eyes(80, 66, 1, m) + mouth(80, 96, 1, m);
    EO.cast.clip = (m) => '<rect x="28" y="14" width="104" height="128" rx="10" fill="#b7793a" stroke="' + INK + '" stroke-width="3.2"/><rect x="38" y="30" width="84" height="104" rx="4" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<rect x="60" y="6" width="40" height="18" rx="5" fill="#c9cfd6" stroke="' + INK + '" stroke-width="3"/><path d="M48 112h64M48 122h40" stroke="#9aa3ad" stroke-width="3" stroke-linecap="round"/>' + eyes(80, 62, 0.95, m) + mouth(80, 90, 0.95, m);
  }

  // ---------- the cases ----------
  EO.strips([
    { key: 'mean', el: '#strip-mean',
      panels: [
        { cap: 'A logger records 100 readings, one per second.', who: 'meter', mood: 'smug', disp: '10.000 012', say: 'The mean of 100 readings! Divide s by √100 and my uncertainty is ten times smaller.', fx: 'WHIRR!' },
        { cap: 'Next day, same setup.', who: 'meter', mood: 'shock', disp: '10.000 019', say: 'The new mean is 7 µV away, and I claimed ±0.3 µV!', fx: 'WHAT?!' },
        { cap: 'Someone finally plots the readings.', who: 'gremlin', mood: 'smug', say: 'I nudge every reading the same way for a while. They wander together like a herd.', fx: 'SNEAK!' }
      ],
      q: 'Who shrank the uncertainty too far?',
      opts: [['The display resolution', 'NOPE! One digit step cannot explain a 7 µV jump.'], ['Readings treated as independent when they lean on each other', ''], ['The calibration certificate', 'NOPE! The certificate did not change between the two days.'], ['Plain bad luck', 'NOPE! A miss of twenty standard uncertainties never happens by luck.']],
      right: 1,
      win: 'BUSTED! s/√n assumes every reading is a fresh, independent draw. Readings that lean on each other carry far less information: these hundred were worth only a handful. Check the lag-1 autocorrelation and spread readings across days.' },
    { key: 'dip', el: '#strip-dip',
      panels: [
        { cap: 'Twenty days of check-standard data, three operators.', who: 'clock', mood: 'happy', say: 'My scatter already includes the operators, the days and the room temperature.', fx: 'TICK TOCK!' },
        { cap: 'The budget writer adds lines anyway.', who: 'clip', mood: 'smug', say: 'Operator ±0.5, temperature ±0.4, day-to-day ±0.6… more lines, more safety!', fx: 'SCRIBBLE!' },
        { cap: 'The auditor reads the total.', who: 'meter', mood: 'shock', disp: 'U = 3.1 µV', say: 'That is triple the lab next door, and our gear is better!', fx: 'GASP!' }
      ],
      q: 'What inflated the budget?',
      opts: [['The check-standard data', 'NOPE! Long-term data is the best evidence in the file.'], ['Counting effects the data had already captured', ''], ['Using k = 2', 'NOPE! k is fine; the problem is inside u_c.'], ['Root-sum-square', 'NOPE! RSS is right for independent effects.']],
      right: 1,
      win: 'BUSTED! Operators, days and temperature all changed while the data was taken, so they are already in its scatter. Adding them again counts them twice. Add only what never changed during the data, like the reference standard\'s own error.' }
  ], 'case');

  // ---------- the bean machine ----------
  (() => {
    const cv = $('#galton-cv');
    if (!cv) return;
    const stat = $('#galton-stat');
    const ROWS = 12, NB = ROWS + 1;
    const counts = new Array(NB).fill(0);
    let balls = [], queue = 0, total = 0, raf = 0, lastSpawn = 0, lastTick = 0, started = false;
    const ease = (f) => (f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f));
    const geom = () => {
      const { ctx, W, H } = EO.canvas(cv);
      const top = 22, binH = Math.max(90, H * 0.34);
      const dy = (H - top - binH - 10) / ROWS;
      const dx = Math.min((W - 30) / (NB + 1), dy * 1.55);
      return { ctx, W, H, top, dy, dx, binTop: H - binH, x0: W / 2 };
    };
    const path = () => Array.from({ length: ROWS }, () => (Math.random() < 0.5 ? 0 : 1));
    const land = (p) => { counts[p.reduce((a, b) => a + b, 0)]++; total++; };
    const pos = (b, g) => {
      const row = Math.min(ROWS, Math.floor(b.t)), f = b.t - row;
      let k = 0;
      for (let i = 0; i < row; i++) k += b.path[i];
      let x = (k - row / 2) * g.dx, y = g.top + row * g.dy;
      if (row < ROWS) { x += (b.path[row] ? 0.5 : -0.5) * g.dx * ease(f); y += f * g.dy - Math.sin(Math.PI * f) * g.dy * 0.38; }
      else y = g.top + ROWS * g.dy + f * (g.binTop - g.top - ROWS * g.dy + 30);
      return { x: g.x0 + x, y };
    };
    const draw = () => {
      const g = geom(), { ctx, W, H } = g;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#1a1030';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffd24a';
      for (let r = 0; r < ROWS; r++) for (let j = 0; j <= r; j++) { ctx.beginPath(); ctx.arc(g.x0 + (j - r / 2) * g.dx, g.top + r * g.dy + 7, 3.2, 0, 7); ctx.fill(); }
      const mx = Math.max(8, ...counts), bh = H - g.binTop - 8, bw = g.dx - 4;
      ctx.strokeStyle = 'rgba(255,233,168,.35)';
      ctx.lineWidth = 2;
      for (let k = 0; k <= NB; k++) { const x = g.x0 + (k - ROWS / 2 - 0.5) * g.dx; ctx.beginPath(); ctx.moveTo(x, g.binTop); ctx.lineTo(x, H); ctx.stroke(); }
      ctx.fillStyle = '#ff5d6e';
      counts.forEach((c, k) => {
        const h = (c / mx) * bh, x = g.x0 + (k - ROWS / 2) * g.dx - bw / 2;
        if (h > 0.5) { const r = Math.min(4, h, bw / 2); ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, H - h + r); ctx.quadraticCurveTo(x, H - h, x + r, H - h); ctx.lineTo(x + bw - r, H - h); ctx.quadraticCurveTo(x + bw, H - h, x + bw, H - h + r); ctx.lineTo(x + bw, H); ctx.fill(); }
      });
      if (total > 0) { // binomial(12, 1/2) is close to normal with mean 6 and variance 3
        ctx.strokeStyle = '#7fe0c9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const kx = -0.6 + (i / 120) * (ROWS + 1.2), y = (total * st.npdf((kx - 6) / Math.sqrt(3))) / Math.sqrt(3);
          const px = g.x0 + (kx - ROWS / 2) * g.dx, py = H - (y / mx) * bh;
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#ffe9a8';
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      balls.forEach((b) => { const p = pos(b, g); ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, 7); ctx.fill(); ctx.stroke(); });
      if (total) {
        let m = 0, v = 0;
        counts.forEach((c, k) => (m += c * k));
        m /= total;
        counts.forEach((c, k) => (v += c * (k - m) ** 2));
        const s = total > 1 ? Math.sqrt(v / (total - 1)) : 0;
        stat.textContent = total + ' balls · mean ' + m.toFixed(2) + ' · s ' + s.toFixed(2) + ' (theory 6 and 1.73)';
      } else stat.textContent = '';
    };
    const tick = (now) => {
      if (queue > 0 && now - lastSpawn > 38) { balls.push({ path: path(), t: 0, v: 6.5 + Math.random() * 2 }); queue--; lastSpawn = now; }
      const dt = Math.min(0.05, (now - (tick.last || now)) / 1000);
      tick.last = now;
      balls.forEach((b) => (b.t += b.v * dt));
      const done = balls.filter((b) => b.t >= ROWS + 1);
      done.forEach((b) => land(b.path));
      balls = balls.filter((b) => b.t < ROWS + 1);
      if (balls.length && now - lastTick > 110) { EO.snd('tick'); lastTick = now; }
      draw();
      if (balls.length || queue > 0) raf = requestAnimationFrame(tick); else { raf = 0; tick.last = 0; }
    };
    const drop = (n) => {
      if (EO.reduced()) { for (let i = 0; i < n; i++) land(path()); draw(); return; }
      queue += n;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    cv.addEventListener('click', (e) => { drop(40); EO.hit(['PLINK!', 'PLONK!', 'CLACKETY!'][total % 3], e, 'pop', { c: 'red' }); });
    new ResizeObserver(draw).observe(cv);
    EO.visible(cv, (on) => { if (on && !started) { started = true; drop(70); } });
    draw();
  })();

  // ---------- dice tower ----------
  (() => {
    const host = $('#dice-fig');
    if (!host) return;
    let n = 1, rolls = [];
    const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    const theory = () => ({ mu: 3.5 * n, sd: Math.sqrt((35 * n) / 12) });
    const plot = EO.chart(host, () => {
      const lo = n - 0.5, hi = 6 * n + 0.5, cnt = new Array(5 * n + 1).fill(0);
      rolls.forEach((v) => cnt[v - n]++);
      const N = rolls.length, { mu, sd } = theory();
      const curve = [];
      for (let i = 0; i <= 240; i++) { const x = lo + ((hi - lo) * i) / 240; curve.push([x, (N * st.npdf((x - mu) / sd)) / sd]); }
      const ymax = Math.max(5, ...cnt, N ? (N * st.npdf(0)) / sd : 0) * 1.12;
      return { title: 'Histogram of the totals of ' + n + ' dice, with the normal curve', x: { min: lo, max: hi, label: 'Total of ' + n + (n > 1 ? ' dice' : ' die'), fmt: (v) => String(Math.round(v)) }, y: { min: 0, max: ymax, fmt: (v) => String(Math.round(v)) },
        bars: cnt.map((c, i) => ({ x0: n + i - 0.5, x1: n + i + 0.5, y: c, cls: 'c1', tip: 'Total ' + (n + i) + '<br><b>' + c + '</b> rolls' })),
        lines: N ? [{ pts: curve, cls: 'c2', label: 'Normal curve' }] : [] };
    });
    const upd = () => {
      const N = rolls.length, { mu, sd } = theory();
      $('#dice-rolls').textContent = N.toLocaleString('en-US');
      $('#dice-mean').textContent = N ? st.mean(rolls).toFixed(2) + ' (' + mu.toFixed(1) + ')' : '– (' + mu.toFixed(1) + ')';
      $('#dice-sd').textContent = N > 1 ? st.sd(rolls).toFixed(2) + ' (' + sd.toFixed(2) + ')' : '– (' + sd.toFixed(2) + ')';
      plot.draw();
    };
    const roll = (times) => {
      let last = null;
      for (let t = 0; t < times; t++) { let s = 0; last = []; for (let i = 0; i < n; i++) { const f = 1 + Math.floor(Math.random() * 6); s += f; last.push(f); } rolls.push(s); }
      if (rolls.length > 50000) rolls = rolls.slice(-50000);
      const msg = $('#dice-msg');
      if (n === 12 && rolls.length >= 1000) {
        msg.textContent = 'A bell, built from flat dice. That is the central limit theorem: add enough independent pushes and the total is normal.';
        if (!EO.get('done', {}).clt) { EO.done('clt'); EO.hit('BELL!', host, 'fanfare', { size: 46, c: 'green' }); }
      } else if (times === 1) msg.textContent = 'Last roll: ' + last.map((f) => FACES[f - 1]).join(' ') + ' = ' + rolls[rolls.length - 1];
      else msg.textContent = n === 1 ? 'One die: flat. Every face equally likely.' : n === 2 ? 'Two dice: a triangle. Seven has six ways to happen, two has one.' : 'More dice, rounder pile. Try 12 dice and a thousand rolls.';
      upd();
    };
    EO.seg($('#dice-n'), (v) => { n = +v; rolls = []; $('#dice-msg').textContent = ''; upd(); });
    $('#dice-1').addEventListener('click', (e) => { roll(1); EO.hit('CLATTER!', e, 'snap', {}); });
    $('#dice-100').addEventListener('click', (e) => { roll(100); EO.hit('RATTLE!', e, 'whoosh', {}); });
    $('#dice-1000').addEventListener('click', (e) => { roll(1000); EO.hit('AVALANCHE!', e, 'whoosh', { c: 'red' }); });
    $('#dice-reset').addEventListener('click', () => { rolls = []; $('#dice-msg').textContent = ''; upd(); });
    upd();
  })();

  // ---------- shooting gallery ----------
  (() => {
    const host = $('#gal');
    if (!host) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    host.appendChild(svg);
    let shots = [], hist = [], truth = 0, bias = 0, sigma = 3, revealed = false;
    const RANGE = 25;
    const newGun = () => {
      shots = []; hist = []; revealed = false;
      sigma = 2.2 + Math.random() * 2.2;
      truth = (Math.random() * 2 - 1) * 8;
      bias = (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 5);
      if (Math.abs(truth + bias) > 17) bias = -bias;
    };
    const fire = (k) => {
      for (let i = 0; i < k; i++) {
        shots.push({ x: truth + bias + sigma * st.gauss(), y: 0.15 + Math.random() * 0.62 });
        const xs = shots.map((s) => s.x);
        if (xs.length > 1) hist.push([xs.length, st.sd(xs), st.sd(xs) / Math.sqrt(xs.length)]);
      }
    };
    const draw = () => {
      const W = host.clientWidth, H = host.clientHeight;
      if (!W) return;
      const X = (v) => 20 + ((v + RANGE) / (2 * RANGE)) * (W - 40);
      const xs = shots.map((s) => s.x), n = xs.length;
      let s = '';
      for (let v = -RANGE; v <= RANGE; v++) { const big = v % 5 === 0; s += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + (H - (big ? 20 : 12)) + '" y2="' + H + '" stroke="currentColor" stroke-opacity=".45" stroke-width="' + (big ? 2 : 1) + '"/>' + (big && v % 10 === 0 ? '<text x="' + X(v) + '" y="' + (H - 24) + '" text-anchor="middle" font-size="12">' + String(v).replace('-', '−') + '</text>' : ''); }
      if (n > 1) {
        const m = st.mean(xs), sd = st.sd(xs), k = st.tinv2(0.9545, n - 1), um = (k * sd) / Math.sqrt(n);
        s += '<rect class="s1" x="' + X(m - sd) + '" y="0" width="' + (X(m + sd) - X(m - sd)) + '" height="' + (H - 26) + '"/>';
        s += '<rect class="sm" x="' + X(m - um) + '" y="0" width="' + Math.max(2, X(m + um) - X(m - um)) + '" height="' + (H - 26) + '"/>';
        s += '<line class="mean" x1="' + X(m) + '" x2="' + X(m) + '" y1="0" y2="' + (H - 26) + '"/>';
      }
      shots.forEach((p) => { s += '<circle class="hole" cx="' + X(p.x).toFixed(1) + '" cy="' + (p.y * (H - 30)).toFixed(1) + '" r="4.5"/>'; });
      if (revealed) s += '<circle class="bull" cx="' + X(truth) + '" cy="' + (H - 60) / 2 + '" r="16"/><circle class="bull" cx="' + X(truth) + '" cy="' + (H - 60) / 2 + '" r="6"/><text x="' + X(truth) + '" y="' + ((H - 60) / 2 - 22) + '" text-anchor="middle">true value</text>';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = s;
    };
    const chart = EO.chart($('#gal-fig'), () => {
      const N = Math.max(10, shots.length), top = Math.max(1, ...hist.map((h) => h[1])) * 1.2;
      const last = hist[hist.length - 1];
      return { title: 's and s/√n against the number of shots', x: { min: 1, max: N, label: 'Shots n' }, y: { min: 0, max: top, label: 'mm' },
        lines: hist.length > 1 ? [{ pts: hist.map((h) => [h[0], h[1]]), cls: 'c1', label: 's' }, { pts: hist.map((h) => [h[0], h[2]]), cls: 'c3', label: 's/√n' }] : [],
        labels: last && hist.length > 3 ? [{ x: last[0], y: last[1], text: 's', dx: -14, dy: -8 }, { x: last[0], y: last[2], text: 's/√n', dx: -34, dy: -8 }] : [],
        tipX: (v) => 'n = ' + Math.round(v), tipY: (v) => v.toFixed(2) + ' mm' };
    });
    const upd = () => {
      const xs = shots.map((s) => s.x), n = xs.length;
      $('#gal-n').textContent = n;
      $('#gal-mean').textContent = n ? st.mean(xs).toFixed(2) + ' mm' : '–';
      $('#gal-s').textContent = n > 1 ? st.sd(xs).toFixed(2) + ' mm' : '–';
      $('#gal-sem').textContent = n > 1 ? (st.sd(xs) / Math.sqrt(n)).toFixed(2) + ' mm' : '–';
      const msg = $('#gal-msg');
      if (revealed && n > 1) {
        const m = st.mean(xs), um = (st.tinv2(0.9545, n - 1) * st.sd(xs)) / Math.sqrt(n), gap = m - truth;
        msg.innerHTML = 'Your mean is pinned down to ±' + um.toFixed(2) + ' mm, yet it sits <b>' + Math.abs(gap).toFixed(2) + ' mm</b> from the true value. That gap is a <b>systematic error</b>: the scatter cannot see it. Only a reference with a known value can, which is what Type B is for.';
        if (n >= 30 && !EO.get('done', {}).gallery) { EO.done('gallery'); EO.hit('BULLSEYE!', host, 'fanfare', { size: 44, c: 'red' }); }
      } else if (revealed) msg.textContent = 'Fire a few shots first, then compare.';
      else msg.textContent = n < 2 ? 'Fire away. The paper has no bull\'s-eye on it: in a lab you never see the true value.' : n < 30 ? 'The light band (±s) stays put; the dark band (the mean\'s uncertainty) shrinks like 1/√n. Keep firing.' : 'Thirty shots: the mean is pinned down tight. Now reveal where the bull\'s-eye really was.';
      draw();
      chart.draw();
    };
    $('#gal-1').addEventListener('click', (e) => { fire(1); EO.hit('BANG!', e, 'snap', {}); upd(); });
    $('#gal-10').addEventListener('click', (e) => { fire(10); EO.hit('RAT-A-TAT!', e, 'kachunk', { c: 'red' }); upd(); });
    host.addEventListener('click', (e) => { fire(1); EO.hit('BANG!', e, 'snap', {}); upd(); });
    $('#gal-reveal').addEventListener('click', (e) => { revealed = true; EO.hit('TA-DA!', e, 'ding', { c: 'green' }); upd(); });
    $('#gal-new').addEventListener('click', (e) => { newGun(); EO.hit('KA-CHUNK!', e, 'kachunk', {}); upd(); });
    new ResizeObserver(draw).observe(host);
    newGun();
    upd();
  })();

  // ---------- shape shooter and the matching game ----------
  (() => {
    const host = $('#sh-fig');
    if (!host) return;
    let kind = 'rect', draws = [];
    const PDF = {
      rect: (x) => (Math.abs(x) <= 1 ? 0.5 : 0),
      tri: (x) => Math.max(0, 1 - Math.abs(x)),
      ushape: (x) => (Math.abs(x) < 0.999 ? 1 / (Math.PI * Math.sqrt(1 - x * x)) : NaN),
      norm: (x) => st.npdf(x / 0.5) / 0.5
    };
    const sample = () => { draws = Array.from({ length: 4000 }, () => st.DIST[kind].draw(1)); };
    sample();
    const plot = EO.chart(host, () => {
      const lo = -1.6, hi = 1.6, nb = 32, h = st.hist(draws, lo, hi, nb, 'c1', (v) => v.toFixed(1));
      const bars = h.bars.map((b, i) => Object.assign(b, { y: h.cnt[i] / (draws.length * h.w), tip: b.x0.toFixed(1) + ' to ' + b.x1.toFixed(1) + '<br><b>' + h.cnt[i] + '</b> draws' }));
      const sig = 1 / st.DIST[kind].div, pts = [];
      for (let i = 0; i <= 320; i++) { const x = lo + ((hi - lo) * i) / 320; pts.push([x, PDF[kind](x)]); }
      return { title: 'Histogram of draws from the ' + st.DIST[kind].n + ' distribution with its density', x: { min: lo, max: hi, label: 'Error, in units of the half-width a' }, y: { min: 0, max: kind === 'ushape' ? 2 : kind === 'tri' ? 1.15 : 0.95, fmt: (v) => v.toFixed(1) },
        bars, lines: [{ pts, cls: 'c2', label: 'Density' }],
        vlines: [{ x: -sig, cls: 'mut', label: '−σ', left: true }, { x: sig, cls: 'mut', label: '+σ' }] };
    });
    const upd = () => {
      const d = st.DIST[kind].div;
      $('#sh-div').textContent = { rect: '√3 = 1.732', tri: '√6 = 2.449', ushape: '√2 = 1.414', norm: 'k = 2' }[kind];
      $('#sh-sig').textContent = (1 / d).toFixed(3);
      $('#sh-s').textContent = st.sd(draws).toFixed(3);
      plot.draw();
    };
    EO.seg($('#sh-kind'), (v, b) => { kind = v; sample(); upd(); EO.hit({ rect: 'FLAT!', tri: 'POINTY!', ushape: 'BOING!', norm: 'BELL!' }[v], b, 'pop', {}); });
    sample();
    upd();

    const CLAIMS = [
      ['A thermometer spec: ±0.05 °C, nothing else known', 'rect'],
      ['Display resolution: one digit is 0.01 V', 'rect'],
      ['Calibration certificate: U = 0.012 °C at k = 2', 'norm'],
      ['RF mismatch error: ±0.03 dB', 'ushape'],
      ['Room temperature cycling like a sine wave, ±1 °C', 'ushape'],
      ['The difference of two equal ±0.03 rectangular errors', 'tri']
    ];
    const OPTS = [['', 'Choose…'], ['norm', 'Normal: ÷ k'], ['rect', 'Rectangular: ÷ √3'], ['tri', 'Triangular: ÷ √6'], ['ushape', 'U-shaped: ÷ √2']];
    const mh = $('#match');
    mh.innerHTML = CLAIMS.map((c, i) => '<label><span>' + c[0] + '</span><select data-i="' + i + '" aria-label="Shape for: ' + c[0] + '">' + OPTS.map((o) => '<option value="' + o[0] + '">' + o[1] + '</option>').join('') + '</select><span class="mk" aria-hidden="true"></span></label>').join('');
    mh.addEventListener('change', (e) => { const l = e.target.closest('label'); if (l) l.querySelector('.mk').textContent = ''; });
    $('#match-check').addEventListener('click', (e) => {
      let right = 0, empty = 0;
      $$('select', mh).forEach((s) => {
        const ok = s.value === CLAIMS[+s.dataset.i][1], mk = s.parentElement.querySelector('.mk');
        if (!s.value) empty++;
        mk.textContent = s.value ? (ok ? '✓' : '✗') : '';
        mk.className = 'mk ' + (s.value ? (ok ? 'ok' : 'no') : '');
        if (ok) right++;
      });
      const msg = $('#match-msg');
      if (right === CLAIMS.length) {
        msg.textContent = 'All six. Specs and digits are fences (rectangles), certificates are bells, mismatch and cycling pile up at the edges, and a difference of two equal fences is a triangle.';
        EO.done('shapes');
        EO.hit('MATCHED!', e, 'fanfare', { size: 44, c: 'green' });
      } else {
        msg.textContent = right + ' of 6 right' + (empty ? ', ' + empty + ' still blank' : '') + '. Hint: a sine wave spends most of its time near its peaks.';
        EO.hit(right >= 4 ? 'CLOSE!' : 'BONK!', e, 'bonk', { c: 'red' });
      }
    });
  })();

  // ---------- lever lab ----------
  (() => {
    const host = $('#lv-fig');
    if (!host) return;
    const M = {
      sq: { f: (x) => x * x, d: (x) => 2 * x, xr: [-3, 3], x0: [-2.5, 2.5, 0.01, 1], u: [0.05, 1, 0.01, 0.3], xl: 'x', yl: 'y', ok: () => true },
      pw: { f: (v) => (v * v) / 100, d: (v) => (2 * v) / 100, xr: [0, 20], x0: [1, 19, 0.1, 10], u: [0.1, 3, 0.05, 1], xl: 'V (volts), R = 100 Ω', yl: 'P (W)', ok: () => true },
      ri: { f: (i) => 10 / i, d: (i) => -10 / (i * i), xr: [0.2, 2], x0: [0.4, 1.8, 0.01, 1], u: [0.01, 0.12, 0.005, 0.05], xl: 'I (amps), V = 10 V', yl: 'R (Ω)', ok: (i) => i > 0.05 }
    };
    let key = 'sq', mc = { m: 0, s: 0 };
    const xs = $('#lv-x'), us = $('#lv-u');
    const setModel = (k) => {
      key = k;
      const m = M[k];
      [[xs, m.x0], [us, m.u]].forEach(([el, r]) => { el.min = r[0]; el.max = r[1]; el.step = r[2]; el.value = r[3]; });
      upd();
    };
    const monte = () => {
      const m = M[key], x0 = +xs.value, u = +us.value, ys = [];
      for (let i = 0; i < 20000; i++) { const x = x0 + u * st.gauss(); if (m.ok(x)) ys.push(m.f(x)); }
      mc = { m: st.mean(ys), s: st.sd(ys) };
    };
    const plot = EO.chart(host, () => {
      const m = M[key], x0 = +xs.value, u = +us.value, y0 = m.f(x0), c = m.d(x0), u1 = Math.abs(c) * u;
      const pts = [];
      for (let i = 0; i <= 300; i++) { const x = m.xr[0] + ((m.xr[1] - m.xr[0]) * i) / 300; pts.push([x, m.f(x)]); }
      const ys = pts.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), pad = (hi - lo) * 0.08;
      const t0 = Math.max(m.xr[0], x0 - 4 * u), t1 = Math.min(m.xr[1], x0 + 4 * u);
      return { title: 'The model, its tangent and the uncertainty bands', x: { min: m.xr[0], max: m.xr[1], label: m.xl }, y: { min: Math.min(0, lo - pad), max: hi + pad, label: m.yl },
        bands: [{ x0: x0 - u, x1: x0 + u, cls: 'bc1', label: '±u(x)' }],
        lines: [{ pts, cls: 'c1', label: 'Model' }, { pts: [[t0, y0 + c * (t0 - x0)], [t1, y0 + c * (t1 - x0)]], cls: 'c2', dash: true }],
        hlines: [{ y: y0 + u1, cls: 'c2 dash' }, { y: y0 - u1, cls: 'c2 dash' }, { y: mc.m + mc.s, cls: 'c3' }, { y: mc.m - mc.s, cls: 'c3' }],
        dots: [{ x: x0, y: y0, cls: 'ink', r: 5.5, tip: 'x₀ = ' + g4(x0) + '<br>y₀ = <b>' + g4(y0) + '</b>' }] };
    });
    const upd = () => {
      const m = M[key], x0 = +xs.value, u = +us.value, c = m.d(x0), h = Math.max(1e-6, Math.abs(x0) * 1e-6);
      monte();
      const cn = (m.f(x0 + h) - m.f(x0 - h)) / (2 * h), u1 = Math.abs(c) * u;
      xs.closest('.ctl').querySelector('output').textContent = g4(x0);
      us.closest('.ctl').querySelector('output').textContent = g4(u);
      $('#lv-c').textContent = g4(c);
      $('#lv-cn').textContent = g4(cn);
      $('#lv-u1').textContent = g4(u1);
      $('#lv-umc').textContent = g4(mc.s);
      const ratio = mc.s / Math.max(u1, 1e-12), msg = $('#lv-msg');
      if (key === 'sq' && u1 < 0.25 * mc.s) {
        msg.innerHTML = 'First order says u(y) = ' + g4(u1) + '. Monte Carlo says <b>' + g4(mc.s) + '</b>. At the bottom of the bowl the tangent is flat, but the curve still lifts both sides: Var(x²) = 2u⁴, so u(y) ≈ √2·u² = ' + g4(Math.SQRT2 * u * u) + '.';
        if (!EO.get('done', {}).lever) { EO.done('lever'); EO.hit('GOTCHA!', host, 'fanfare', { size: 44, c: 'red' }); }
      } else if (Math.abs(ratio - 1) < 0.05) msg.textContent = 'First order and Monte Carlo agree within ' + Math.abs((ratio - 1) * 100).toFixed(1) + ' %: the tangent is a fine lever here.';
      else msg.textContent = 'They disagree by ' + Math.abs((ratio - 1) * 100).toFixed(0) + ' %: the curve bends across ±u. Shrink u, or trust Monte Carlo.' + (key === 'sq' ? ' Now slide x₀ to the bottom of the bowl.' : '');
      plot.draw();
    };
    [xs, us].forEach((el) => el.addEventListener('input', upd));
    EO.seg($('#lv-model'), (v, b) => { setModel(v); EO.hit('CLICK!', b, 'click', {}); });
    setModel('sq');
  })();
})();
