/* Light to watts (ESR game, quantum detector), infrared (Planck), photometry (V(lambda), NVIS) */
{
  const { $, $$, sci, fx, sg } = EO;

  // =============== electrical-substitution radiometer ===============
  const G = 0.1, TAU = 0.8, SET = 20, ALPHA = 0.99998, R_H = 500;
  const esr = { T: 12, Pe: 1.2, open: false, auto: false, Po: 1, stable: 0, pc: null, po: null, hist: [], acc: 0, t: 0, done: false };
  const newLaser = () => {
    esr.Po = Math.round((0.6 + Math.random() * 0.8) * 1e5) / 1e5;
    esr.pc = null; esr.po = null; esr.stable = 0; esr.done = false;
    $('#esr-pc').textContent = '–';
    $('#esr-po').textContent = '–';
    $('#esr-msg').textContent = 'New laser loaded. Setpoint is 20.000 mK above the heat sink. Hold within ±0.02 mK for 3 s to record a reading.';
  };
  const esrSvg = $('#esr-svg');
  const drawEsrSvg = () => {
    const sh = esr.open;
    esrSvg.innerHTML =
      '<rect x="150" y="12" width="360" height="126" rx="10" style="fill:var(--pan2);stroke:var(--rule)"/>' +
      '<text x="500" y="30" text-anchor="end">Cryostat, heat sink near 4 K</text>' +
      '<rect x="14" y="62" width="46" height="26" rx="4" style="fill:var(--ink)"/><text x="37" y="108" text-anchor="middle">Laser</text>' +
      '<line x1="60" y1="75" x2="' + (sh ? 330 : 112) + '" y2="75" style="stroke:var(--red);stroke-width:4"/>' +
      '<rect x="112" y="' + (sh ? 22 : 56) + '" width="10" height="40" style="fill:var(--mut)"/><text x="117" y="' + (sh ? 16 : 116) + '" text-anchor="middle">Shutter ' + (sh ? 'open' : 'closed') + '</text>' +
      '<line x1="150" y1="64" x2="150" y2="86" style="stroke:var(--blue);stroke-width:3"/>' +
      '<path d="M250,52 L370,52 L370,98 L250,98 L330,75 Z" style="fill:#14171c;stroke:var(--ink)"/>' +
      '<text x="310" y="122" text-anchor="middle">Black absorbing cavity</text>' +
      '<path d="M375,56 q6,6 0,12 q-6,6 0,12 q6,6 0,12" style="fill:none;stroke:var(--ochre);stroke-width:3"/>' +
      '<text x="384" y="50">Heater, V × I</text>' +
      '<circle cx="380" cy="104" r="5" style="fill:var(--blue)"/><text x="391" y="108">Thermometer</text>' +
      '<line x1="392" y1="75" x2="505" y2="75" style="stroke:var(--mut);stroke-width:2;stroke-dasharray:3 3"/><text x="505" y="92" text-anchor="end">weak link to sink</text>';
  };
  const esrCv = $('#esr-cv');
  const drawEsr = () => {
    const { ctx, W, H } = EO.canvas(esrCv);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, W, H);
    const hist = esr.hist;
    const span = 30;
    const tNow = esr.t;
    let lo = SET - 0.1, hi = SET + 0.1;
    hist.forEach((p) => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    const pad = (hi - lo) * 0.12;
    lo -= pad; hi += pad;
    const X = (t) => 46 + ((t - (tNow - span)) / span) * (W - 56);
    const Y = (v) => 10 + (1 - (v - lo) / (hi - lo)) * (H - 30);
    // shutter-open shading
    ctx.fillStyle = 'rgba(255,80,80,.14)';
    for (let i = 1; i < hist.length; i++) if (hist[i][2]) ctx.fillRect(X(hist[i - 1][0]), 10, X(hist[i][0]) - X(hist[i - 1][0]) + 0.5, H - 30);
    // set band
    ctx.fillStyle = 'rgba(120,200,140,.18)';
    ctx.fillRect(46, Y(SET + 0.02), W - 56, Math.max(1, Y(SET - 0.02) - Y(SET + 0.02)));
    ctx.strokeStyle = 'rgba(120,200,140,.9)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(46, Y(SET)); ctx.lineTo(W - 10, Y(SET)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7fb6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    hist.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.font = '12px "IBM Plex Sans", sans-serif';
    ctx.fillText(hi.toFixed(hi - lo < 1 ? 3 : 1) + ' mK', 4, 18);
    ctx.fillText(lo.toFixed(hi - lo < 1 ? 3 : 1) + ' mK', 4, H - 22);
    ctx.fillText('last 30 s', 46, H - 6);
    ctx.textAlign = 'right';
    ctx.fillText('red shading: shutter open', W - 10, H - 6);
    ctx.textAlign = 'left';
  };
  const showEsr = (Tm) => {
    $('#esr-t').textContent = Tm.toFixed(3) + ' mK';
    const I = Math.sqrt((esr.Pe * 1e-3) / R_H);
    $('#esr-vi').textContent = (I * R_H).toFixed(3) + ' V × ' + (I * 1e3).toFixed(3) + ' mA';
  };
  const heat = $('#esr-heat');
  const outHeat = heat.closest('.ctl').querySelector('output');
  const setHeatUI = () => { heat.value = esr.Pe.toFixed(3); outHeat.textContent = esr.Pe.toFixed(3) + ' mW'; };
  const step = (dt) => {
    const Pin = esr.Pe + (esr.open ? ALPHA * esr.Po : 0);
    esr.T += ((Pin / G - esr.T) / TAU) * dt;
    const Tm = esr.T + (Math.random() - 0.5) * 0.006;
    if (esr.auto) { esr.Pe += 0.06 * (SET - esr.T) * dt; esr.Pe = EO.clamp(esr.Pe, 0, 3); setHeatUI(); }
    esr.t += dt;
    esr.acc += dt;
    if (esr.acc > 0.1) { esr.acc = 0; esr.hist.push([esr.t, Tm, esr.open]); while (esr.hist.length && esr.hist[0][0] < esr.t - 31) esr.hist.shift(); }
    if (Math.abs(Tm - SET) < 0.02) esr.stable += dt; else esr.stable = 0;
    if (esr.stable > 3) {
      esr.stable = -1e9; // record once per hold
      if (esr.open) { esr.po = esr.Pe; $('#esr-po').textContent = esr.Pe.toFixed(4) + ' mW'; }
      else { esr.pc = esr.Pe; $('#esr-pc').textContent = esr.Pe.toFixed(4) + ' mW'; }
      if (esr.pc !== null && esr.po !== null) {
        const meas = (esr.pc - esr.po) / ALPHA;
        const err = ((meas - esr.Po) / esr.Po) * 100;
        const ok = Math.abs(err) < 0.5;
        $('#esr-msg').innerHTML = 'Optical power = (P<sub>closed</sub> − P<sub>open</sub>) / absorptance = <b>' + meas.toFixed(4) + ' mW</b>. The hidden laser was ' + esr.Po.toFixed(4) + ' mW: error ' + sg(err, 3) + ' %. ' + (ok ? '<span class="pass">✓ Electrical substitution works.</span>' : '<span class="fail">Hold the setpoint more tightly and try again.</span>');
        if (ok && !esr.done) { esr.done = true; EO.done('esr'); }
      } else {
        $('#esr-msg').textContent = 'Recorded with the shutter ' + (esr.open ? 'open' : 'closed') + '. Now ' + (esr.open ? 'close' : 'open') + ' the shutter and hold the setpoint again.';
      }
    }
    return Tm;
  };
  let esrRun = false, last = 0;
  const loop = (now) => {
    if (!esrRun) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    let Tm = 0;
    const n = Math.ceil(dt / 0.01);
    for (let i = 0; i < n; i++) Tm = step(dt / n);
    showEsr(Tm);
    drawEsr();
    requestAnimationFrame(loop);
  };
  EO.visible(esrCv, (v) => { if (v && !esrRun) { esrRun = true; last = performance.now(); requestAnimationFrame(loop); } else if (!v) esrRun = false; });
  const setAuto = (on) => { esr.auto = on; $('#esr-auto').setAttribute('aria-pressed', on); };
  heat.addEventListener('input', () => { esr.Pe = +heat.value; outHeat.textContent = esr.Pe.toFixed(3) + ' mW'; setAuto(false); esr.stable = 0; });
  $('#esr-up').addEventListener('click', () => { esr.Pe = Math.min(3, Math.round((esr.Pe + 0.001) * 1000) / 1000); setHeatUI(); setAuto(false); esr.stable = 0; });
  $('#esr-dn').addEventListener('click', () => { esr.Pe = Math.max(0, Math.round((esr.Pe - 0.001) * 1000) / 1000); setHeatUI(); setAuto(false); esr.stable = 0; });
  $('#esr-shutter').addEventListener('click', (e) => {
    esr.open = !esr.open;
    esr.stable = 0;
    e.currentTarget.textContent = esr.open ? 'Close shutter' : 'Open shutter';
    e.currentTarget.setAttribute('aria-pressed', esr.open);
    drawEsrSvg();
  });
  $('#esr-auto').addEventListener('click', () => { setAuto(!esr.auto); esr.stable = 0; });
  $('#esr-new').addEventListener('click', newLaser);
  setHeatUI();
  drawEsrSvg();
  newLaser();
  showEsr(esr.T);

  // =============== quantum detector ===============
  const qd = { lam: 633, lp: -3 };
  const siQE = (l) => { if (l <= 240 || l >= 1107) return 0; let q = 0.93 * (1 - Math.exp(-(l - 240) / 110)); if (l > 950) q *= ((1107 - l) / 157) ** 1.3; return q; };
  const qdPlot = EO.plot($('#qd-fig'), () => {
    const ideal = [], si = [];
    for (let l = 250; l <= 1150; l += 5) { ideal.push([l, l / 1239.842]); si.push([l, (l / 1239.842) * siQE(l)]); }
    const R = qd.lam / 1239.842;
    return {
      x: { min: 250, max: 1150, label: 'Wavelength (nm)' },
      y: { min: 0, max: 1, fmt: (v) => v.toFixed(1) },
      series: [{ pts: ideal, cls: 's-red', label: 'Ideal' }, { pts: si, cls: 's-mut', dash: true, label: 'Typical Si' }],
      bands: [{ x0: 450, x1: 850, cls: 'band-r', label: 'PQED within ~0.02 %' }],
      vlines: [{ x: 1107, label: 'Si band gap', left: true, dy: 40 }],
      points: [{ x: qd.lam, y: R, cls: 'f-red', r: 6, label: R.toFixed(4) + ' A/W', dx: -10, anchor: 'end' }],
      labels: [{ x: 260, y: 0.95, text: 'Responsivity, A/W' }],
      tipX: (x) => x.toFixed(0) + ' nm', tipY: (y) => y.toFixed(3) + ' A/W', ml: 40
    };
  });
  const pw = (w) => (w >= 1e-3 ? fx(w * 1e3, w >= 1e-2 ? 1 : 2) + ' mW' : fx(w * 1e6, w >= 1e-5 ? 1 : 2) + ' µW');
  const updQd = () => {
    const P = 10 ** qd.lp, R = qd.lam / 1239.842;
    $('#qd-r').textContent = R.toFixed(4) + ' A/W';
    const I = R * P;
    $('#qd-i').textContent = I >= 1e-3 ? (I * 1e3).toFixed(3) + ' mA' : (I * 1e6).toFixed(3) + ' µA';
    $('#qd-n').textContent = sci((P * qd.lam * 1e-9) / (EO.H * EO.C), 3);
    qdPlot.draw();
  };
  EO.range('qd-lam', (v) => v.toFixed(0) + ' nm', (v) => { qd.lam = v; updQd(); })();
  EO.range('qd-p', (v) => pw(10 ** v), (v) => { qd.lp = v; updQd(); })();

  // =============== Planck ===============
  const fps = [
    ['Triple point of water', 273.16], ['Gallium (melting)', 302.9146], ['Indium', 429.7485], ['Tin', 505.078], ['Zinc', 692.677],
    ['Aluminium', 933.473], ['Silver', 1234.93], ['Gold', 1337.33], ['Copper', 1357.77]
  ];
  $('#fp-tbl').innerHTML = fps.map((f) => '<tr><td>' + f[0] + '</td><td class="num">' + f[1].toFixed(f[1] % 1 ? (String(f[1]).split('.')[1] || '').length : 2) + '</td><td class="num">' + (f[1] - 273.15).toFixed(Math.max(2, (String(f[1]).split('.')[1] || '').length)) + '</td></tr>').join('');
  const fpBtns = [['Room', 300], ['Ga', 302.9146], ['Sn', 505.078], ['Zn', 692.677], ['Al', 933.473], ['Ag', 1234.93], ['Cu', 1357.77]];
  $('#pl-fp').innerHTML = fpBtns.map((b, i) => '<button data-v="' + b[1] + '" aria-pressed="' + (i === 0) + '">' + b[0] + '</button>').join('');
  const pl = { T: 300, dT: 0.1 };
  const band = (a, b, T) => EO.simpson((l) => EO.planck(l, T), a, b, 200);
  const slope = (a, b, T) => ((band(a, b, T + 0.05) - band(a, b, T - 0.05)) / 0.1 / band(a, b, T)) * 100;
  const plPlot = EO.plot($('#pl-fig'), () => {
    const cur = [], room = [];
    for (let e = Math.log10(0.3); e <= Math.log10(30) + 1e-9; e += 0.01) { const l = 10 ** e; cur.push([l, EO.planck(l, pl.T)]); room.push([l, EO.planck(l, 300)]); }
    const pk = 2897.771955 / pl.T;
    return {
      x: { min: 0.3, max: 30, log: true, minor: true, label: 'Wavelength (µm)', fmt: (v) => String(+v.toPrecision(3)) },
      y: { min: 1e-3, max: 1e5, log: true },
      bands: [{ x0: 0.38, x1: 0.75, cls: 'band-r', label: 'Vis' }, { x0: 3, x1: 5, cls: 'band-o', label: 'MWIR' }, { x0: 8, x1: 12, cls: 'band-o', label: 'LWIR' }],
      series: [{ pts: room, cls: 's-mut', label: '300 K', w: 1.5 }, { pts: cur, cls: 's-ochre', label: pl.T.toFixed(1) + ' K', w: 2.75 }],
      points: [{ x: pk, y: EO.planck(pk, pl.T), cls: 'f-ochre', r: 6, label: 'peak ' + pk.toFixed(2) + ' µm', dy: -10 }],
      labels: [{ x: 0.32, y: 3e4, text: 'W / (m² sr µm)' }],
      tipX: (x) => x.toFixed(x < 1 ? 3 : 2) + ' µm', tipY: (y) => sci(y, 3), ml: 52
    };
  });
  const updPl = () => {
    const pk = 2897.771955 / pl.T;
    $('#pl-peak').textContent = pk.toFixed(3) + ' µm';
    const mw = band(3, 5, pl.T), lw = band(8, 12, pl.T);
    $('#pl-mw').textContent = sci(mw, 3) + ' W/m²sr';
    $('#pl-lw').textContent = sci(lw, 3) + ' W/m²sr';
    const smw = slope(3, 5, pl.T), slw = slope(8, 12, pl.T);
    $('#pl-dmw').textContent = smw.toFixed(2) + ' %/K';
    $('#pl-dlw').textContent = slw.toFixed(2) + ' %/K';
    const dl = band(8, 12, pl.T + pl.dT) - lw;
    $('#pl-dtmsg').innerHTML = 'A ΔT source step of <b>' + pl.dT.toFixed(2) + ' K</b> above a ' + pl.T.toFixed(1) + ' K background changes LWIR band radiance by <b>' + ((dl / lw) * 100).toFixed(3) + ' %</b> (' + sci(dl, 2) + ' W/m²sr) and MWIR by <b>' + (((band(3, 5, pl.T + pl.dT) - mw) / mw) * 100).toFixed(3) + ' %</b>. Typical uncooled LWIR imagers resolve roughly 50 mK.';
    plPlot.draw();
  };
  const rPl = EO.range('pl-t', (v) => v.toFixed(1) + ' K', (v) => { pl.T = v; updPl(); });
  rPl();
  EO.range('pl-dt', (v) => v.toFixed(2) + ' K', (v) => { pl.dT = v; updPl(); })();
  EO.seg($('#pl-fp'), (v) => { rPl.el.value = v; rPl(); });

  // =============== photometry ===============
  const VT = [0.000039, 0.00012, 0.000396, 0.00121, 0.004, 0.0116, 0.023, 0.038, 0.06, 0.091, 0.139, 0.208, 0.323, 0.503, 0.71, 0.862, 0.954, 0.99495, 0.995, 0.952, 0.87, 0.757, 0.631, 0.503, 0.381, 0.265, 0.175, 0.107, 0.061, 0.032, 0.017, 0.00821, 0.0041, 0.00209, 0.00105, 0.00052, 0.000249, 0.00012, 0.00006, 0.00003, 0.000015];
  const V = (l) => {
    if (l < 380 || l > 780) return 0;
    if (Math.abs(l - 555) < 0.5) return 1;
    const i = Math.floor((l - 380) / 10), f = (l - 380) / 10 - i;
    let a = VT[i], b = VT[Math.min(i + 1, VT.length - 1)];
    // place the 555 nm peak inside the 550-560 interval
    if (i === 17) { if (f < 0.5) { b = 1; return a + (b - a) * (f / 0.5); } a = 1; return a + (b - a) * ((f - 0.5) / 0.5); }
    return a + (b - a) * f;
  };
  const ph = { cut: 665, src: 'g', lam: 555 };
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const S = (l) => sig((l - 470) / 25) * sig(-(l - 905) / 12);
  const Graw = (l) => S(l) * sig((l - ph.cut) / 6);
  let gMax = 1;
  const normG = () => { gMax = 0; for (let l = 380; l <= 1000; l += 2) gMax = Math.max(gMax, Graw(l)); };
  const Gn = (l) => Graw(l) / gMax;
  const gauss = (c, fw) => (l) => Math.exp(-((l - c) ** 2) / (2 * (fw / 2.3548) ** 2));
  const srcs = {
    g: { n: 'Green LED, 525 nm', f: gauss(525, 35) },
    r: { n: 'Red LED, 630 nm', f: gauss(630, 20) },
    a: { n: 'Incandescent, 2856 K', f: (l) => EO.planck(l / 1000, 2856) },
    i: { n: 'IR LED, 850 nm', f: gauss(850, 40) }
  };
  const integ = (f) => EO.simpson(f, 380, 1000, 310);
  const phPlot = EO.plot($('#ph-fig'), () => {
    const v = [], g = [], s = [];
    const f = srcs[ph.src].f;
    let mx = 0;
    for (let l = 380; l <= 1000; l += 2) mx = Math.max(mx, f(l));
    for (let l = 380; l <= 1000; l += 2) { v.push([l, V(l)]); g.push([l, Gn(l)]); s.push([l, f(l) / mx]); }
    return {
      x: { min: 380, max: 1000, label: 'Wavelength (nm)' },
      y: { min: 0, max: 1.08, ticks: [0, 0.25, 0.5, 0.75, 1], fmt: (x) => x.toFixed(2) },
      series: [{ pts: s, cls: 's-blue', dash: true, label: 'Source', w: 1.75 }, { pts: v, cls: 's-ink', label: 'Eye V(λ)' }, { pts: g, cls: 's-red', label: 'Goggle' }],
      vlines: [{ x: ph.lam, cls: 's-ink', label: ph.lam + ' nm' }, { x: ph.cut, label: 'cut-on ' + ph.cut, dy: 34 }],
      tipX: (x) => x.toFixed(0) + ' nm', tipY: (y) => y.toFixed(3), ml: 44
    };
  });
  const updPh = () => {
    normG();
    const vv = V(ph.lam);
    $('#ph-v').textContent = vv.toFixed(4);
    $('#ph-lm').textContent = (683 * vv).toFixed(1) + ' lm';
    const rows = Object.entries(srcs).map(([k, s]) => {
      const tot = integ(s.f);
      return { k, n: s.n, eye: (683 * integ((l) => s.f(l) * V(l))) / tot, gog: integ((l) => s.f(l) * Gn(l)) / tot };
    });
    $('#ph-src').innerHTML = rows.map((r) =>
      '<div class="hb" style="' + (r.k === ph.src ? 'font-weight:600' : '') + '"><span>' + r.n + ', eye</span><span class="tr"><i style="width:' + Math.max(0.8, (r.eye / 683) * 100) + '%;background:var(--ink)"></i></span><span class="vv">' + r.eye.toFixed(0) + ' lm/W</span></div>' +
      '<div class="hb" style="margin-bottom:6px;' + (r.k === ph.src ? 'font-weight:600' : '') + '"><span>' + r.n.split(',')[0] + ', goggle</span><span class="tr"><i style="width:' + Math.max(0.8, r.gog * 100) + '%;background:var(--red)"></i></span><span class="vv">' + (r.gog * 100).toFixed(1) + ' %</span></div>').join('') +
      '<p class="note" style="margin-top:4px">Eye: lumens per watt of source power between 380 and 1000 nm. Goggle: share of that power weighted by the illustrative goggle response. The incandescent lamp puts most of its power beyond 1000 nm, which this comparison leaves out.</p>';
    phPlot.draw();
  };
  EO.range('ph-lam', (v) => v.toFixed(0) + ' nm', (v) => { ph.lam = v; updPh(); })();
  EO.seg($('#ph-class'), (v) => { ph.cut = +v; updPh(); });
  EO.seg($('#ph-s'), (v) => { ph.src = v; updPh(); });

  EO.onTheme(() => { drawEsr(); qdPlot.draw(); plPlot.draw(); phPlot.draw(); });
}
