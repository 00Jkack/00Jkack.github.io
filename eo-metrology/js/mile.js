/* The mile: shot animation, air group index, clock, range simulator, range walk, budget */
{
  const { $, sci, fx, sg } = EO;
  const M = EO.MILE, C = EO.C;
  const ngStd = EO.ngroup(1064, 20, 101325, 50);

  // ---------- step 0: the shot ----------
  const cv = $('#shot-cv');
  let shot = { air: false, t: 0, run: false, t0: 0 };
  const SLOW = 3e5;
  const drawShot = () => {
    const { ctx, W, H } = EO.canvas(cv);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1626');
    g.addColorStop(1, '#05070a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const x0 = 58, x1 = W - 46, y = H * 0.48, gy = H - 34;
    // ground and ruler
    ctx.fillStyle = '#16202c';
    ctx.fillRect(0, gy, W, H - gy);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { const x = x0 + ((x1 - x0) * i) / 10; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + (i % 5 ? 5 : 10)); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.font = 'bold 12px "Comic Neue", "Comic Sans MS", sans-serif';
    ctx.fillText('0', x0 - 3, gy + 24);
    ctx.textAlign = 'right';
    ctx.fillText('1609.344 m', x1 + 30, gy + 24);
    ctx.textAlign = 'left';
    // rangefinder
    ctx.fillStyle = '#c9d2dc';
    ctx.fillRect(14, y - 16, 36, 30);
    ctx.fillStyle = '#7d8996';
    ctx.fillRect(48, y - 10, 10, 18);
    ctx.fillRect(26, y + 14, 6, gy - y - 14);
    // target board
    ctx.fillStyle = '#e8edf2';
    ctx.fillRect(x1 + 4, y - 34, 14, 68);
    ctx.fillStyle = '#7d8996';
    ctx.fillRect(x1 + 9, y + 34, 4, gy - y - 34);
    // beam path
    ctx.strokeStyle = 'rgba(110,170,255,.18)';
    ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(x0, y - 6); ctx.lineTo(x1, y - 6); ctx.moveTo(x1, y + 6); ctx.lineTo(x0, y + 6); ctx.stroke();
    ctx.setLineDash([]);
    // pulse
    const T = (2 * M * (shot.air ? ngStd : 1)) / C;
    if (shot.t > 0 && shot.t < T) {
      const half = T / 2;
      const out = shot.t < half;
      const frac = out ? shot.t / half : 1 - (shot.t - half) / half;
      const px = x0 + (x1 - x0) * frac;
      const py = out ? y - 6 : y + 6;
      const gl = ctx.createRadialGradient(px, py, 0, px, py, 18);
      gl.addColorStop(0, 'rgba(150,200,255,1)');
      gl.addColorStop(1, 'rgba(150,200,255,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(px - 18, py - 18, 36, 36);
      ctx.fillStyle = '#fff';
      ctx.fillRect(px - 7, py - 1.5, 14, 3);
    }
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.font = 'bold 13px "Comic Neue", "Comic Sans MS", sans-serif';
    ctx.fillText(shot.air ? 'Air, n_g = ' + ngStd.toFixed(6) + ' at 1064 nm' : 'Vacuum', 12, 20);
    ctx.textAlign = 'right';
    ctx.fillText('Slowed about 300,000 times', W - 10, 20);
    ctx.textAlign = 'left';
  };
  const showShot = () => {
    const T = (2 * M * (shot.air ? ngStd : 1)) / C;
    $('#shot-t').textContent = (Math.min(shot.t, T) * 1e6).toFixed(4) + ' µs';
    if (shot.t >= T) {
      const naive = (C * T) / 2;
      $('#shot-r').textContent = naive.toFixed(3) + ' m' + (shot.air ? ' (' + sg(naive - M, 3) + ' m)' : '');
    }
  };
  // hand-timing challenge: press Stop when the pulse is back
  const stopBtn = $('#shot-stop');
  const GRACE = 2.2 / SLOW; // 2.2 s of wall time to be late
  const rtt = () => (2 * M * (shot.air ? ngStd : 1)) / C;
  const finish = () => {
    shot.run = false;
    stopBtn.disabled = true;
    const T = rtt();
    shot.t = T;
    drawShot();
    showShot();
    if (shot.user == null) { $('#shot-msg').textContent = 'The pulse came back and you never pressed Stop. Fire again and try to catch it.'; return; }
    const hand = (C * shot.user) / (2 * (shot.air ? ngStd : 1));
    const err = hand - M;
    const wall = (shot.user - T) * SLOW;
    $('#shot-hand').textContent = hand.toFixed(1) + ' m';
    $('#shot-herr').textContent = sg(err, 1) + ' m';
    $('#shot-msg').innerHTML = 'You were <b>' + Math.abs(wall * 1000).toFixed(0) + ' ms ' + (wall < 0 ? 'early' : 'late') + '</b> in slow motion, which is <b>' + Math.abs(err).toFixed(1) + ' m</b> at a mile. A time-interval counter resolves about 50 ps: under a centimetre.';
    EO.hit(Math.abs(err) < 15 ? 'WHOA!' : Math.abs(err) < 60 ? 'CLOSE!' : 'WAY OFF!', stopBtn, Math.abs(err) < 15 ? 'ding' : 'bonk', { c: Math.abs(err) < 15 ? 'green' : 'red', dy: -40 });
  };
  const tick = (now) => {
    if (!shot.run) return;
    const T = rtt();
    shot.t = (now - shot.t0) / 1000 / SLOW;
    if (shot.t >= T && !shot.pinged) {
      shot.pinged = true;
      const r = cv.getBoundingClientRect();
      EO.hit('PING!', { x: r.left + 70, y: r.top + r.height * 0.4 }, 'ping', { c: 'blue' });
    }
    if (shot.t >= T && (shot.user != null || shot.t >= T + GRACE)) { finish(); return; }
    drawShot();
    showShot();
    requestAnimationFrame(tick);
  };
  $('#shot-fire').addEventListener('click', () => {
    $('#shot-r').textContent = '–';
    $('#shot-hand').textContent = '–';
    $('#shot-herr').textContent = '–';
    shot.user = null;
    shot.pinged = false;
    if (EO.reduced()) { shot.t = rtt(); drawShot(); showShot(); $('#shot-msg').textContent = 'Reduced motion is on, so the pulse jumps straight to the end and the stopwatch game is off.'; return; }
    $('#shot-msg').textContent = 'Pulse away. Press Stop when it is back at the rangefinder.';
    stopBtn.disabled = false;
    shot.run = true;
    shot.t0 = performance.now();
    requestAnimationFrame(tick);
  });
  stopBtn.addEventListener('click', () => {
    if (!shot.run || shot.user != null) return;
    shot.user = (performance.now() - shot.t0) / 1000 / SLOW;
    stopBtn.disabled = true;
    if (shot.user >= rtt()) finish();
  });
  EO.seg($('#shot-air'), (v) => { shot.air = v === '1'; shot.run = false; shot.t = 0; stopBtn.disabled = true; $('#shot-t').textContent = '0.0000 µs'; $('#shot-r').textContent = '–'; drawShot(); });
  const roShot = new ResizeObserver(drawShot);
  roShot.observe(cv);

  // ---------- step 1: air group index ----------
  const ma = { lam: 1064, t: 20, p: 1013, rh: 50 };
  const updMa = () => {
    const ng = EO.ngroup(ma.lam, ma.t, ma.p * 100, ma.rh);
    const ng10 = EO.ngroup(ma.lam, ma.t + 10, ma.p * 100, ma.rh);
    $('#mair-ng').textContent = ng.toFixed(7);
    $('#mair-t2').textContent = ((2 * M * ng) / C * 1e6).toFixed(4) + ' µs';
    $('#mair-err').textContent = (M * (ng - 1)).toFixed(3) + ' m';
    $('#mair-d10').textContent = (M * Math.abs(ng - ng10) * 100).toFixed(2) + ' cm';
  };
  EO.range('mair-t', (v) => v.toFixed(1) + ' °C', (v) => { ma.t = v; updMa(); })();
  EO.range('mair-p', (v) => v.toFixed(0) + ' hPa', (v) => { ma.p = v; updMa(); })();
  EO.range('mair-rh', (v) => v.toFixed(0) + ' %', (v) => { ma.rh = v; updMa(); })();
  EO.seg($('#mair-lam'), (v) => { ma.lam = +v; updMa(); });

  // ---------- step 2: clock ----------
  const updClk = (e) => {
    const err = 10 ** e;
    const items = [
      ['Your timebase', M * err, 'var(--blue)'],
      ['1 ns of trigger timing', 0.1499, 'var(--ink)'],
      ['Air ignored entirely', M * (ngStd - 1), 'var(--mut)'],
      ['Cesium standard, 10⁻¹³', M * 1e-13, 'var(--mut)']
    ];
    const lo = -9, hi = 1;
    $('#clk-bars').innerHTML = items.map((b) => {
      const w = EO.clamp(((Math.log10(b[1]) - lo) / (hi - lo)) * 100, 0.8, 100);
      return '<div class="hb"><span>' + b[0] + '</span><span class="tr"><i style="width:' + w + '%;background:' + b[2] + '"></i></span><span class="vv">' + (b[1] < 1e-9 ? fx(b[1] * 1e12, 2) + ' pm' : EO.len(b[1], 2)) + '</span></div>';
    }).join('');
  };
  const rClk = EO.range('clk-e', (v) => sci(10 ** v, 1), updClk);
  rClk();
  EO.seg($('#clk-pre'), (v) => { rClk.el.value = v; rClk(); });

  // ---------- step 3: range simulator ----------
  const sim = { r: 1609, off: 23.4, forget: false };
  const simHost = $('#sim-fig');
  const simSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  simHost.appendChild(simSvg);
  const drawSim = () => {
    const W = simHost.clientWidth, H = simHost.clientHeight;
    if (!W) return;
    const tau = (2 * sim.r * ngStd) / C;
    const prog = sim.forget ? tau : tau - sim.off * 1e-9;
    const bw = W * 0.27, bh = 46;
    const box = (x, y, t1, t2, hl) => '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="6" style="fill:' + (hl ? 'color-mix(in oklab,var(--blue) 18%,var(--bg))' : 'var(--pan)') + ';stroke:' + (hl ? 'var(--blue)' : 'var(--rule)') + '"/>' +
      '<text x="' + (x + bw / 2) + '" y="' + (y + (t2 ? 19 : 28)) + '" text-anchor="middle" style="fill:var(--ink);font-weight:500">' + t1 + '</text>' + (t2 ? '<text x="' + (x + bw / 2) + '" y="' + (y + 36) + '" text-anchor="middle" style="font-family:var(--mono);font-size:12px">' + t2 + '</text>' : '');
    const ax = W * 0.03, bx = (W - bw) / 2, cx = W - bw - W * 0.03, y1 = 14, y2 = H - bh - 14;
    const arr = (x1, y1_, x2, y2_, lab, above) => '<line x1="' + x1 + '" y1="' + y1_ + '" x2="' + x2 + '" y2="' + y2_ + '" style="stroke:var(--blue);stroke-width:2" marker-end="url(#ah)"/>' + (lab ? '<text x="' + ((x1 + x2) / 2) + '" y="' + ((y1_ + y2_) / 2 + (above ? -7 : 16)) + '" text-anchor="middle" class="lab">' + lab + '</text>' : '');
    let s = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" style="fill:var(--blue)"/></marker></defs>';
    s += box(ax, y1, 'Rangefinder', 'unit under test');
    s += box(cx, y1, 'Collimator', 'pickoff');
    s += box(cx, y2, 'Start detector', '');
    s += box(bx, y2, 'Delay', (prog * 1e6).toFixed(5) + ' µs', true);
    s += box(ax, y2, 'Return source', 'attenuated');
    s += arr(ax + bw + 4, y1 + bh / 2, cx - 4, y1 + bh / 2, 'outgoing pulse', true);
    s += arr(cx + bw / 2, y1 + bh + 3, cx + bw / 2, y2 - 3, '');
    s += arr(cx - 4, y2 + bh / 2, bx + bw + 4, y2 + bh / 2, '');
    s += arr(bx - 4, y2 + bh / 2, ax + bw + 4, y2 + bh / 2, '');
    s += arr(ax + bw / 2, y2 - 3, ax + bw / 2, y1 + bh + 3, '');
    s += '<text x="' + (ax + bw / 2 + 8) + '" y="' + ((y1 + bh + y2) / 2 + 4) + '" class="lab">return</text>';
    simSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    simSvg.innerHTML = s;
    const seen = prog + sim.off * 1e-9;
    const read = (C * seen) / (2 * ngStd);
    $('#sim-rt').textContent = (tau * 1e6).toFixed(5) + ' µs';
    $('#sim-d').textContent = (prog * 1e6).toFixed(5) + ' µs';
    $('#sim-read').textContent = read.toFixed(2) + ' m';
    $('#sim-err').innerHTML = '<span class="' + (Math.abs(read - sim.r) < 0.05 ? 'pass' : 'fail') + '">' + sg(read - sim.r, 2) + ' m</span>';
  };
  EO.range('sim-r', (v) => v.toFixed(0) + ' m', (v) => { sim.r = v; drawSim(); })();
  EO.range('sim-off', (v) => v.toFixed(1) + ' ns', (v) => { sim.off = v; drawSim(); })();
  $('#sim-forget').addEventListener('click', (e) => {
    sim.forget = !sim.forget;
    e.currentTarget.setAttribute('aria-pressed', sim.forget);
    drawSim();
    EO.hit(sim.forget ? 'OOPS! +' + ((C * sim.off * 1e-9) / (2 * ngStd)).toFixed(1) + ' m' : 'PHEW!', e, sim.forget ? 'womp' : 'ding', { c: sim.forget ? 'red' : 'green', size: 28 });
  });
  const roSim = new ResizeObserver(drawSim);
  roSim.observe(simHost);

  // ---------- step 4: range walk ----------
  const wk = { mode: 'le', db: 18, th: 0.1 };
  const SIG = 3, A0 = 0.6, CF = 0.5;
  const cross = (A, th, mode) => (mode === 'cfd' ? -SIG * Math.sqrt(2 * Math.log(1 / CF)) : A > th ? -SIG * Math.sqrt(2 * Math.log(A / th)) : NaN);
  const shift = (db, mode) => cross(A0 * 10 ** (db / 20), wk.th, mode) - cross(A0, wk.th, mode); // ns
  const pulse = (A) => { const p = []; for (let t = -14; t <= 8; t += 0.1) p.push([t, A * Math.exp(-(t * t) / (2 * SIG * SIG))]); return p; };
  const walkPlot = EO.plot($('#walk-fig'), () => {
    const A = A0 * 10 ** (wk.db / 20);
    const tc = cross(A, wk.th, wk.mode), tw = cross(A0, wk.th, wk.mode);
    const trig = wk.mode === 'cfd' ? CF * A : wk.th;
    const trigW = wk.mode === 'cfd' ? CF * A0 : wk.th;
    return {
      x: { min: -14, max: 8, label: 'Time from pulse centre (ns)' },
      y: { min: 0, max: A * 1.12, fmt: (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(1)) },
      series: [
        { pts: pulse(A0), cls: 's-mut', dash: true, label: 'Weakest return' },
        { pts: pulse(A), cls: 's-blue', label: 'This return' }
      ],
      hlines: [{ y: trig, cls: 's-ink dash', label: wk.mode === 'cfd' ? 'Trigger: 50 % of this peak' : 'Threshold ' + wk.th.toFixed(2) + ' V', right: true }],
      points: [{ x: tc, y: trig, cls: 'f-blue', r: 6 }, { x: tw, y: trigW, cls: 'f-mut', r: 5 }],
      tipX: (x) => x.toFixed(1) + ' ns', tipY: (y) => y.toFixed(3) + ' V', ml: 40
    };
  });
  const curvePlot = EO.plot($('#walk-curve'), () => {
    const le = [], cf = [];
    for (let d = 0; d <= 30; d += 0.5) { le.push([d, ((C * shift(d, 'le') * 1e-9) / 2) * 100]); cf.push([d, 0]); }
    const cur = ((C * shift(wk.db, wk.mode) * 1e-9) / 2) * 100;
    const mn = Math.min(-5, ...le.map((p) => p[1]).filter(isFinite));
    return {
      x: { min: 0, max: 30, label: 'Return strength above weakest (dB)' },
      y: { min: mn * 1.1, max: 5, fmt: (v) => v.toFixed(0) },
      series: [{ pts: le, cls: 's-blue', label: 'Leading edge' }, { pts: cf, cls: 's-ink', label: 'Constant fraction' }],
      points: [{ x: wk.db, y: cur, cls: wk.mode === 'cfd' ? 'f-ink' : 'f-blue', r: 6 }],
      labels: [{ x: 0.5, y: mn * 1.1, dy: -8, text: 'Range error, cm (reads short)' }],
      tipX: (x) => x.toFixed(1) + ' dB', tipY: (y) => y.toFixed(1) + ' cm', ml: 44
    };
  });
  const updWalk = () => {
    const dt = shift(wk.db, wk.mode);
    $('#walk-dt').textContent = isFinite(dt) ? (Math.abs(dt) < 1 ? sg(dt * 1000, 0) + ' ps' : sg(dt, 2) + ' ns') : '–';
    $('#walk-dr').textContent = isFinite(dt) ? sg((C * dt * 1e-9) / 2 * 100, 1) + ' cm' : '–';
    walkPlot.draw();
    curvePlot.draw();
    if (wk.mode === 'cfd') EO.done('walk');
  };
  EO.range('walk-db', (v) => '+' + v.toFixed(1) + ' dB', (v) => { wk.db = v; updWalk(); })();
  EO.range('walk-th', (v) => v.toFixed(2) + ' V', (v) => { wk.th = v; updWalk(); })();
  EO.seg($('#walk-mode'), (v, b) => {
    wk.mode = v;
    updWalk();
    EO.hit(v === 'cfd' ? 'SNAP! NO WALK!' : 'KRAK!', b, v === 'cfd' ? 'snap' : 'bonk', { c: v === 'cfd' ? 'green' : 'blue', size: 28 });
  });

  // ---------- step 5: mile budget ----------
  let simMode = 'dig';
  const mm = (ps) => ((C * ps * 1e-12) / 2) * 1000; // ps of round-trip timing to mm of range
  const bud = EO.budget($('#bud-mile'), {
    id: 'bm', unit: 'mm',
    extra: '<div class="row"><span class="small mut">Simulator:</span><div class="seg" id="bm-mode"><button data-v="dig" aria-pressed="true">Digital delay</button><button data-v="fib">Passive fiber line</button></div></div>',
    ctx: () => ({ mode: simMode }),
    fmt: (v) => (v < 0.01 ? sci(v, 1) : v < 10 ? v.toFixed(2) : v.toFixed(0)),
    rows: [
      { id: 'tb', n: 'Timebase', note: 'rubidium, GPS-disciplined', lin: true, min: -13, max: -5, step: 0.5, val: -11, f: (v) => sci(10 ** v, 1), c: (v) => 10 ** v * M * 1000 },
      { id: 'tic', n: 'Counter resolution', note: 'time-interval counter, rms', min: 5, max: 500, step: 5, val: 50, f: (v) => v + ' ps', c: (v) => mm(v) },
      { id: 'jit', n: 'Delay jitter', note: 'digital generator, rms', min: 5, max: 300, step: 5, val: 50, f: (v) => v + ' ps', c: (v, x) => (x.mode === 'dig' ? mm(v) : 0), off: (x) => x.mode !== 'dig' },
      { id: 'fib', n: 'Fiber thermal drift', note: 'about 75 ps per °C on 2.2 km', min: 0, max: 5, step: 0.1, val: 1, f: (v) => v.toFixed(1) + ' °C', c: (v, x) => (x.mode === 'fib' ? mm(75 * v) : 0), off: (x) => x.mode !== 'fib' },
      { id: 'zero', n: 'Zero-offset calibration', note: 'cables, detector, electronics', min: 10, max: 500, step: 10, val: 100, f: (v) => v + ' ps', c: (v) => mm(v) },
      { id: 'walk', n: 'Range walk', note: 'half-width over return levels, rectangular', min: 0, max: 5, step: 0.1, val: 1.5, f: (v) => v.toFixed(1) + ' ns', c: (v) => mm((v * 1000) / Math.sqrt(3)) },
      { id: 'air', n: 'Air temperature for n_g', note: '0.93 ppm per °C', min: 0.5, max: 20, step: 0.5, val: 5, f: (v) => v.toFixed(1) + ' °C', c: (v) => 0.93e-6 * v * M * 1000 },
      { id: 'res', n: 'Display resolution', note: 'unit under test, rectangular', min: 0.1, max: 5, step: 0.1, val: 0.1, f: (v) => v.toFixed(1) + ' m', c: (v) => (v * 1000) / Math.sqrt(12) }
    ],
    summary: (uc, cs, di, row) => '<div class="read"><div class="k">Combined u<sub>c</sub></div><div class="v">' + (uc / 10).toFixed(1) + ' cm</div></div>' +
      '<div class="read hlb big"><div class="k">Expanded U, k = 2</div><div class="v">' + (uc / 5).toFixed(1) + ' cm</div></div>' +
      '<div class="read"><div class="k">Relative to a mile</div><div class="v">' + sci((2 * uc) / (M * 1000), 1) + '</div></div>' +
      '<div class="read"><div class="k">Dominant term</div><div class="v" style="font-size:15px">' + row.n + '</div></div>'
  });
  EO.seg($('#bm-mode'), (v) => { simMode = v; bud.update(); });

  EO.onTheme(() => { drawShot(); drawSim(); walkPlot.draw(); curvePlot.draw(); });
}
