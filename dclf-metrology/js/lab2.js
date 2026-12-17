/* DC/LF lab, part 2: thermal EMF gremlins, AC-DC thermal transfer, loading, hum and Johnson noise, the Tesla tuner and the bench */
{
  const { $, sci, fx, sg } = EO;
  const { boltPts, drawBolt, drawCoil } = EO.dclf;

  // ---------- microvolt gremlins ----------
  const em = { S: 2, dT: 0, hold: false, vp: null, vm: null, run: false, last: 0, won: false };
  const IR = 10; // µV: 10 mA through 1.000 mΩ
  const emHost = $('#em-fig');
  const emSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  emHost.appendChild(emSvg);
  const emf = () => em.S * em.dT;
  const drawEm = () => {
    const W = emHost.clientWidth, H = emHost.clientHeight;
    if (!W) return;
    const jx = W * 0.5, jy = H * 0.56, E = Math.abs(emf());
    const size = EO.clamp(14 + Math.sqrt(E) * 9, 14, 70);
    const glow = EO.clamp(em.dT / 1.5, 0, 1);
    let s = '<line x1="10" y1="' + jy + '" x2="' + jx + '" y2="' + jy + '" stroke="#d9874a" stroke-width="10" stroke-linecap="round"/>';
    s += '<line x1="' + jx + '" y1="' + jy + '" x2="' + (W - 10) + '" y2="' + jy + '" stroke="#b8c0cc" stroke-width="10" stroke-linecap="round"/>';
    s += '<text x="14" y="' + (jy - 14) + '" class="lab">copper</text><text x="' + (W - 14) + '" y="' + (jy - 14) + '" text-anchor="end" class="lab">' + ($('#em-pair').selectedOptions[0].text.split(',')[0].replace('Copper to ', '')) + '</text>';
    if (glow > 0.02) s += '<circle cx="' + jx + '" cy="' + jy + '" r="' + (18 + glow * 30).toFixed(1) + '" fill="#ff7a3d" opacity="' + (0.15 + glow * 0.4).toFixed(2) + '"/>';
    // the gremlin
    s += '<g transform="translate(' + jx + ',' + (jy - size * 0.55) + ') scale(' + (size / 50).toFixed(3) + ')">' +
      '<path d="M-22,-16 l-8,-22 l18,14z M22,-16 l8,-22 l-18,14z" fill="#ff6a3d" stroke="#000" stroke-width="3"/>' +
      '<ellipse cx="0" cy="0" rx="28" ry="25" fill="#ff6a3d" stroke="#000" stroke-width="3"/>' +
      '<circle cx="-9" cy="-4" r="5" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="9" cy="-4" r="5" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="-8" cy="-3" r="2" fill="#000"/><circle cx="10" cy="-3" r="2" fill="#000"/>' +
      '<path d="M-10,9 l4,-3 l4,3 l4,-3 l4,3 l4,-3" fill="none" stroke="#000" stroke-width="2.5"/></g>';
    if (em.hold) s += '<g transform="translate(' + (jx - 22) + ',' + (jy - 4) + ')">' + [0, 1, 2, 3].map((i) => '<rect x="' + i * 12 + '" y="0" width="11" height="34" rx="5.5" fill="#f2c49b" stroke="#000" stroke-width="2.4"/>').join('') + '</g>';
    s += '<text x="' + jx + '" y="' + (H - 8) + '" text-anchor="middle" class="lab">ΔT ' + em.dT.toFixed(2) + ' °C · gremlin ' + sg(emf(), 2) + ' µV</text>';
    emSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    emSvg.innerHTML = s;
  };
  const emLoop = (now) => {
    const dt = Math.min(0.1, (now - em.last) / 1000 || 0.016);
    em.last = now;
    const target = em.hold ? 1.5 : 0, tau = em.hold ? 2.5 : 8;
    em.dT += (target - em.dT) * (1 - Math.exp(-dt / tau));
    drawEm();
    if (em.hold || em.dT > 0.005) requestAnimationFrame(emLoop);
    else { em.dT = 0; em.run = false; drawEm(); }
  };
  const emStart = () => { if (!em.run) { em.run = true; em.last = performance.now(); requestAnimationFrame(emLoop); } };
  const emOn = (at) => { if (em.hold) return; em.hold = true; emHost.classList.add('on'); EO.hit('WARM HANDS!', at || emHost, 'sizzle', { c: 'red', size: 26 }); emStart(); };
  const emOff = () => { if (!em.hold) return; em.hold = false; emHost.classList.remove('on'); };
  emHost.addEventListener('pointerdown', (e) => { e.preventDefault(); try { emHost.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } emOn(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => emHost.addEventListener(ev, emOff));
  emHost.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); emOn(); } });
  emHost.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') emOff(); });
  const noise = () => (Math.random() - 0.5) * 0.06;
  const showEm = () => {
    $('#em-vp').textContent = em.vp == null ? '–' : em.vp.toFixed(3) + ' µV';
    $('#em-vm').textContent = em.vm == null ? '–' : em.vm.toFixed(3) + ' µV';
    if (em.vp != null && em.vm != null) {
      const R = (em.vp - em.vm) / (2 * 10);
      const naive = em.vp / 10;
      const ok = Math.abs(R - 1) < 0.01;
      $('#em-r').innerHTML = '<span class="' + (ok ? 'pass' : 'fail') + '">' + R.toFixed(4) + ' mΩ</span>';
      $('#em-msg').innerHTML = 'Forward reading alone says <b>' + naive.toFixed(3) + ' mΩ</b>; the reversal says <b>' + R.toFixed(4) + ' mΩ</b>. ' + (ok ? 'The gremlin cancelled out.' : 'The gremlin changed between readings: reverse faster, or let the junction settle.');
      if (ok && em.gremlinSeen > 1 && !em.won) { em.won = true; EO.hit('GREMLIN CANCELLED!', '#em-r', 'fanfare', { c: 'green', size: 30 }); EO.done('emf'); }
    }
  };
  $('#em-plus').addEventListener('click', (e) => { em.vp = IR + emf() + noise(); em.gremlinSeen = Math.max(em.gremlinSeen || 0, Math.abs(emf())); EO.hit('+I', e, 'beep', { c: 'blue', size: 24 }); showEm(); });
  $('#em-minus').addEventListener('click', (e) => { em.vm = -IR + emf() + noise(); em.gremlinSeen = Math.max(em.gremlinSeen || 0, Math.abs(emf())); EO.hit('−I', e, 'beep', { c: 'red', size: 24 }); showEm(); });
  $('#em-pair').addEventListener('change', (e) => { em.S = +e.target.value; em.vp = em.vm = null; em.gremlinSeen = 0; showEm(); $('#em-r').textContent = '–'; drawEm(); });
  const roEm = new ResizeObserver(drawEm);
  roEm.observe(emHost);

  // ---------- AC from DC ----------
  const ac = { vac: 1 + (Math.random() - 0.5) * 0.008, vdc: 1, f: 1000, src: 'ac', won: false };
  const delta = (f) => (0.4 + 30 * (20 / f) ** 2 + 40 * (f / 1e6) ** 2) * 1e-6; // illustrative converter, fractional
  const out = (v) => 7 * v ** 1.9; // mV thermocouple output
  const acHost = $('#ac-fig');
  const acSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  acHost.appendChild(acSvg);
  const drawAc = () => {
    const W = acHost.clientWidth, H = acHost.clientHeight;
    if (!W) return;
    const isAc = ac.src === 'ac', cx = W * 0.55, cy = H * 0.45;
    let s = '<rect x="12" y="' + (cy - 30) + '" width="70" height="60" rx="8" fill="' + (isAc ? '#ff5d8f' : '#6fe6ff') + '" stroke="#000" stroke-width="3"/>';
    s += isAc ? '<path d="M24,' + cy + ' q11,-16 23,0 t23,0" fill="none" stroke="#111" stroke-width="3"/>' : '<path d="M24,' + (cy - 6) + ' h46 M24,' + (cy + 6) + ' h46" stroke="#111" stroke-width="3" stroke-dasharray="' + '46 0' + '"/>';
    s += '<text x="47" y="' + (cy + 46) + '" text-anchor="middle" class="lab">' + (isAc ? 'unknown AC' : 'your DC') + '</text>';
    s += '<path d="M82,' + cy + ' H' + (cx - 46) + '" stroke="var(--mut)" stroke-width="3"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="44" fill="rgba(255,255,255,.06)" stroke="#9aa4ae" stroke-width="3"/>';
    s += '<path d="M' + (cx - 30) + ',' + cy + ' l8,-10 l8,20 l8,-20 l8,20 l8,-20 l8,20 l8,-10" fill="none" stroke="#ffb347" stroke-width="3" style="filter:drop-shadow(0 0 6px #ff9a3d)"/>';
    s += '<path d="M' + cx + ',' + (cy + 6) + ' v22 M' + (cx - 6) + ',' + (cy + 28) + ' h12" stroke="#ffe14d" stroke-width="2.5"/>';
    s += '<text x="' + cx + '" y="' + (cy - 52) + '" text-anchor="middle" class="lab">heater in vacuum + thermocouple</text>';
    s += '<rect x="' + (W - 92) + '" y="' + (cy - 26) + '" width="80" height="52" rx="8" fill="#0c0820" stroke="#000" stroke-width="3"/><text x="' + (W - 52) + '" y="' + (cy + 6) + '" text-anchor="middle" style="font:500 14px IBM Plex Mono,monospace;fill:#ffe14d">' + out(isAc ? ac.vac / (1 + delta(ac.f)) : ac.vdc).toFixed(4) + '</text><text x="' + (W - 52) + '" y="' + (cy + 42) + '" text-anchor="middle" class="lab">mV out</text>';
    s += '<path d="M' + (cx + 44) + ',' + cy + ' H' + (W - 92) + '" stroke="var(--mut)" stroke-width="2.5"/>';
    acSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    acSvg.innerHTML = s;
  };
  const acCurve = EO.plot($('#ac-curve'), () => {
    const pts = [];
    for (let e = 1; e <= 6.0001; e += 0.02) pts.push([10 ** e, delta(10 ** e) * 1e6]);
    return {
      x: { min: 10, max: 1e6, log: true, label: 'Frequency (Hz)' },
      y: { min: 0, max: 130, ticks: [0, 40, 80, 120], fmt: (v) => v.toFixed(0) },
      series: [{ pts, cls: 's-red', label: 'δ' }],
      points: [{ x: ac.f, y: delta(ac.f) * 1e6, cls: 'f-ink', r: 6 }],
      labels: [{ x: 12, y: 118, text: 'AC-DC difference, ppm' }],
      tipX: (x) => (x >= 1000 ? (x / 1000).toFixed(1) + ' kHz' : x.toFixed(0) + ' Hz'), tipY: (y) => y.toFixed(1) + ' ppm', ml: 44
    };
  });
  const updAc = (user) => {
    const eAc = out(ac.vac / (1 + delta(ac.f))), eDc = out(ac.vdc);
    const d = (eAc - eDc) * 1000; // µV
    $('#ac-null').textContent = sg(d, 2) + ' µV';
    $('#ac-d').textContent = (delta(ac.f) * 1e6).toFixed(1) + ' ppm';
    const est = ac.vdc * (1 + delta(ac.f));
    const err = (est - ac.vac) / ac.vac;
    const ok = Math.abs(err) < 20e-6;
    $('#ac-res').innerHTML = '<span class="' + (ok ? 'pass' : '') + '">' + est.toFixed(6) + ' V</span>';
    if (user && ok && !ac.won) { ac.won = true; EO.hit('MATCHED!', '#ac-res', 'ding', { c: 'green', size: 30 }); EO.done('acdc'); }
    drawAc();
    acCurve.draw();
  };
  const rDc = EO.range('ac-dc', (v) => v.toFixed(5) + ' V', (v) => { ac.vdc = v; updAc(true); });
  rDc();
  EO.range('ac-f', (v) => { const f = 10 ** v; return f >= 1e6 ? '1 MHz' : f >= 1000 ? (f / 1000).toFixed(f >= 1e4 ? 0 : 1) + ' kHz' : f.toFixed(0) + ' Hz'; }, (v) => { ac.f = 10 ** v; updAc(true); })();
  const nudge = (d) => { rDc.el.value = (+rDc.el.value + d).toFixed(5); rDc(); };
  $('#ac-up').addEventListener('click', () => nudge(1e-5));
  $('#ac-dn').addEventListener('click', () => nudge(-1e-5));
  EO.seg($('#ac-src'), (v, b) => { ac.src = v; drawAc(); EO.hit(v === 'ac' ? 'HUMMM~' : 'CLUNK!', b, v === 'ac' ? 'buzz' : 'kachunk', { size: 24, c: v === 'ac' ? 'red' : 'blue' }); });
  const roAc = new ResizeObserver(drawAc);
  roAc.observe(acHost);

  // ---------- loading ----------
  const ld = { rs: 1e6, rin: 1e7 };
  const fmtOhm = (r) => (r >= 1e9 ? (r / 1e9).toFixed(r >= 1e10 ? 0 : 1) + ' GΩ' : r >= 1e6 ? (r / 1e6).toFixed(r >= 1e7 ? 0 : 1) + ' MΩ' : r >= 1e3 ? (r / 1e3).toFixed(r >= 1e4 ? 0 : 1) + ' kΩ' : r.toFixed(0) + ' Ω');
  let ldWarn = false;
  const updLd = (user) => {
    const read = (10 * ld.rin) / (ld.rs + ld.rin), err = (read - 10) / 10;
    $('#ld-read').textContent = read >= 9.99999 ? read.toFixed(7) + ' V' : read.toFixed(5) + ' V';
    $('#ld-err').innerHTML = '<span class="' + (Math.abs(err) < 1e-6 ? 'pass' : 'fail') + '">' + (Math.abs(err) >= 1e-3 ? sg(err * 100, 2) + ' %' : sg(err * 1e6, 2) + ' ppm') + '</span>';
    if (user && Math.abs(err) > 0.01 && !ldWarn) { ldWarn = true; EO.hit('SAG!', '#ld-read', 'womp', { c: 'red', size: 28 }); }
    if (Math.abs(err) < 0.005) ldWarn = false;
  };
  EO.range('ld-rs', (v) => fmtOhm(10 ** v), (v) => { ld.rs = 10 ** v; updLd(true); })();
  EO.seg($('#ld-in'), (v) => { ld.rin = +v; updLd(true); });

  // ---------- integration time vs hum ----------
  const NPLC = [0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 5, 7.5, 10];
  const FLINE = 59.97, HUM = 1000; // µV of 60 Hz pickup; the line wanders a little off 60 Hz
  const npEl = $('#np-n');
  npEl.min = 0; npEl.max = NPLC.length - 1; npEl.step = 1; npEl.value = 4;
  const resid = (n) => { const x = Math.PI * n * (FLINE / 60); return HUM * Math.abs(Math.sin(x) / x); };
  let npWon = false;
  const npPlot = EO.plot($('#np-fig'), () => {
    const pts = [];
    for (let e = -1.7; e <= 1.0001; e += 0.004) pts.push([10 ** e, Math.max(0.05, resid(10 ** e))]);
    const n = NPLC[+npEl.value];
    return {
      x: { min: 0.02, max: 10, log: true, minor: true, label: 'Integration time (power-line cycles)', fmt: (v) => String(+v.toPrecision(2)) },
      y: { min: 0.05, max: 2000, log: true },
      series: [{ pts, cls: 's-blue', label: 'hum left' }],
      points: [{ x: n, y: Math.max(0.05, resid(n)), cls: 'f-red', r: 7 }],
      labels: [{ x: 0.022, y: 1200, text: 'Hum left, µV' }],
      tipX: (x) => 'NPLC ' + x.toFixed(2), tipY: (y) => y.toFixed(2) + ' µV', ml: 46
    };
  });
  const updNp = (user) => {
    const n = NPLC[+npEl.value], r = resid(n);
    npEl.closest('.ctl').querySelector('output').textContent = n + ' NPLC';
    $('#np-res').innerHTML = '<span class="' + (r < 2 ? 'pass' : 'fail') + '">' + (r < 1 ? r.toFixed(2) : r.toFixed(0)) + ' µV</span>';
    $('#np-rate').textContent = (60 / n).toFixed(n >= 1 ? 1 : 0) + ' /s';
    if (user && r < 2 && !npWon) { npWon = true; EO.hit('HUM? WHAT HUM?', '#np-res', 'ding', { c: 'green', size: 28 }); EO.done('nplc'); }
    else if (user && r > 300) EO.snd('buzz');
    npPlot.draw();
  };
  npEl.addEventListener('input', () => updNp(true));
  updNp(false);

  // ---------- Johnson noise ----------
  const jn = { r: 1e4, b: 10, t: 296 };
  const updJn = () => {
    const v = Math.sqrt(4 * EO.KB * jn.t * jn.r * jn.b);
    $('#jn-v').textContent = v >= 1e-6 ? (v * 1e6).toFixed(3) + ' µV' : (v * 1e9).toFixed(2) + ' nV';
  };
  EO.range('jn-r', (v) => fmtOhm(10 ** v), (v) => { jn.r = 10 ** v; updJn(); })();
  EO.range('jn-b', (v) => { const b = 10 ** v; return b >= 1000 ? (b / 1000).toFixed(b >= 1e4 ? 0 : 1) + ' kHz' : b.toFixed(b < 1 ? 1 : 0) + ' Hz'; }, (v) => { jn.b = 10 ** v; updJn(); })();
  EO.range('jn-t', (v) => v.toFixed(0) + ' K', (v) => { jn.t = v; updJn(); })();

  // ---------- Tesla tuner ----------
  const LS = 0.04, FP = 250e3, Q = 60;
  const ts = { c: 14e-12, run: false, last: 0, won: false };
  const fsOf = (c) => 1 / (2 * Math.PI * Math.sqrt(LS * c));
  const gain = () => { const r = fsOf(ts.c) / FP; return 1 / Math.sqrt(1 + Q * Q * (r - 1 / r) ** 2); };
  const tcv = $('#ts-cv');
  const drawTs = () => {
    const { ctx, W, H } = EO.canvas(tcv);
    ctx.fillStyle = '#07051a';
    ctx.fillRect(0, 0, W, H);
    const c = drawCoil(ctx, W, H, 0.9), g = gain();
    const n = Math.round(1 + g * 5);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, len = (0.08 + g * 0.42) * Math.min(W, H) * (0.6 + Math.random() * 0.6);
      const sx = c.cx + Math.cos(a) * c.rx, sy = c.ty + Math.sin(a) * c.ry;
      drawBolt(ctx, boltPts(sx, sy, sx + Math.cos(a) * len * 1.4, sy + (Math.random() - 0.7) * len, len * 0.45, 5), 1 + g * 2.5);
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px "Comic Neue", sans-serif';
    ctx.fillText(g > 0.95 ? 'RESONANCE!' : g > 0.5 ? 'Close…' : 'Out of tune', 12, 20);
  };
  const tsLoop = (now) => { if (!ts.run) return; if (now - ts.last > 110) { ts.last = now; drawTs(); } requestAnimationFrame(tsLoop); };
  EO.visible(tcv, (v) => { if (v && !ts.run && !EO.reduced()) { ts.run = true; requestAnimationFrame(tsLoop); } if (!v) ts.run = false; if (v && EO.reduced()) drawTs(); });
  const updTs = (user) => {
    const g = gain();
    $('#ts-fp').textContent = (FP / 1000).toFixed(1) + ' kHz';
    $('#ts-fs').textContent = (fsOf(ts.c) / 1000).toFixed(1) + ' kHz';
    $('#ts-g').innerHTML = '<span class="' + (g > 0.95 ? 'pass' : '') + '">' + (g * 100).toFixed(0) + ' %</span>';
    if (user && g > 0.95 && !ts.won) { ts.won = true; EO.hit('KRAKOOM! RESONANCE!', tcv, 'zap', { size: 40, c: 'blue', spikes: 16 }); EO.done('tesla'); }
    if (g < 0.8) ts.won = false;
    if (EO.reduced() || !ts.run) drawTs();
  };
  EO.range('ts-c', (v) => v.toFixed(2) + ' pF', (v) => { ts.c = v * 1e-12; updTs(true); })();
  const roTs = new ResizeObserver(drawTs);
  roTs.observe(tcv);

  // ---------- the bench: spec and TUR ----------
  const SPEC = [[0.6, 0.1], [4, 0.1], [8, 0.1]]; // ppm of reading, ppm of range (10 V range)
  const STD = { cal: (v) => 3e-6 * v + 1e-6, zen: (v) => 0.3e-6 * v + 0.05e-6 }; // expanded U in V, illustrative
  const sp = { i: 2, v: 10, t: 23, std: 'cal' };
  const updSp = () => {
    const [a, b] = SPEC[sp.i];
    const dT = Math.max(0, Math.abs(sp.t - 23) - 1);
    const tol = (a * sp.v + b * 10 + 0.5 * dT * sp.v) * 1e-6;
    const U = STD[sp.std](sp.v);
    const tur = tol / U;
    $('#sp-tol').textContent = '± ' + (tol * 1e6).toFixed(2) + ' µV';
    $('#sp-u').textContent = '± ' + (U * 1e6).toFixed(2) + ' µV';
    $('#sp-tur').innerHTML = '<span class="' + (tur >= 4 ? 'pass' : 'fail') + '">' + (tur >= 4 ? '✓ ' : '✗ ') + tur.toFixed(2) + ' : 1</span>';
  };
  EO.seg($('#sp-int'), (v) => { sp.i = +v; updSp(); });
  EO.seg($('#sp-std'), (v) => { sp.std = v; updSp(); });
  EO.range('sp-v', (v) => v.toFixed(1) + ' V', (v) => { sp.v = v; updSp(); })();
  EO.range('sp-t', (v) => v.toFixed(1) + ' °C', (v) => { sp.t = v; updSp(); })();

  // ---------- the bench: 10 V budget ----------
  EO.budget($('#bud-dclf'), {
    id: 'bd', unit: 'µV',
    fmt: (v) => (v < 0.1 ? v.toFixed(3) : v.toFixed(2)),
    presets: [
      { n: 'Careful lab', v: { cert: 0.1, drift: 0.2, temp: 0.5, noise: 0.15, emf: 0.2, load: 0.02 } },
      { n: 'Rushed', v: { cert: 0.1, drift: 0.8, temp: 2, noise: 0.6, emf: 2, load: 0.3 } }
    ],
    rows: [
      { id: 'cert', n: 'Zener certificate', note: 'standard uncertainty, ppm', min: 0.02, max: 1, step: 0.01, val: 0.15, f: (v) => v.toFixed(2) + ' ppm', c: (v) => v * 10 },
      { id: 'drift', n: 'Drift since calibration', note: 'half-width, rectangular', min: 0.05, max: 2, step: 0.01, val: 0.4, f: (v) => v.toFixed(2) + ' ppm', c: (v) => (v * 10) / Math.sqrt(3) },
      { id: 'temp', n: 'Zener temperature', note: '0.05 ppm per °C', min: 0.1, max: 3, step: 0.1, val: 1, f: (v) => v.toFixed(1) + ' °C', c: (v) => (0.05 * v * 10) / Math.sqrt(3) },
      { id: 'noise', n: 'Meter noise', note: 'Type A, mean of readings', min: 0.02, max: 3, step: 0.01, val: 0.3, f: (v) => v.toFixed(2) + ' µV', c: (v) => v },
      { id: 'res', n: 'Meter resolution', note: '10 nV digit', fixed: true, val: 0.01, f: () => '10 nV', c: (v) => v / Math.sqrt(12) },
      { id: 'emf', n: 'Thermal EMF', note: 'half-width, rectangular', min: 0.05, max: 5, step: 0.05, val: 0.5, f: (v) => v.toFixed(2) + ' µV', c: (v) => v / Math.sqrt(3) },
      { id: 'load', n: 'Loading and leakage', min: 0.01, max: 2, step: 0.01, val: 0.05, f: (v) => v.toFixed(2) + ' µV', c: (v) => v }
    ],
    summary: (uc, cs, di, row) => '<div class="read"><div class="k">Combined u<sub>c</sub></div><div class="v">' + uc.toFixed(2) + ' µV</div></div>' +
      '<div class="read hl big"><div class="k">Expanded U, k = 2</div><div class="v">' + (2 * uc).toFixed(2) + ' µV</div></div>' +
      '<div class="read"><div class="k">Relative to 10 V</div><div class="v">' + ((2 * uc) / 10).toFixed(2) + ' ppm</div></div>' +
      '<div class="read"><div class="k">Dominant term</div><div class="v" style="font-size:15px">' + row.n + '</div></div>'
  });

  // ---------- the bench: reflex drill ----------
  const P = EO.pick;
  const nice = (v) => +v.toPrecision(3);
  EO.reflex($('#rx'), [
    () => { const V = P([1.5, 5, 12, 24]), R = P([10, 47, 100, 1000]); return { q: V + ' V across ' + R + ' Ω. Current?', a: (V / R) * 1000, u: 'mA', x: 'I = V/R.' }; },
    () => { const V = P([5, 12, 24]), R = P([10, 100, 1000]); return { q: V + ' V across ' + R + ' Ω. Power?', a: (V * V) / R, u: 'W', x: 'P = V²/R.' }; },
    () => { const R = P([0.1, 1, 10]), L = P([20, 50, 100]); return { q: 'Two-wire ohms on ' + R + ' Ω with ' + L + ' mΩ per lead. Error?', a: ((2 * L) / 1000 / R) * 100, u: '%', x: 'Two-wire adds both leads: 2 × ' + L + ' mΩ.' }; },
    () => { const S = P([0.3, 2, 40]), d = P([0.5, 1, 2]); return { q: 'A junction at ' + S + ' µV/°C warms by ' + d + ' °C. Thermal EMF?', a: S * d, u: 'µV', x: 'E ≈ S × ΔT.' }; },
    () => { const Rs = P([1e5, 1e6, 1e7]); return { q: 'A 10 MΩ meter on a source with ' + (Rs >= 1e6 ? Rs / 1e6 + ' MΩ' : Rs / 1e3 + ' kΩ') + ' behind it. Reading low by?', a: (Rs / (Rs + 1e7)) * 100, u: '%', x: 'Divider: R_s/(R_s + R_in).' }; },
    () => { const R = P([1e3, 1e4, 1e5, 1e6]); return { q: 'Johnson noise of ' + (R >= 1e6 ? '1 MΩ' : R / 1e3 + ' kΩ') + ' at 300 K in 1 kHz?', a: Math.sqrt(4 * EO.KB * 300 * R * 1000) * 1e6, u: 'µV', x: 'vₙ = √(4kTRB).' }; },
    () => { const L = P([1, 10]), C = P([10, 100]); return { q: L + ' mH with ' + C + ' nF. Resonant frequency?', a: 1 / (2 * Math.PI * Math.sqrt(L * 1e-3 * C * 1e-9)) / 1000, u: 'kHz', x: 'f₀ = 1/(2π√LC).' }; },
    () => { const t = P([10, 20, 80]), U = P([2.5, 5, 20]); return { q: 'Tolerance ±' + t + ' µV, calibration U = ' + U + ' µV. TUR?', a: t / U, u: ': 1', x: 'TUR = tolerance / U.' }; },
    () => { const a = P([0.5, 1, 3]); return { q: 'A rectangular half-width of ' + a + ' µV. Standard uncertainty?', a: a / Math.sqrt(3), u: 'µV', x: 'Divide by √3.' }; },
    () => { const R2 = P([1000, 5000]), R3 = P([2000, 4700]), R1 = P([1000, 2000]); return { q: 'Bridge balanced with R₁ = ' + R1 + ', R₂ = ' + R2 + ', R₃ = ' + R3 + ' Ω. Rₓ?', a: (R2 * R3) / R1, u: 'Ω', x: 'Rₓ = R₂R₃/R₁.' }; },
    () => { const d = P([1, 3, 10]); return { q: 'A ' + d + ' µV error on a 10 V reading is how many ppm?', a: d / 10, u: 'ppm', x: '1 ppm of 10 V is 10 µV.' }; },
    () => { const f = P([10, 70, 75]); return { q: 'One Josephson junction at ' + f + ' GHz, first step. Voltage?', a: nice(f * 2.0678), u: 'µV', x: 'V = f / K_J; 1 GHz gives 2.068 µV.' }; }
  ], { goal: 'reflex', bestKey: 'rxBest' });

  EO.renderProgress();
}
