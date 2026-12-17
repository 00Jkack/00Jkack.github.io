/* RF lab, part 2: thermistor bridge, mismatch monster, network-analyzer calibration, deep-space link, bench budget and drill */
{
  const { $, $$, sci, fx, sg } = EO;
  const { cx, add, sub, mul, div, abs, arg, polar, vswr } = EO.rf;
  const g2 = (s) => (s - 1) / (s + 1);

  // ---------- thermistor bridge ----------
  const NEED = 10, ETA = 0.98; // mW to hold the bead at 200 Ω; effective efficiency
  const tb = { rf: false, pdc: 9, prf: 1, off: null, on: null, won: false };
  const newSrc = () => { tb.prf = Math.round((0.7 + Math.random() * 0.8) * 1e4) / 1e4; tb.off = tb.on = null; tb.won = false; $('#tb-off').textContent = '–'; $('#tb-on').textContent = '–'; $('#tb-res').textContent = '–'; };
  const tbHost = $('#tb-fig');
  const tbSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  tbHost.appendChild(tbSvg);
  let tbNeedle = null;
  const buildTb = () => {
    const W = tbHost.clientWidth, H = tbHost.clientHeight;
    if (!W) return;
    const bx = W * 0.3, by = H * 0.5, mx = W * 0.72, my = H * 0.56;
    let s = '<path d="M10,' + by + ' q12,-14 24,0 t24,0 t24,0 t24,0" fill="none" stroke="#5ad1ff" stroke-width="3" id="tb-wave" opacity="0"/>';
    s += '<text x="12" y="' + (by - 22) + '" class="lab" id="tb-wl" opacity="0">RF in</text>';
    s += '<circle cx="' + bx + '" cy="' + by + '" r="30" fill="#2a1f10" stroke="#000" stroke-width="3" id="tb-bead"/><text x="' + bx + '" y="' + (by + 52) + '" text-anchor="middle" class="lab">thermistor bead</text>';
    s += '<circle cx="' + mx + '" cy="' + my + '" r="46" fill="#0a1530" stroke="#000" stroke-width="3"/><path d="M' + (mx - 34) + ',' + (my + 8) + ' A36,36 0 0 1 ' + (mx + 34) + ',' + (my + 8) + '" fill="none" stroke="#5ad1ff" stroke-width="1.5"/>';
    s += '<path d="M' + mx + ',' + (my - 36) + ' v8" stroke="#5dffb0" stroke-width="3"/>';
    s += '<line id="tb-needle" x1="' + mx + '" y1="' + (my + 18) + '" x2="' + mx + '" y2="' + (my - 30) + '" stroke="#ff5a6e" stroke-width="3.5" stroke-linecap="round" style="transform-origin:' + mx + 'px ' + (my + 18) + 'px;transition:transform .5s cubic-bezier(.3,1.7,.5,1)"/>';
    s += '<text x="' + mx + '" y="' + (my + 66) + '" text-anchor="middle" class="lab">bridge balance</text>';
    tbSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    tbSvg.innerHTML = s;
    tbNeedle = tbSvg.querySelector('#tb-needle');
    updTb(false);
  };
  const updTb = (user) => {
    const sub_ = tb.rf ? ETA * tb.prf : 0;
    const imb = tb.pdc + sub_ - NEED; // mW
    const ang = 60 * Math.tanh(imb / 0.02);
    if (tbNeedle) tbNeedle.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    const bead = tbSvg.querySelector('#tb-bead');
    if (bead) bead.setAttribute('fill', 'rgb(' + Math.round(60 + 18 * (tb.pdc + sub_)) + ',' + Math.round(30 + 8 * (tb.pdc + sub_)) + ',20)');
    ['#tb-wave', '#tb-wl'].forEach((q) => { const el = tbSvg.querySelector(q); if (el) el.setAttribute('opacity', tb.rf ? 1 : 0); });
    const bal = Math.abs(imb) <= 0.002;
    if (user && bal) {
      if (tb.rf && tb.on == null) { tb.on = tb.pdc; $('#tb-on').textContent = tb.on.toFixed(3) + ' mW'; EO.hit('BALANCED! RF ON', tbHost, 'ding', { c: 'green', size: 26 }); }
      if (!tb.rf && tb.off == null) { tb.off = tb.pdc; $('#tb-off').textContent = tb.off.toFixed(3) + ' mW'; EO.hit('BALANCED! RF OFF', tbHost, 'ding', { c: 'green', size: 26 }); }
    }
    if (tb.on != null && tb.off != null) {
      const subst = tb.off - tb.on, est = subst / ETA, err = (est - tb.prf) / tb.prf;
      $('#tb-res').innerHTML = '<span class="' + (Math.abs(err) < 0.005 ? 'pass' : 'fail') + '">' + est.toFixed(4) + ' mW</span>';
      $('#tb-msg').innerHTML = 'Substituted DC: ' + subst.toFixed(4) + ' mW. Divide by the effective efficiency 0.98: <b>' + est.toFixed(4) + ' mW</b> absorbed. The source really delivered ' + tb.prf.toFixed(4) + ' mW.';
      if (Math.abs(err) < 0.005 && !tb.won) { tb.won = true; EO.done('power'); }
    }
  };
  const rTb = EO.range('tb-p', (v) => v.toFixed(3) + ' mW', (v) => { tb.pdc = v; updTb(true); });
  rTb();
  const nudge = (d) => { rTb.el.value = (Math.round((+rTb.el.value + d) * 1000) / 1000).toFixed(3); rTb(); };
  $('#tb-up').addEventListener('click', () => nudge(0.001));
  $('#tb-dn').addEventListener('click', () => nudge(-0.001));
  $('#tb-rf').addEventListener('click', (e) => {
    tb.rf = !tb.rf;
    e.currentTarget.setAttribute('aria-pressed', tb.rf);
    e.currentTarget.textContent = tb.rf ? 'Turn RF off' : 'Turn RF on';
    EO.hit(tb.rf ? 'BZZZT! RF ON' : 'RF OFF', e, tb.rf ? 'buzz' : 'click', { c: 'blue', size: 24 });
    updTb(false);
  });
  $('#tb-new').addEventListener('click', (e) => { newSrc(); EO.hit('NEW SOURCE!', e, 'pop', { c: 'blue', size: 24 }); updTb(false); });
  newSrc();
  const roTb = new ResizeObserver(buildTb);
  roTb.observe(tbHost);

  // ---------- mismatch monster ----------
  const mm = { g: 1.5, l: 1.5 };
  const mmPlot = EO.plot($('#mm-fig'), () => {
    const a = g2(mm.g) * g2(mm.l), pts = [];
    for (let p = 0; p <= 360; p += 3) { const m = (1 - a * Math.cos((p * Math.PI) / 180)) ** 2 + (a * Math.sin((p * Math.PI) / 180)) ** 2; pts.push([p, (m - 1) * 100]); }
    const hi = ((1 + a) ** 2 - 1) * 100, lo = ((1 - a) ** 2 - 1) * 100, lim = Math.max(2, hi * 1.25);
    return {
      x: { min: 0, max: 360, ticks: [0, 90, 180, 270, 360], label: 'Relative phase of the two reflections (°)', fmt: (v) => v.toFixed(0) },
      y: { min: -lim, max: lim, fmt: (v) => v.toFixed(v === Math.round(v) ? 0 : 1) + ' %' },
      series: [{ pts, cls: 's-red', label: 'Power error' }],
      hlines: [{ y: hi, cls: 's-mut dash', label: 'worst high', right: true }, { y: lo, cls: 's-mut dash', label: 'worst low', right: true }],
      tipX: (x) => x.toFixed(0) + '°', tipY: (y) => sg(y, 2) + ' %', ml: 54
    };
  });
  const updMm = () => {
    const a = g2(mm.g) * g2(mm.l);
    $('#mm-lim').textContent = sg(((1 + a) ** 2 - 1) * 100, 2) + ' / ' + sg(((1 - a) ** 2 - 1) * 100, 2) + ' %';
    $('#mm-u').textContent = (Math.SQRT2 * a * 100).toFixed(2) + ' %';
    mmPlot.draw();
  };
  EO.range('mm-g', (v) => v.toFixed(2) + ' : 1', (v) => { mm.g = v; updMm(); })();
  EO.range('mm-l', (v) => v.toFixed(2) + ' : 1', (v) => { mm.l = v; updMm(); })();

  // ---------- network analyzer one-port calibration ----------
  let vn = null;
  const newVna = () => {
    vn = {
      e00: polar(0.03 + Math.random() * 0.03, Math.random() * 6.283),
      e11: polar(0.08 + Math.random() * 0.07, Math.random() * 6.283),
      t: polar(0.86 + Math.random() * 0.1, Math.random() * 6.283),
      dut: polar(0.25 + Math.random() * 0.25, Math.random() * 6.283),
      m: {}, cal: null, raw: null, cor: null, flexed: false, won: false
    };
    $$('[data-std]').forEach((b) => (b.disabled = false));
    $('#vn-dut').disabled = true;
    $('#vn-flex').disabled = true;
    ['#vn-e00', '#vn-e11', '#vn-res'].forEach((q) => ($(q).textContent = '–'));
    $('#vn-msg').textContent = 'Measure all three standards first.';
  };
  const meas = (g) => { const n = polar(1e-4 * Math.random(), Math.random() * 6.283); return add(add(vn.e00, div(mul(vn.t, g), sub(cx(1), mul(vn.e11, g)))), n); };
  const STD = { s: cx(-1), o: cx(1), l: cx(0) };
  const dB = (z) => (20 * Math.log10(abs(z))).toFixed(1) + ' dB';
  const vnHost = $('#vn-fig');
  const vnSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  vnHost.appendChild(vnSvg);
  const drawVn = () => {
    const W = vnHost.clientWidth, H = vnHost.clientHeight;
    if (!W) return;
    const c = { x: W / 2, y: H / 2 }, R = Math.min(W, H) * 0.42, P = (g) => [c.x + g.re * R, c.y - g.im * R];
    let s = '<circle cx="' + c.x + '" cy="' + c.y + '" r="' + R + '" fill="#081233" stroke="#5ad1ff" stroke-width="2.5"/>';
    [0.25, 0.5, 0.75].forEach((r) => { s += '<circle cx="' + c.x + '" cy="' + c.y + '" r="' + R * r + '" fill="none" stroke="rgba(90,209,255,.2)"/>'; });
    s += '<line x1="' + (c.x - R) + '" y1="' + c.y + '" x2="' + (c.x + R) + '" y2="' + c.y + '" stroke="rgba(90,209,255,.25)"/><line x1="' + c.x + '" y1="' + (c.y - R) + '" x2="' + c.x + '" y2="' + (c.y + R) + '" stroke="rgba(90,209,255,.25)"/>';
    const dot = (g, col, lab, r = 7) => { const [x, y] = P(g); return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + col + '" stroke="#000" stroke-width="2"/>' + (lab ? '<text x="' + (x + 10).toFixed(1) + '" y="' + (y - 8).toFixed(1) + '" class="lab">' + lab + '</text>' : ''); };
    Object.entries(vn.m).forEach(([k, m]) => { s += dot(m, '#ff5a6e', { s: 'short, raw', o: 'open, raw', l: 'load, raw' }[k], 5); });
    if (vn.raw) s += dot(vn.raw, '#ff5a6e', 'mystery, raw');
    if (vn.cor) { s += dot(vn.dut, '#ffd84d', 'truth', 9); s += dot(vn.cor, '#5ad1ff', 'corrected'); }
    s += '<text x="' + (c.x + R - 4) + '" y="' + (c.y - 6) + '" text-anchor="end" class="lab">Γ = 1</text>';
    vnSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    vnSvg.innerHTML = s;
  };
  const solve = () => {
    const e00 = vn.m.l, A = sub(vn.m.o, e00), B = sub(vn.m.s, e00);
    const e11 = div(add(A, B), sub(A, B)), t = mul(A, sub(cx(1), e11));
    vn.cal = { e00, e11, t };
    $('#vn-e00').textContent = dB(e00);
    $('#vn-e11').textContent = dB(e11);
    $('#vn-dut').disabled = false;
    $('#vn-msg').textContent = 'Calibrated. The analyzer now knows its own echoes. Measure the mystery load.';
  };
  const correct = (m) => { const d = sub(m, vn.cal.e00); return div(d, add(vn.cal.t, mul(vn.cal.e11, d))); };
  $$('[data-std]').forEach((b) => b.addEventListener('click', (e) => {
    const k = b.dataset.std;
    vn.m[k] = meas(STD[k]);
    b.disabled = true;
    EO.hit({ s: 'SHORT: THUNK!', o: 'OPEN: WHOOSH!', l: 'LOAD: GULP!' }[k], e, { s: 'kachunk', o: 'whoosh', l: 'pop' }[k], { size: 24, c: 'blue' });
    if (vn.m.s && vn.m.o && vn.m.l) solve();
    drawVn();
  }));
  $('#vn-dut').addEventListener('click', (e) => {
    vn.raw = meas(vn.dut);
    vn.cor = correct(vn.raw);
    const err = abs(sub(vn.cor, vn.dut));
    $('#vn-res').textContent = abs(vn.cor).toFixed(3) + ' ∠ ' + ((arg(vn.cor) * 180) / Math.PI).toFixed(1) + '°';
    $('#vn-msg').innerHTML = 'Raw reading was off by ' + abs(sub(vn.raw, vn.dut)).toFixed(3) + ' in Γ; corrected, it is off by ' + err.toFixed(4) + '. ' + (vn.flexed ? '<b>The flexed cable broke the calibration.</b> Recalibrate.' : 'Now try flexing the cable and measuring again.');
    if (!vn.flexed && err < 0.01 && !vn.won) { vn.won = true; EO.hit('CORRECTED!', e, 'ding', { c: 'green', size: 30 }); EO.done('vna'); }
    $('#vn-flex').disabled = vn.flexed;
    drawVn();
  });
  $('#vn-flex').addEventListener('click', (e) => {
    vn.t = mul(vn.t, polar(0.995, (8 * Math.PI) / 180));
    vn.e11 = add(vn.e11, polar(0.03, Math.random() * 6.283));
    vn.flexed = true;
    e.currentTarget.disabled = true;
    EO.hit('CREAK!', e, 'womp', { c: 'red', size: 28 });
    $('#vn-msg').textContent = 'The cable moved. Measure the mystery load again and compare.';
  });
  $('#vn-reset').addEventListener('click', (e) => { newVna(); EO.hit('RESET!', e, 'pop', { size: 24, c: 'blue' }); drawVn(); });
  newVna();
  const roVn = new ResizeObserver(drawVn);
  roVn.observe(vnHost);

  // ---------- deep-space link ----------
  const F = 8.4e9, LAM = EO.C / F, PT = 10 * Math.log10(22 * 1000), ETA_A = 0.6, AU = 1.495978707e11;
  const gain = (D) => 10 * Math.log10(ETA_A * ((Math.PI * D) / LAM) ** 2);
  const lk = { d: 10 ** 2.2, D: 34, T: 25, R: 10 ** 2.21, won: false, run: false, last: 0, ph: 0 };
  const link = () => {
    const fspl = 20 * Math.log10((4 * Math.PI * lk.d * AU) / LAM);
    const pr = PT + gain(3.7) + gain(lk.D) - fspl;
    const n0 = 10 * Math.log10(EO.KB * lk.T) + 30;
    return { pr, n0, eb: pr - n0 - 10 * Math.log10(lk.R) };
  };
  const lcv = $('#lk-cv');
  const drawLk = () => {
    const { ctx, W, H } = EO.canvas(lcv);
    ctx.fillStyle = '#040817';
    ctx.fillRect(0, 0, W, H);
    const r = EO.rng(7);
    ctx.fillStyle = '#cfe3ff';
    for (let i = 0; i < 60; i++) ctx.fillRect(r() * W, r() * H, 1.2, 1.2);
    const { eb } = link(), ok = eb >= 3;
    const ex = 54, ey = H - 34, px = W - 46, py = 36;
    ctx.fillStyle = '#2a5bd7'; ctx.beginPath(); ctx.arc(ex - 26, H + 20, 70, 0, 6.283); ctx.fill();
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(-0.5);
    ctx.fillStyle = '#e8eef5'; ctx.strokeStyle = '#000'; ctx.lineWidth = 3;
    const ds = 10 + lk.D * 0.4;
    ctx.beginPath(); ctx.moveTo(-ds, -ds * 0.4); ctx.quadraticCurveTo(0, ds * 0.9, ds, -ds * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 9, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.fillStyle = '#d4a017'; ctx.fillRect(px - 6, py + 8, 12, 12);
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -lk.ph * 40;
    ctx.strokeStyle = ok ? 'rgba(93,255,176,.9)' : 'rgba(255,90,110,' + EO.clamp(0.25 + eb / 12, 0.15, 0.8).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px - 10, py + 6); ctx.lineTo(ex + 12, ey - 14); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '22px Bangers, Impact, sans-serif';
    ctx.fillStyle = ok ? '#5dffb0' : '#ff5a6e';
    ctx.fillText(ok ? 'LINK CLOSED!' : 'LOST IN THE NOISE…', W * 0.32, H * 0.5);
    ctx.font = 'bold 12px "Comic Neue", sans-serif';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText(lk.d.toFixed(lk.d < 10 ? 2 : 0) + ' AU', px - 60, py + 4);
  };
  const lkLoop = (now) => { if (!lk.run) return; lk.ph += Math.min(0.05, (now - lk.last) / 1000 || 0.016); lk.last = now; drawLk(); requestAnimationFrame(lkLoop); };
  EO.visible(lcv, (v) => { if (v && !lk.run && !EO.reduced()) { lk.run = true; lk.last = performance.now(); requestAnimationFrame(lkLoop); } if (!v) lk.run = false; });
  const updLk = (user) => {
    const { pr, n0, eb } = link();
    $('#lk-pr').textContent = pr.toFixed(1) + ' dBm';
    $('#lk-n0').textContent = n0.toFixed(1) + ' dBm/Hz';
    $('#lk-eb').innerHTML = '<span class="' + (eb >= 3 ? 'pass' : 'fail') + '">' + eb.toFixed(1) + ' dB</span>';
    if (user && eb >= 3 && lk.d >= 150 && lk.R >= 160 && !lk.won) { lk.won = true; EO.hit('WE HEAR YOU, PROBE!', lcv, 'fanfare', { c: 'green', size: 30 }); EO.done('link'); }
    if (!lk.run) drawLk();
  };
  EO.range('lk-d', (v) => { const d = 10 ** v; return (d < 10 ? d.toFixed(2) : d.toFixed(0)) + ' AU'; }, (v) => { lk.d = 10 ** v; updLk(true); })();
  EO.range('lk-ant', (v) => v.toFixed(0) + ' m', (v) => { lk.D = v; updLk(true); })();
  EO.range('lk-t', (v) => v.toFixed(0) + ' K', (v) => { lk.T = v; updLk(true); })();
  EO.range('lk-r', (v) => { const r = 10 ** v; return r >= 1000 ? (r / 1000).toFixed(r >= 1e4 ? 0 : 1) + ' kbps' : r.toFixed(0) + ' bps'; }, (v) => { lk.R = 10 ** v; updLk(true); })();
  const roLk = new ResizeObserver(drawLk);
  roLk.observe(lcv);

  // ---------- bench budget ----------
  EO.budget($('#bud-rf'), {
    id: 'br', unit: '%',
    fmt: (v) => v.toFixed(2),
    presets: [
      { n: 'Bare source', v: { ref: 0.8, mmr: 2.4, mmd: 3, rep: 0.2, inst: 0.5, lin: 0.3, zero: 0.05, temp: 0.2 } },
      { n: 'Leveled splitter', v: { ref: 0.8, mmr: 0.4, mmd: 0.6, rep: 0.2, inst: 0.5, lin: 0.3, zero: 0.05, temp: 0.2 } }
    ],
    rows: [
      { id: 'ref', n: 'Reference calibration factor', note: 'standard uncertainty', min: 0.1, max: 3, step: 0.05, val: 0.8, f: (v) => v.toFixed(2) + ' %', c: (v) => v },
      { id: 'mmr', n: 'Mismatch, generator to reference', note: 'limit 2|Γg||Γr|, U-shaped', min: 0.1, max: 6, step: 0.05, val: 1.2, f: (v) => '±' + v.toFixed(2) + ' %', c: (v) => v / Math.SQRT2 },
      { id: 'mmd', n: 'Mismatch, generator to device', note: 'limit 2|Γg||Γd|, U-shaped', min: 0.1, max: 6, step: 0.05, val: 1.6, f: (v) => '±' + v.toFixed(2) + ' %', c: (v) => v / Math.SQRT2 },
      { id: 'rep', n: 'Connector repeatability', note: 'Type A, several reconnections', min: 0.02, max: 1.5, step: 0.01, val: 0.2, f: (v) => v.toFixed(2) + ' %', c: (v) => v },
      { id: 'inst', n: 'Power meter instrumentation', note: 'limit, rectangular', min: 0.05, max: 2, step: 0.05, val: 0.5, f: (v) => '±' + v.toFixed(2) + ' %', c: (v) => v / Math.sqrt(3) },
      { id: 'lin', n: 'Sensor linearity', note: 'limit, rectangular', min: 0.02, max: 2, step: 0.02, val: 0.3, f: (v) => '±' + v.toFixed(2) + ' %', c: (v) => v / Math.sqrt(3) },
      { id: 'zero', n: 'Zero and noise', min: 0.01, max: 1, step: 0.01, val: 0.05, f: (v) => v.toFixed(2) + ' %', c: (v) => v },
      { id: 'temp', n: 'Temperature', note: 'limit, rectangular', min: 0.02, max: 1, step: 0.02, val: 0.2, f: (v) => '±' + v.toFixed(2) + ' %', c: (v) => v / Math.sqrt(3) }
    ],
    summary: (uc, cs, di, row) => '<div class="read"><div class="k">Combined u<sub>c</sub></div><div class="v">' + uc.toFixed(2) + ' %</div></div>' +
      '<div class="read hl big"><div class="k">Expanded U, k = 2</div><div class="v">' + (2 * uc).toFixed(2) + ' %</div></div>' +
      '<div class="read"><div class="k">In dB</div><div class="v">± ' + (10 * Math.log10(1 + (2 * uc) / 100)).toFixed(3) + ' dB</div></div>' +
      '<div class="read"><div class="k">Dominant term</div><div class="v" style="font-size:15px">' + row.n + '</div></div>'
  });

  // ---------- RF reflex drill ----------
  const P = EO.pick;
  EO.reflex($('#rx'), [
    () => { const d = P([10, 20, 30, -10, -20]); return { q: d + ' dBm is how much power?', a: 10 ** (d / 10), u: 'mW', x: 'P = 10^(dBm/10) mW.' }; },
    () => { const p = P([2, 10, 100, 1000]); return { q: p + ' mW in dBm?', a: 10 * Math.log10(p), u: 'dBm', x: 'dBm = 10 log₁₀(P / 1 mW).' }; },
    () => { const s = P([1.2, 1.5, 2, 3]); return { q: 'VSWR ' + s + ' : 1. What is |Γ|?', a: (s - 1) / (s + 1), u: '', x: '|Γ| = (VSWR − 1)/(VSWR + 1).' }; },
    () => { const g = P([0.05, 0.1, 0.2, 0.3]); return { q: '|Γ| = ' + g + '. Return loss?', a: -20 * Math.log10(g), u: 'dB', x: 'RL = −20 log₁₀|Γ|.' }; },
    () => { const a = P([1.2, 1.5]), b = P([1.2, 1.5, 2]); return { q: 'Source VSWR ' + a + ', sensor VSWR ' + b + '. Mismatch limit?', a: 2 * g2(a) * g2(b) * 100, u: '%', x: '±2|Γg||ΓL|.' }; },
    () => { const f = P([1, 3, 10, 30]); return { q: 'Free-space wavelength at ' + f + ' GHz?', a: 30 / f, u: 'cm', x: 'λ = c/f: 30 cm at 1 GHz.' }; },
    () => { const r = P([2, 4, 100, 1000]); return { q: 'A power ratio of ' + r + ' in dB?', a: 10 * Math.log10(r), u: 'dB', x: '10 log₁₀ of the power ratio.' }; },
    () => { const r = P([2, 10, 100]); return { q: 'A voltage ratio of ' + r + ' (same impedance) in dB?', a: 20 * Math.log10(r), u: 'dB', x: '20 log₁₀ of the voltage ratio.' }; },
    () => { const a = P([1, 2, 4]); return { q: 'A U-shaped mismatch limit of ±' + a + ' %. Standard uncertainty?', a: a / Math.SQRT2, u: '%', x: 'Divide an arcsine limit by √2.' }; },
    () => { const y = P([10, 20, 30]); return { q: 'ENR 15 dB, measured Y = ' + y + ' (linear). Noise figure?', a: 15 - 10 * Math.log10(y - 1), u: 'dB', x: 'NF = ENR − 10 log₁₀(Y − 1).' }; },
    () => { const d = P([1, 10]); return { q: 'Free-space path loss at 1 GHz over ' + d + ' km?', a: 20 * Math.log10((4 * Math.PI * d * 1000) / 0.2998), u: 'dB', x: 'FSPL = 20 log₁₀(4πd/λ).' }; },
    () => { const g = P([0.1, 0.2, 0.3]); return { q: '|Γ| = ' + g + '. Mismatch loss?', a: -10 * Math.log10(1 - g * g), u: 'dB', x: '−10 log₁₀(1 − |Γ|²).' }; }
  ], { goal: 'reflex', bestKey: 'rxBest' });

  EO.renderProgress();
}
