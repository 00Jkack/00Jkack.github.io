/* The inch: definitions, heterodyne, air index, fringe reader, thermal, budget, chain */
{
  const { $, $$, sci, fx, grp, sg } = EO;
  const L = 25.4e6; // nm
  const STD = { t: 20, p: 101325, rh: 50 };

  // ---------- generic uncertainty budget (also used by the mile) ----------
  EO.budget = (host, cfg) => {
    const vals = {};
    cfg.rows.forEach((r) => (vals[r.id] = r.val));
    let h = '';
    if (cfg.presets) h += '<div class="row"><span class="small mut">Presets:</span>' + cfg.presets.map((p, i) => '<button class="btn" data-p="' + i + '">' + p.n + '</button>').join('') + '</div>';
    if (cfg.extra) h += cfg.extra;
    h += '<div class="bud"><div class="br hd"><span>Source</span><span>Standard uncertainty</span><span>Share of variance</span><span style="text-align:right">' + cfg.unit + '</span></div>';
    // sliders are logarithmic unless a row says lin (or its range starts at zero)
    const isLog = (r) => !r.lin && r.min > 0;
    const toIn = (r, v) => (isLog(r) ? Math.log10(v) : v);
    const fromIn = (r, x) => (isLog(r) ? +(10 ** x).toPrecision(3) : x);
    cfg.rows.forEach((r) => {
      const lg = isLog(r);
      h += '<div class="br" data-r="' + r.id + '"><div class="nm">' + r.n + (r.note ? '<small>' + r.note + '</small>' : '') + '</div><div class="inp">' +
        (r.fixed ? '<span class="small mut">fixed</span>' : '<input type="range" aria-label="' + r.n + '" id="' + cfg.id + '-' + r.id + '" min="' + toIn(r, r.min) + '" max="' + toIn(r, r.max) + '" step="' + (lg ? 0.01 : r.step) + '" value="' + toIn(r, r.val) + '">') +
        '<output></output></div><div class="bar"><i></i></div><div class="val"></div></div>';
    });
    h += '</div><div class="reads" id="' + cfg.id + '-sum"></div>';
    host.innerHTML = h;
    const update = () => {
      const ctx = cfg.ctx ? cfg.ctx() : {};
      const cs = cfg.rows.map((r) => Math.abs(r.c(vals[r.id], ctx, vals)));
      const v2 = cs.reduce((a, c) => a + c * c, 0);
      const uc = Math.sqrt(v2);
      const mx = Math.max(...cs);
      const di = cs.indexOf(mx);
      cfg.rows.forEach((r, i) => {
        const row = host.querySelector('[data-r="' + r.id + '"]');
        row.querySelector('output').textContent = r.f(vals[r.id], ctx);
        const share = v2 ? (100 * cs[i] * cs[i]) / v2 : 0;
        row.querySelector('.bar i').style.width = share.toFixed(1) + '%';
        row.querySelector('.bar').title = share.toFixed(1) + ' % of variance';
        row.querySelector('.val').textContent = cfg.fmt(cs[i]);
        row.classList.toggle('dom', i === di && cs[i] > 0);
        row.style.opacity = r.off && r.off(ctx) ? 0.45 : 1;
      });
      host.querySelector('#' + cfg.id + '-sum').innerHTML = cfg.summary(uc, cs, di, cfg.rows[di]);
      if (cfg.onChange) cfg.onChange(uc, cs, di);
    };
    host.addEventListener('input', (e) => {
      const inp = e.target.closest('input[type=range]');
      if (!inp || !inp.id.startsWith(cfg.id + '-')) return;
      const id = inp.id.slice(cfg.id.length + 1);
      vals[id] = fromIn(cfg.rows.find((r) => r.id === id), +inp.value);
      update();
    });
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      Object.assign(vals, cfg.presets[+b.dataset.p].v);
      cfg.rows.forEach((r) => { const inp = document.getElementById(cfg.id + '-' + r.id); if (inp) inp.value = toIn(r, vals[r.id]); });
      update();
    });
    update();
    return { update, vals };
  };

  // ---------- step 0: definitions ----------
  const lamStd = EO.I2.lam / EO.edlen(EO.I2.lam, STD.t, STD.p, STD.rh);
  $('#def-reads').innerHTML = [
    ['Light crosses one inch in', fx((EO.INCH / EO.C) * 1e12, 3) + ' ps'],
    ['That is, in cesium periods', fx((EO.INCH / EO.C) * EO.DNU, 4)],
    ['Half-waves of HeNe red in air', grp((2 * L) / lamStd, 0)]
  ].map((r, i) => '<div class="read' + (i === 2 ? ' hl' : '') + '"><div class="k">' + r[0] + '</div><div class="v">' + r[1] + '</div></div>').join('');

  // ---------- steps 1-2: heterodyne ----------
  const hetCv = $('#het-cv');
  let het = 2.4, hetT = 0;
  // visible beat: envelope cycles across the canvas (log-compressed), also used as the audible wobble rate in Hz
  const kOf = (v) => (Math.abs(v) < 0.05 ? 0 : Math.sign(v) * Math.min(8, 0.6 + 2.2 * Math.log10(1 + Math.abs(v))));
  const drawHet = () => {
    const { ctx, W, H } = EO.canvas(hetCv);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, W, H);
    const f1 = 52;
    const k = kOf(het);
    const f2 = f1 + k;
    const F1 = 1.5, F2 = F1 + Math.abs(k) * 0.5; // temporal rates: the envelope drifts at the beat
    const mid = H / 2 + 10, A = H * 0.16;
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = 'rgba(255,70,60,.95)';
    ctx.beginPath();
    for (let x = 0; x <= W; x++) {
      const u = x / W;
      const y = mid - (A * (Math.sin(2 * Math.PI * (f1 * u - F1 * hetT)) + Math.sin(2 * Math.PI * (f2 * u - F2 * hetT))));
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,120,.95)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    [1, -1].forEach((sgn) => {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 2) {
        const y = mid - sgn * 2 * A * Math.abs(Math.cos(Math.PI * ((f2 - f1) * (x / W) - (F2 - F1) * hetT)));
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.font = 'bold 13px "Comic Neue", "Comic Sans MS", sans-serif';
    ctx.fillText('Photodiode signal: iodine + lab laser', 10, 18);
    ctx.textAlign = 'right';
    ctx.fillText(k === 0 ? 'No beat: same frequency' : 'Envelope = beat at ' + Math.abs(het).toFixed(Math.abs(het) < 10 ? 3 : 1) + ' MHz', W - 10, 18);
    ctx.textAlign = 'left';
  };
  const updHet = EO.range('het-df', (v) => sg(v, 1) + ' MHz', (v) => {
    het = v;
    const rel = (v * 1e6) / EO.I2.f;
    $('#het-beat').textContent = Math.abs(v).toFixed(3) + ' MHz';
    $('#het-rel').textContent = sci(rel, 2);
    $('#het-lam').textContent = ((EO.C / (EO.I2.f + v * 1e6)) * 1e9).toFixed(8) + ' nm';
    $('#het-err').textContent = fx(Math.abs(rel * L), 2) + ' nm';
    if (hearing) hearing.o2.frequency.setTargetAtTime(440 + Math.abs(kOf(v)), hearing.c.currentTime, 0.05);
    drawHet();
  });
  // hear the beat: two tones whose wobble rate follows the offset
  let hearing = null;
  const lbtn = $('#het-listen');
  const stopHear = () => {
    if (!hearing) return;
    const { o1, o2, g, c } = hearing;
    g.gain.setTargetAtTime(0, c.currentTime, 0.04);
    setTimeout(() => { try { o1.stop(); o2.stop(); } catch (e) { /* already stopped */ } }, 300);
    hearing = null;
    lbtn.setAttribute('aria-pressed', 'false');
    lbtn.textContent = 'Listen to the beat';
  };
  lbtn.addEventListener('click', (e) => {
    if (hearing) { stopHear(); return; }
    const c = EO.audioCtx();
    if (!c) return;
    const g = c.createGain();
    g.gain.value = 0;
    g.connect(c.destination);
    g.gain.setTargetAtTime(0.08, c.currentTime, 0.06);
    const o1 = c.createOscillator(), o2 = c.createOscillator();
    o1.frequency.value = 440;
    o2.frequency.value = 440 + Math.abs(kOf(het));
    o1.connect(g);
    o2.connect(g);
    o1.start();
    o2.start();
    hearing = { o1, o2, g, c };
    lbtn.setAttribute('aria-pressed', 'true');
    lbtn.textContent = 'Stop listening';
    EO.sfx('WUB-WUB!', e, { c: 'blue' });
  });
  EO.seg($('#het-pre'), (v) => { updHet.el.value = v; updHet(); });
  updHet();
  const roHet = new ResizeObserver(drawHet);
  roHet.observe(hetCv);
  // animate the beat while it is on screen; stop sound when it scrolls away
  let hetRun = false, hetLast = 0, wubAt = 0;
  const hetLoop = (now) => {
    if (!hetRun) return;
    hetT += Math.min(0.05, (now - hetLast) / 1000);
    hetLast = now;
    drawHet();
    const b = Math.abs(kOf(het));
    if (hearing && b > 0.3 && hetT - wubAt > Math.max(1.6, 2 / b)) {
      wubAt = hetT;
      const r = hetCv.getBoundingClientRect();
      EO.sfx('WUB', { x: r.left + r.width * (0.2 + Math.random() * 0.6), y: r.top + r.height * 0.55 }, { size: 22, c: 'blue' });
    }
    requestAnimationFrame(hetLoop);
  };
  EO.visible(hetCv, (v) => {
    if (v && !hetRun && !EO.reduced()) { hetRun = true; hetLast = performance.now(); requestAnimationFrame(hetLoop); }
    if (!v) { hetRun = false; stopHear(); }
  });

  // ---------- step 3: air ----------
  const air = { t: 20, p: 1013.25, rh: 50 };
  const updAir = () => {
    const n = EO.edlen(EO.I2.lam, air.t, air.p * 100, air.rh);
    const n0 = EO.edlen(EO.I2.lam, STD.t, STD.p, STD.rh);
    const lam = EO.I2.lam / n;
    const shift = ((n0 - n) / n) * 1e6; // ppm change of wavelength vs reference
    $('#air-n').textContent = sci(n - 1, 5);
    $('#air-lam').textContent = lam.toFixed(5) + ' nm';
    $('#air-fr').textContent = grp((2 * L) / lam, 1);
    $('#air-ppm').textContent = sg(shift, 2) + ' ppm';
    const dT = Math.abs(EO.edlen(EO.I2.lam, air.t + 0.5, air.p * 100, air.rh) - EO.edlen(EO.I2.lam, air.t - 0.5, air.p * 100, air.rh)) * 1e6;
    const dP = Math.abs(EO.edlen(EO.I2.lam, air.t, air.p * 100 + 50, air.rh) - EO.edlen(EO.I2.lam, air.t, air.p * 100 - 50, air.rh)) * 1e6;
    const dH = Math.abs(EO.edlen(EO.I2.lam, air.t, air.p * 100, air.rh + 5) - EO.edlen(EO.I2.lam, air.t, air.p * 100, air.rh - 5)) * 1e6 / 10;
    $('#air-rules').innerHTML = [
      ['Air temperature', dT.toFixed(2) + ' ppm per °C'],
      ['Pressure', dP.toFixed(3) + ' ppm per hPa'],
      ['Humidity', dH.toFixed(4) + ' ppm per % RH'],
      ['On a 1 in block', '1 ppm = 1 µin']
    ].map((r) => '<li><span>' + r[0] + '</span><b>' + r[1] + '</b></li>').join('');
    const bars = [
      ['Forgot air entirely', (n - 1) * 1e6],
      ['Used reference air, not yours', Math.abs(shift)],
      ['Air thermometer off 1 °C', dT],
      ['Barometer off 1 hPa', dP],
      ['Iodine laser uncertainty', EO.I2.ur * 1e6]
    ];
    const lo = -5, hi = 3;
    $('#air-bars').innerHTML = bars.map((b) => {
      const w = b[1] > 0 ? EO.clamp(((Math.log10(b[1]) - lo) / (hi - lo)) * 100, 1, 100) : 0;
      return '<div class="hb"><span>' + b[0] + '</span><span class="tr"><i style="width:' + w + '%;background:var(--red)"></i></span><span class="vv">' + (b[1] < 0.01 ? sci(b[1], 1) : b[1].toFixed(b[1] < 10 ? 2 : 0)) + ' µin</span></div>';
    }).join('');
  };
  const rT = EO.range('air-t', (v) => v.toFixed(2) + ' °C', (v) => { air.t = v; updAir(); });
  const rP = EO.range('air-p', (v) => v.toFixed(1) + ' hPa', (v) => { air.p = v; updAir(); });
  const rH = EO.range('air-rh', (v) => v.toFixed(0) + ' %', (v) => { air.rh = v; updAir(); });
  const setAir = (t, p, h) => { rT.el.value = t; rP.el.value = p; rH.el.value = h; rT(); rP(); rH(); };
  $('#air-std').addEventListener('click', () => setAir(20, 1013.25, 50));
  $('#air-hill').addEventListener('click', () => setAir(20, 835, 30));
  rT(); rP(); rH();

  // ---------- step 4: fringe reader and exact fractions ----------
  const lines = [
    { n: '633 nm red', v: 632.99121, rgb: [255, 45, 35] },
    { n: '612 nm orange', v: 611.9700, rgb: [255, 140, 20] },
    { n: '543 nm green', v: 543.5161, rgb: [70, 255, 100] }
  ].map((l) => ({ ...l, a: l.v / EO.edlen(l.v, STD.t, STD.p, STD.rh) }));
  const frac = (x) => x - Math.floor(x);
  let fr = { cur: 0, reads: [0.5, 0.5, 0.5], delta: 0, peek: false, solved: null };
  const newBlock = () => {
    fr.delta = Math.round((Math.random() * 2 - 1) * 250 * 10) / 10;
    fr.reads = [0.5, 0.5, 0.5];
    fr.peek = false;
    fr.solved = null;
    $('#fr-read').value = 0.5;
    $('#fr-read').dispatchEvent(new Event('input'));
    $('#fr-msg').textContent = 'A new block is on the platen. Its nominal size is 1 in; its true deviation is somewhere within about ±0.25 µm.';
    renderFrTable();
  };
  const trueEps = (i) => frac((2 * (L + fr.delta)) / lines[i].a);
  const frCv = $('#fr-cv');
  const drawFr = () => {
    const { ctx, W, H, dpr } = EO.canvas(frCv);
    const ln = lines[fr.cur];
    const S = 26, tilt = 0.12, eps = trueEps(fr.cur);
    const bx0 = W * 0.36, bx1 = W * 0.64, by0 = H * 0.12, by1 = H * 0.88;
    const pw = frCv.width, ph = frCv.height;
    const img = ctx.createImageData(pw, ph);
    const d = img.data;
    for (let py = 0; py < ph; py++) {
      const y = py / dpr;
      for (let px = 0; px < pw; px++) {
        const x = px / dpr;
        const inB = x >= bx0 && x <= bx1 && y >= by0 && y <= by1;
        const ph0 = (y + x * tilt) / S + (inB ? eps : 0);
        let I = Math.cos(Math.PI * ph0);
        I = I * I;
        const shade = inB ? 0.95 : 0.8;
        const o = (py * pw + px) * 4;
        d[o] = ln.rgb[0] * I * shade + 6;
        d[o + 1] = ln.rgb[1] * I * shade + 7;
        d[o + 2] = ln.rgb[2] * I * shade + 10;
        d[o + 3] = 255;
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
    // guides at user reading
    const ue = fr.reads[fr.cur];
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx0, by0, bx1 - bx0, by1 - by0);
    ctx.clip();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let m = -4; m < H / S + 6; m++) {
      ctx.beginPath();
      // dark where (y + x*tilt)/S + eps = m + 0.5
      ctx.moveTo(bx0, (m + 0.5 - ue) * S - bx0 * tilt);
      ctx.lineTo(bx1, (m + 0.5 - ue) * S - bx1 * tilt);
      ctx.stroke();
    }
    ctx.restore();
    ctx.setLineDash([]);
    ctx.font = 'bold 13px "Comic Neue", "Comic Sans MS", sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(6, 6, 74, 22);
    ctx.fillRect(W - 112, 6, 106, 22);
    ctx.fillStyle = '#fff';
    ctx.fillText('Platen', 14, 22);
    ctx.textAlign = 'right';
    ctx.fillText('Block top face', W - 14, 22);
    ctx.textAlign = 'left';
  };
  const renderFrTable = () => {
    const t = $('#fr-table');
    if (fr.solved) {
      const { cands, best } = fr.solved;
      t.innerHTML = '<thead><tr><th>Candidate deviation</th><th class="num">ε orange</th><th class="num">ε green</th><th class="num">Mismatch</th></tr></thead><tbody>' +
        cands.map((c, i) => '<tr' + (i === best ? ' style="font-weight:600;background:color-mix(in oklab,var(--red) 10%,transparent)"' : '') + '><td>' + sg(c.dev, 0) + ' nm' + (i === best ? ' ← best' : '') + '</td><td class="num">' + c.e1.toFixed(2) + '</td><td class="num">' + c.e2.toFixed(2) + '</td><td class="num">' + c.mis.toFixed(3) + '</td></tr>').join('') + '</tbody>';
      return;
    }
    t.innerHTML = '<thead><tr><th>Line</th><th class="num">λ in air, nm</th><th class="num">Your ε</th><th class="num">True ε</th></tr></thead><tbody>' +
      lines.map((l, i) => '<tr><td>' + l.n + '</td><td class="num">' + l.a.toFixed(4) + '</td><td class="num">' + fr.reads[i].toFixed(2) + '</td><td class="num">' + (fr.peek ? trueEps(i).toFixed(2) : '?') + '</td></tr>').join('') + '</tbody>';
  };
  EO.range('fr-read', (v) => v.toFixed(2), (v) => { fr.reads[fr.cur] = v; if (fr.solved) fr.solved = null; renderFrTable(); drawFr(); });
  EO.seg($('#fr-lam'), (v) => { fr.cur = +v; $('#fr-read').value = fr.reads[fr.cur]; $('#fr-read').dispatchEvent(new Event('input')); });
  $('#fr-peek').addEventListener('click', () => { fr.peek = true; fr.solved = null; renderFrTable(); });
  $('#fr-new').addEventListener('click', newBlock);
  $('#fr-solve').addEventListener('click', () => {
    const r = lines[0].a;
    const N0 = Math.floor((2 * L) / r);
    const cands = [];
    for (let N = N0 - 4; N <= N0 + 4; N++) {
      const Lc = ((N + fr.reads[0]) * r) / 2;
      const e1 = frac((2 * Lc) / lines[1].a), e2 = frac((2 * Lc) / lines[2].a);
      const dd = (a, b) => { const x = Math.abs(a - b); return Math.min(x, 1 - x); };
      cands.push({ dev: Lc - L, e1, e2, mis: dd(e1, fr.reads[1]) + dd(e2, fr.reads[2]) });
    }
    let best = 0;
    cands.forEach((c, i) => { if (c.mis < cands[best].mis) best = i; });
    fr.solved = { cands, best };
    renderFrTable();
    const err = cands[best].dev - fr.delta;
    const ok = Math.abs(err) < 40;
    $('#fr-msg').innerHTML = 'Best fit: L = 25.4 mm ' + sg(cands[best].dev, 1) + ' nm (' + sg(cands[best].dev / 25.4, 2) + ' µin). True: ' + sg(fr.delta, 1) + ' nm. ' +
      (ok ? '<span class="pass">✓ Right fringe order. Residual ' + fx(Math.abs(err), 1) + ' nm comes from your fraction readings.</span>' : '<span class="fail">✗ Wrong fringe order: off by about ' + Math.round(err / (r / 2)) + ' half-waves. Re-read the fractions; a few hundredths matter.</span>');
    EO.hit(ok ? 'BINGO!' : 'BONK!', '#fr-solve', ok ? 'ding' : 'bonk', { c: ok ? 'green' : 'red' });
    if (ok) EO.done('fringe');
  });
  const roFr = new ResizeObserver(drawFr);
  roFr.observe(frCv);
  newBlock();

  // ---------- step 5: thermal ----------
  const th = { a: 11.5, t: 20.3 };
  const thHost = $('#th-fig');
  const thSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  thHost.appendChild(thSvg);
  let thHold = false, thLoop = false, thCancel = false, thHot = false, thLast = 0;
  const drawTh = () => {
    const W = thHost.clientWidth, H = thHost.clientHeight;
    if (!W) return;
    const dT = th.t - 20;
    const dL = th.a * 1e-6 * dT * L;
    const base = W * 0.6, x0 = W * 0.08, X = 500;
    const grow = (dL / L) * base * X;
    const y = 50, h = 58;
    const warm = EO.clamp(Math.abs(dT) * 9, 6, 72).toFixed(0);
    let s = '';
    if (dT > 0.4) {
      for (let i = 0; i < Math.min(5, Math.ceil(dT)); i++) {
        const x = x0 + base * (0.14 + i * 0.18);
        s += '<path d="M' + x.toFixed(1) + ',' + (y - 6) + ' q7,-9 0,-18 q-7,-9 0,-18" fill="none" stroke="var(--red)" stroke-width="3" stroke-linecap="round" opacity="' + Math.min(1, dT / 3).toFixed(2) + '"/>';
      }
    }
    s += '<rect x="' + x0 + '" y="' + y + '" width="' + Math.max(4, base + grow).toFixed(1) + '" height="' + h + '" rx="3" style="fill:color-mix(in oklab,' + (dT >= 0 ? 'var(--red)' : 'var(--blue)') + ' ' + warm + '%,var(--pan2));stroke:var(--ink);stroke-width:3"/>';
    s += '<rect x="' + x0 + '" y="' + y + '" width="' + base + '" height="' + h + '" rx="3" style="fill:none;stroke:var(--ink);stroke-width:2;stroke-dasharray:6 4"/>';
    if (thHold) {
      for (let i = 0; i < 4; i++) {
        const fx0 = x0 + base * 0.3 + i * 17;
        s += '<rect x="' + fx0.toFixed(1) + '" y="' + (y - 16) + '" width="15" height="40" rx="7.5" style="fill:#f2c49b;stroke:#111014;stroke-width:2.5"/>';
      }
      s += '<path d="M' + (x0 + base * 0.3 - 4).toFixed(1) + ',' + (y - 10) + ' q-20,-14 -34,-6" fill="none" stroke="#111014" stroke-width="2.5"/>';
    }
    s += '<text x="' + (x0 + 10) + '" y="' + (y + 35) + '" class="lab">' + th.t.toFixed(2) + ' °C</text>';
    s += '<text x="' + (x0 + base) + '" y="' + (y + h + 20) + '" text-anchor="middle">20 °C length</text>';
    s += '<text x="' + x0 + '" y="' + (H - 8) + '">Change drawn 500 times larger than life</text>';
    thSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    thSvg.innerHTML = s;
    $('#th-dl').textContent = sg(dL, 1) + ' nm';
    $('#th-uin').textContent = sg(dL / 25.4, 2) + ' µin';
    $('#th-ppm').textContent = sg(th.a * dT, 2) + ' ppm';
  };
  const thSlider = $('#th-t');
  const setTh = (t) => { th.t = t; thSlider.value = t.toFixed(2); thSlider.closest('.ctl').querySelector('output').textContent = t.toFixed(2) + ' °C'; drawTh(); };
  const thMsg = (h) => { $('#th-msg').innerHTML = h; };
  // hold the block: it warms toward hand temperature; let go and it soaks back toward 20 °C (time sped up)
  const thStep = (now) => {
    if (thCancel && !thHold) { thLoop = false; thCancel = false; return; }
    const dt = Math.min(0.1, (now - thLast) / 1000 || 0.016);
    thLast = now;
    const target = thHold ? 32 : 20, tau = thHold ? 9 : 18;
    const t = th.t + (target - th.t) * (1 - Math.exp(-dt / tau));
    setTh(t);
    const uin = (th.a * (t - 20)).toFixed(1);
    if (thHold) {
      thMsg('<b>Holding:</b> the block is at ' + t.toFixed(2) + ' °C, ' + sg(t - 20, 2) + ' °C warm, so it has grown ' + uin + ' µin.');
      if (!thHot && t > 21) { thHot = true; EO.hit('TOO HOT!', thHost, 'sizzle', { c: 'red' }); }
    } else thMsg('<b>Soaking back:</b> ' + t.toFixed(2) + ' °C, still ' + uin + ' µin long. Real blocks take tens of minutes; this is sped up.');
    if (thHold || Math.abs(t - 20) > 0.01) requestAnimationFrame(thStep);
    else { thLoop = false; setTh(20); thMsg('<b>Back at 20 °C.</b> Handle blocks with gloves or tongs, and let them soak before you measure.'); }
  };
  const holdOn = (at) => {
    if (thHold) return;
    thHold = true;
    thCancel = false;
    thHot = th.t > 21;
    thHost.classList.add('on');
    EO.hit('GRAB!', at || thHost, 'pop', { c: 'red', size: 28 });
    if (!thLoop) { thLoop = true; thLast = performance.now(); requestAnimationFrame(thStep); }
  };
  const holdOff = () => { if (!thHold) return; thHold = false; thHost.classList.remove('on'); drawTh(); };
  thHost.addEventListener('pointerdown', (e) => { e.preventDefault(); try { thHost.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } holdOn(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => thHost.addEventListener(ev, holdOff));
  thHost.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); holdOn(); } });
  thHost.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') holdOff(); });
  EO.range('th-t', (v) => v.toFixed(2) + ' °C', (v) => { th.t = v; if (thLoop) thCancel = true; drawTh(); })();
  $('#th-mat').addEventListener('change', (e) => { th.a = +e.target.value; drawTh(); });
  const roTh = new ResizeObserver(drawTh);
  roTh.observe(thHost);

  // ---------- step 6: inch budget ----------
  const half = lamStd / 2;
  EO.inchU = 36;
  EO.budget($('#bud-inch'), {
    id: 'bi', unit: 'nm',
    fmt: (v) => (v < 1 ? v.toFixed(2) : v.toFixed(1)),
    presets: [
      { n: 'NIST-class lab', v: { lam: 1, tair: 0.01, pair: 0.05, rh: 2, tblk: 0.005, alpha: 0.2, frac: 0.005, wring: 3, obl: 0.5, rep: 2 } },
      { n: 'Good working lab', v: { lam: 10, tair: 0.05, pair: 0.3, rh: 5, tblk: 0.05, alpha: 0.5, frac: 0.02, wring: 5, obl: 1, rep: 5 } },
      { n: 'No thermal soak', v: { lam: 10, tair: 0.2, pair: 0.3, rh: 5, tblk: 0.3, alpha: 0.5, frac: 0.02, wring: 5, obl: 1, rep: 8 } }
    ],
    rows: [
      { id: 'lam', n: 'Laser vacuum wavelength', note: 'stabilized HeNe', min: 0.1, max: 100, step: 0.1, val: 10, f: (v) => sci(v * 1e-9, 1), c: (v) => v * 1e-9 * L },
      { id: 'tair', n: 'Air thermometer', note: '0.93 ppm per °C', min: 0.005, max: 0.5, step: 0.005, val: 0.05, f: (v) => v.toFixed(3) + ' °C', c: (v) => 0.93e-6 * v * L },
      { id: 'pair', n: 'Barometer', note: '0.27 ppm per hPa', min: 0.02, max: 2, step: 0.01, val: 0.3, f: (v) => v.toFixed(2) + ' hPa', c: (v) => 0.268e-6 * v * L },
      { id: 'rh', n: 'Hygrometer', note: '0.0085 ppm per % RH', min: 0.5, max: 20, step: 0.5, val: 5, f: (v) => v.toFixed(1) + ' %', c: (v) => 0.0085e-6 * v * L },
      { id: 'edl', n: 'Edlén equation itself', note: 'about 2 × 10⁻⁸', fixed: true, val: 2e-8, f: () => '2 × 10⁻⁸', c: (v) => v * L },
      { id: 'tblk', n: 'Block thermometer', note: '11.5 ppm per °C for steel', min: 0.002, max: 0.5, step: 0.001, val: 0.05, f: (v) => v.toFixed(3) + ' °C', c: (v) => 11.5e-6 * v * L },
      { id: 'alpha', n: 'Expansion coefficient α', note: 'block at 20.3 °C', min: 0.05, max: 1.5, step: 0.05, val: 0.5, f: (v) => v.toFixed(2) + ' ppm/°C', c: (v) => v * 1e-6 * 0.3 * L },
      { id: 'frac', n: 'Fringe fraction reading', note: '1 fringe = ' + half.toFixed(1) + ' nm', min: 0.002, max: 0.1, step: 0.001, val: 0.02, f: (v) => v.toFixed(3) + ' fr', c: (v) => v * half },
      { id: 'wring', n: 'Phase and wringing film', min: 1, max: 30, step: 0.5, val: 5, f: (v) => v.toFixed(1) + ' nm', c: (v) => v },
      { id: 'obl', n: 'Obliquity, aperture', min: 0.1, max: 5, step: 0.1, val: 1, f: (v) => v.toFixed(1) + ' nm', c: (v) => v },
      { id: 'rep', n: 'Repeatability, Type A', note: 'std. dev. of the mean', min: 1, max: 30, step: 0.5, val: 5, f: (v) => v.toFixed(1) + ' nm', c: (v) => v }
    ],
    summary: (uc, cs, di, row) => {
      const U = 2 * uc;
      return '<div class="read"><div class="k">Combined u<sub>c</sub></div><div class="v">' + uc.toFixed(1) + ' nm</div></div>' +
        '<div class="read hl big"><div class="k">Expanded U, k = 2</div><div class="v">' + U.toFixed(1) + ' nm</div></div>' +
        '<div class="read"><div class="k">In microinches</div><div class="v ' + (U < 25.4 ? 'pass' : '') + '">' + (U / 25.4).toFixed(2) + ' µin</div></div>' +
        '<div class="read"><div class="k">Dominant term</div><div class="v" style="font-size:15px">' + row.n + '</div></div>';
    },
    onChange: (uc) => { EO.inchU = 2 * uc; if (2 * uc < 25.4) EO.done('inchbudget'); if (EO.updChain) EO.updChain(); }
  });

  // ---------- step 7: chain ----------
  const ch = { comp: 15, def: 8, res: 50, rep: 20 };
  $('#chain-inch').innerHTML =
    '<div class="ctl"><label for="ch-comp">Comparator u</label><input type="range" id="ch-comp" min="2" max="60" step="0.5" value="15"><output></output></div>' +
    '<div class="ctl"><label for="ch-def">Probe deformation u</label><input type="range" id="ch-def" min="1" max="40" step="0.5" value="8"><output></output></div>' +
    '<div class="row"><span class="small mut">Micrometer resolution:</span><div class="seg" id="ch-res"><button data-v="100">0.0001 in</button><button data-v="50" aria-pressed="true">0.00005 in</button><button data-v="10">0.00001 in</button></div></div>' +
    '<div class="ctl"><label for="ch-rep">Micrometer repeatability</label><input type="range" id="ch-rep" min="2" max="60" step="1" value="20"><output></output></div>' +
    '<div class="links" id="ch-links" style="margin-top:12px"></div><p class="note" style="margin-top:10px">Master U comes live from your Step 6 budget. Tolerances are sample values: working block ±8 µin, micrometer ±100 µin (0.0001 in).</p>';
  EO.updChain = () => {
    const Um = EO.inchU;
    const Uw = 2 * Math.sqrt((Um / 2) ** 2 + ch.comp ** 2 + ch.def ** 2);
    const ures = (ch.res * 25.4) / Math.sqrt(12), urep = ch.rep * 25.4;
    const Uu = 2 * Math.sqrt((Uw / 2) ** 2 + ures ** 2 + urep ** 2);
    const tw = 8 * 25.4, tu = 100 * 25.4;
    const TURw = tw / Uw, TURu = tu / Uu;
    const mx = Math.max(Um, Uw, Uu);
    const row = (n, note, U, tur) => '<div class="link"><div class="t">' + n + '<small>' + note + '</small></div><div class="lbar"><i style="width:' + Math.max(1.5, (100 * U) / mx).toFixed(1) + '%"></i></div><div class="s">U = ' + (U / 25.4).toFixed(2) + ' µin' +
      (tur ? '<br><span class="' + (tur >= 4 ? 'pass' : 'fail') + '">' + (tur >= 4 ? '✓' : '✗') + ' TUR ' + tur.toFixed(1) + ' : 1</span>' : '<br><span class="mut">from Step 6</span>') + '</div></div>';
    $('#ch-links').innerHTML =
      row('Master block', 'interferometry', Um, 0) +
      row('Working block', 'comparator vs master, + comparator and probe terms', Uw, TURw) +
      row('Micrometer', 'vs working blocks, + its own resolution and repeatability', Uu, TURu);
    if (TURw >= 4 && TURu >= 4) EO.done('chain');
  };
  EO.range('ch-comp', (v) => v.toFixed(1) + ' nm', (v) => { ch.comp = v; EO.updChain(); })();
  EO.range('ch-def', (v) => v.toFixed(1) + ' nm', (v) => { ch.def = v; EO.updChain(); })();
  EO.range('ch-rep', (v) => v.toFixed(0) + ' µin', (v) => { ch.rep = v; EO.updChain(); })();
  EO.seg($('#ch-res'), (v) => { ch.res = +v; EO.updChain(); });
  EO.updChain();
  EO.onTheme(() => { drawTh(); });
}
