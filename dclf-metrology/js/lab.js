/* DC/LF lab, part 1: Tesla cover, the cases, Ohm's law sparker, Zener drift predictor, Kelvin wiring and the Wheatstone bridge */
{
  const { $, $$, sci, fx, sg, esc } = EO;

  // ---------- lightning helpers (shared with part 2) ----------
  const boltPts = (x0, y0, x1, y1, rough, depth) => {
    const out = [[x0, y0]];
    const rec = (ax, ay, bx, by, r, d) => {
      if (d === 0) { out.push([bx, by]); return; }
      const mx = (ax + bx) / 2 + (Math.random() - 0.5) * r, my = (ay + by) / 2 + (Math.random() - 0.5) * r;
      rec(ax, ay, mx, my, r / 2, d - 1);
      rec(mx, my, bx, by, r / 2, d - 1);
    };
    rec(x0, y0, x1, y1, rough, depth);
    return out;
  };
  const drawBolt = (ctx, pts, w, glow) => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = glow || '#6fe6ff';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(111,230,255,.95)';
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, w / 2.5);
    ctx.stroke();
    ctx.restore();
  };
  const drawCoil = (ctx, W, H, scale = 1) => {
    const cx = W * 0.5, gy = H * 0.92, top = H * 0.36, cw = Math.max(26, W * 0.075) * scale;
    ctx.fillStyle = '#0d0a22';
    ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = '#2b2a35';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.fillRect(cx - cw * 1.6, gy - 22, cw * 3.2, 22);
    ctx.strokeRect(cx - cw * 1.6, gy - 22, cw * 3.2, 22);
    const g = ctx.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
    g.addColorStop(0, '#7a4a1d'); g.addColorStop(0.5, '#d9954d'); g.addColorStop(1, '#7a4a1d');
    ctx.fillStyle = g;
    ctx.fillRect(cx - cw / 2, top, cw, gy - 22 - top);
    ctx.strokeRect(cx - cw / 2, top, cw, gy - 22 - top);
    ctx.strokeStyle = 'rgba(60,30,10,.7)';
    ctx.lineWidth = 1;
    for (let y = top + 6; y < gy - 24; y += 5) { ctx.beginPath(); ctx.moveTo(cx - cw / 2, y); ctx.lineTo(cx + cw / 2, y); ctx.stroke(); }
    const ty = top - 8, rx = cw * 1.9, ry = Math.max(10, H * 0.045);
    const tg = ctx.createLinearGradient(0, ty - ry, 0, ty + ry);
    tg.addColorStop(0, '#f3f5f8'); tg.addColorStop(1, '#7e8894');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, ty, rx, ry, 0, 0, 6.283);
    ctx.fill();
    ctx.stroke();
    return { cx, ty, rx, ry, gy };
  };
  EO.dclf = { boltPts, drawBolt, drawCoil };

  // ---------- cover coil ----------
  const tcv = $('#tesla-cv');
  let tRun = false, tLast = 0, big = 0;
  const drawCover = (now) => {
    const { ctx, W, H } = EO.canvas(tcv);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07051a'); sky.addColorStop(1, '#1b1240');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const c = drawCoil(ctx, W, H);
    const n = big > 0 ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sx = c.cx + Math.cos(a) * c.rx, sy = c.ty + Math.sin(a) * c.ry;
      const len = (big > 0 ? 0.55 : 0.32) * Math.min(W, H) * (0.6 + Math.random() * 0.6);
      const ex = sx + Math.cos(a) * len * 1.4, ey = sy + (Math.random() - 0.65) * len;
      drawBolt(ctx, boltPts(sx, sy, ex, ey, len * 0.45, 6), big > 0 ? 3.5 : 2.2);
    }
    if (big > 0) { drawBolt(ctx, boltPts(c.cx + c.rx * 0.6, c.ty, W * 0.86, c.gy, 120, 7), 5, '#ffe14d'); big--; }
  };
  const loopCover = (now) => {
    if (!tRun) return;
    if (now - tLast > 95) { tLast = now; drawCover(now); }
    requestAnimationFrame(loopCover);
  };
  EO.visible(tcv, (v) => {
    if (v && !tRun) { if (EO.reduced()) { drawCover(0); return; } tRun = true; requestAnimationFrame(loopCover); }
    if (!v) tRun = false;
  });
  tcv.parentElement.addEventListener('click', (e) => { big = 4; if (!tRun) drawCover(0); EO.hit('KRAKOOM!', e, 'zap', { size: 46, c: 'blue', spikes: 16 }); });
  const roCover = new ResizeObserver(() => drawCover(0));
  roCover.observe(tcv);

  // ---------- the cases ----------
  EO.strips([
    { key: 'ohm', el: '#strip-ohm',
      panels: [
        { cap: 'Calibration day. A 1 Ω standard resistor.', who: 'resistor', mood: 'smug', say: 'I am a 1 Ω standard, good to a few parts per million.', fx: 'GLEAM!' },
        { cap: 'Two-wire ohms, long test leads.', who: 'meter', mood: 'shock', disp: '1.100 Ω', say: 'I read 1.100 Ω! Is the standard broken?', fx: 'BZZT!' },
        { cap: 'The meter thinks it over.', who: 'meter', mood: 'worry', disp: '1.100 Ω', say: 'Wait. My test current also runs through both leads, 50 mΩ each…', fx: 'HMMM…' }
      ],
      q: 'Who added the extra 0.1 Ω?',
      opts: [['The standard resistor', 'NOPE! It is good to microohms, not a tenth of an ohm.'], ['The test leads', ''], ['The display', 'NOPE! The display shows what was measured; the extra resistance really is in the loop.'], ['The room temperature', 'NOPE! A standard drifts parts per million per degree: microohms.']],
      right: 1,
      win: 'BUSTED! In two-wire mode the meter measures the leads too. Use four wires: two carry the current, two sense the voltage right at the resistor.' },
    { key: 'emf', el: '#strip-emf',
      panels: [
        { cap: 'Measuring a 10 µV signal.', who: 'meter', mood: 'worry', disp: '13.1 µV', say: '10 µV… 13… 7… it will not sit still!', fx: 'JITTER!' },
        { cap: 'Inside the binding post…', who: 'gremlin', mood: 'smug', say: 'Copper meets tin-lead solder. Warm me 1 °C and I add up to 3 µV.', fx: 'SIZZLE!' },
        { cap: 'Someone rested a hand on the post.', who: 'thermo', mood: 'shock', say: 'That hand warmed the junction a whole degree!', fx: 'AHA!' }
      ],
      q: 'Who is sneaking microvolts into the reading?',
      opts: [['The meter\'s noise', 'CLOSE! Noise scatters around the truth. This offset follows the junction\'s temperature.'], ['The warm solder junction', ''], ['Cosmic rays', 'NOPE! Fun idea, wrong culprit.'], ['The SI volt', 'NOPE! The volt is fixed by exact constants. It cannot drift.']],
      right: 1,
      win: 'BUSTED! Two metals at a warm junction make a thermocouple. Use copper-to-copper connections, keep hands off, and reverse the current to cancel what is left.' }
  ], 'case');

  // ---------- Ohm's law sparker ----------
  const ol = { v: 6, r: 10, blown: false, view: 'w', off: 0 };
  const olHost = $('#ol-fig');
  const olSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  olHost.appendChild(olSvg);
  let olGeom = null;
  const amps = () => (ol.blown ? 0 : ol.v / ol.r);
  const drawOl = () => {
    const W = olHost.clientWidth, H = olHost.clientHeight;
    if (!W) return;
    const x0 = 40, x1 = W - 40, y0 = 34, y1 = H - 30;
    const I = amps(), P = I * I * ol.r;
    const heat = EO.clamp(Math.log10(1 + P) / 2, 0, 1);
    const pipe = ol.view === 'p';
    const midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
    let s = '';
    if (pipe) {
      const narrow = EO.clamp(16 - 4 * Math.log10(ol.r), 3, 18);
      s += '<path d="M' + x0 + ',' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z" fill="none" stroke="#3d5a8a" stroke-width="18" stroke-linejoin="round"/>';
      s += '<path d="M' + x0 + ',' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z" fill="none" stroke="#000" stroke-width="22" stroke-linejoin="round" opacity=".55" style="mix-blend-mode:multiply"/>';
      s += '<rect x="' + (midX - 50) + '" y="' + (y0 - 14) + '" width="100" height="28" fill="var(--paper)"/>';
      s += '<path d="M' + (midX - 50) + ',' + y0 + 'H' + (midX + 50) + '" stroke="#3d5a8a" stroke-width="' + narrow.toFixed(1) + '"/>';
      s += '<text x="' + midX + '" y="' + (y0 - 18) + '" text-anchor="middle" class="lab">narrow pipe = resistance</text>';
      s += '<circle cx="' + x0 + '" cy="' + midY + '" r="24" fill="#1f86f0" stroke="#000" stroke-width="3"/><text x="' + x0 + '" y="' + (midY + 6) + '" text-anchor="middle" class="big" style="fill:#fff">PUMP</text>';
      s += '<text x="' + (x0 + 32) + '" y="' + (midY + 5) + '" class="lab">pressure ' + ol.v.toFixed(1) + '</text>';
    } else {
      s += '<path d="M' + x0 + ',' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z" fill="none" stroke="var(--mut)" stroke-width="4" stroke-linejoin="round"/>';
      s += '<rect x="' + (midX - 52) + '" y="' + (y0 - 14) + '" width="104" height="28" rx="6" style="fill:rgb(' + Math.round(60 + 195 * heat) + ',' + Math.round(40 + 60 * heat) + ',' + Math.round(70 - 40 * heat) + ')" stroke="#000" stroke-width="3"/>';
      s += '<path d="M' + (midX - 42) + ',' + y0 + ' l8,-8 l12,16 l12,-16 l12,16 l12,-16 l12,16 l8,-8" fill="none" stroke="#fff" stroke-width="2.5"/>';
      if (heat > 0.35) s += '<rect x="' + (midX - 58) + '" y="' + (y0 - 20) + '" width="116" height="40" rx="10" fill="none" stroke="#ff9a3d" stroke-width="3" opacity="' + (heat - 0.3).toFixed(2) + '"/>';
      s += '<text x="' + midX + '" y="' + (y0 - 20) + '" text-anchor="middle" class="lab">' + (ol.r >= 100 ? ol.r.toFixed(0) : ol.r.toFixed(ol.r < 10 ? 2 : 1)) + ' Ω</text>';
      s += '<rect x="' + (x0 - 22) + '" y="' + (midY - 24) + '" width="44" height="48" rx="5" fill="#ffe14d" stroke="#000" stroke-width="3"/><text x="' + x0 + '" y="' + (midY + 7) + '" text-anchor="middle" class="big" style="fill:#111">' + ol.v.toFixed(0) + 'V</text>';
    }
    // fuse on the right
    s += '<rect x="' + (x1 - 14) + '" y="' + (midY - 26) + '" width="28" height="52" rx="6" fill="#d8dee6" stroke="#000" stroke-width="3"/>';
    s += ol.blown ? '<path d="M' + x1 + ',' + (midY - 22) + 'v12 l-5,6 M' + x1 + ',' + (midY + 22) + 'v-12 l5,-6" stroke="#111" stroke-width="2.5" fill="none"/><circle cx="' + x1 + '" cy="' + midY + '" r="10" fill="#3a2a2a" opacity=".6"/>' : '<path d="M' + x1 + ',' + (midY - 22) + 'V' + (midY + 22) + '" stroke="#111" stroke-width="2"/>';
    s += '<text x="' + (x1 - 20) + '" y="' + (midY + 4) + '" text-anchor="end" class="lab">fuse</text>';
    // ammeter at the bottom
    s += '<circle cx="' + midX + '" cy="' + y1 + '" r="20" fill="var(--pan)" stroke="#000" stroke-width="3"/><text x="' + midX + '" y="' + (y1 + 6) + '" text-anchor="middle" class="big">A</text>';
    s += '<g id="ol-e"></g>';
    olSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    olSvg.innerHTML = s;
    olGeom = { x0, x1, y0, y1, per: 2 * (x1 - x0 + y1 - y0) };
    placeE();
  };
  const placeE = () => {
    if (!olGeom) return;
    const g = olSvg.querySelector('#ol-e');
    if (!g) return;
    const { x0, x1, y0, y1, per } = olGeom, n = 22, w = x1 - x0, h = y1 - y0;
    const pt = (d) => { d = ((d % per) + per) % per; if (d < w) return [x0 + d, y0]; d -= w; if (d < h) return [x1, y0 + d]; d -= h; if (d < w) return [x1 - d, y1]; d -= w; return [x0, y1 - d]; };
    let s = '';
    for (let i = 0; i < n; i++) { const p = pt(ol.off + (i * per) / n); s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (ol.view === 'p' ? 4.5 : 3.5) + '" fill="' + (ol.view === 'p' ? '#9fd8ff' : '#ffe14d') + '"/>'; }
    g.innerHTML = s;
  };
  let olRun = false, olLast = 0;
  const olLoop = (now) => {
    if (!olRun) return;
    const dt = Math.min(0.05, (now - olLast) / 1000 || 0.016);
    olLast = now;
    ol.off += dt * Math.min(320, 60 * Math.sqrt(amps()) * 3);
    placeE();
    requestAnimationFrame(olLoop);
  };
  EO.visible(olHost, (v) => { if (v && !olRun && !EO.reduced()) { olRun = true; olLast = performance.now(); requestAnimationFrame(olLoop); } if (!v) olRun = false; });
  const updOl = () => {
    const I = amps();
    if (!ol.blown && ol.v / ol.r > 2) {
      ol.blown = true;
      EO.hit('KRAK! FUSE BLOWN!', '#ol-fig', 'bonk', { size: 34, c: 'red' });
      $('#ol-reset').disabled = false;
    }
    $('#ol-i').textContent = ol.blown ? '0 A (open)' : I >= 1 ? I.toFixed(3) + ' A' : (I * 1000).toFixed(1) + ' mA';
    const P = ol.blown ? 0 : (ol.v * ol.v) / ol.r;
    $('#ol-p').textContent = P >= 1 ? P.toFixed(2) + ' W' : (P * 1000).toFixed(1) + ' mW';
    $('#ol-fz').innerHTML = ol.blown ? '<span class="fail">blown</span>' : '<span class="pass">intact</span>';
    drawOl();
  };
  EO.range('ol-v', (v) => v.toFixed(1) + ' V', (v) => { ol.v = v; updOl(); })();
  EO.range('ol-r', (v) => { const r = 10 ** v; return (r >= 100 ? r.toFixed(0) : r.toFixed(r < 10 ? 2 : 1)) + ' Ω'; }, (v) => { ol.r = 10 ** v; updOl(); })();
  EO.seg($('#ol-view'), (v, b) => { ol.view = v; drawOl(); EO.hit(v === 'p' ? 'SPLOOSH!' : 'ZZT!', b, v === 'p' ? 'whoosh' : 'zap', { size: 26, c: 'blue' }); });
  $('#ol-reset').addEventListener('click', (e) => {
    ol.blown = false;
    e.currentTarget.disabled = true;
    if (ol.v / ol.r > 2) { $('#ol-v').value = Math.max(0, Math.floor(ol.r * 10) / 10); $('#ol-v').dispatchEvent(new Event('input')); }
    EO.hit('CLICK! NEW FUSE', e, 'snap', { c: 'green', size: 28 });
    EO.done('fuse');
    updOl();
  });
  const roOl = new ResizeObserver(drawOl);
  roOl.observe(olHost);

  // ---------- Zener drift predictor ----------
  const TARGET = 0.3, UCAL = 0.03;
  let zn = null;
  const newZener = () => {
    for (let tries = 0; tries < 50; tries++) {
      const r = EO.rng(Math.floor(Math.random() * 1e9) + 1);
      const a = (r() - 0.5) * 1, b = (0.4 + r() * 0.8) / 12, sd = 0.07 + r() * 0.04;
      const pts = [];
      for (let t = 0; t <= 36; t += 3) pts.push([t, a + b * t + EO.gauss(r) * sd]);
      const n = pts.length, tb = pts.reduce((s, p) => s + p[0], 0) / n, yb = pts.reduce((s, p) => s + p[1], 0) / n;
      const sxx = pts.reduce((s, p) => s + (p[0] - tb) ** 2, 0), sxy = pts.reduce((s, p) => s + (p[0] - tb) * (p[1] - yb), 0);
      const B = sxy / sxx, Aa = yb - B * tb;
      const s = Math.sqrt(pts.reduce((q, p) => q + (p[1] - (Aa + B * p[0])) ** 2, 0) / (n - 2));
      const U = (t0) => 2 * Math.sqrt(s * s * (1 + 1 / n + (t0 - tb) ** 2 / sxx) + UCAL * UCAL);
      let xmax = 0;
      for (let m = 38; m <= 84; m++) if (U(m) <= TARGET) xmax = m;
      if (xmax >= 42 && xmax <= 80) { zn = { pts, A: Aa, B, s, U, xmax, n }; return; }
    }
  };
  newZener();
  const znPlot = EO.plot($('#zn-fig'), () => {
    const x = +$('#zn-x').value;
    const fit = [], up = [], lo = [];
    for (let t = 0; t <= 84; t += 1) { const y = zn.A + zn.B * t; fit.push([t, y]); up.push([t, y + zn.U(t)]); lo.push([t, y - zn.U(t)]); }
    const ys = up.concat(lo).map((p) => p[1]).concat(zn.pts.map((p) => p[1]));
    const ymin = Math.min(...ys), ymax = Math.max(...ys), pad = (ymax - ymin) * 0.08;
    return {
      x: { min: 0, max: 84, label: 'Months since first calibration', ticks: [0, 12, 24, 36, 48, 60, 72, 84] },
      y: { min: ymin - pad, max: ymax + pad, fmt: (v) => v.toFixed(1) },
      bands: [{ x0: 36, x1: 84, cls: 'band-f', label: 'the future' }],
      series: [{ pts: up, cls: 's-red', dash: true, label: 'Upper 95 %' }, { pts: lo, cls: 's-red', dash: true, label: 'Lower 95 %' }, { pts: fit, cls: 's-blue', label: 'Fit' }],
      points: zn.pts.map((p) => ({ x: p[0], y: p[1], cls: 'f-ochre', r: 5 })).concat([{ x, y: zn.A + zn.B * x, cls: 'f-ink', r: 7 }]),
      vlines: [{ x, cls: 's-ink', label: 'month ' + x, dy: 30 }],
      labels: [{ x: 1, y: ymax + pad * 0.4, text: 'ppm from 10 V' }],
      tipX: (v) => 'month ' + v.toFixed(0), tipY: (v) => v.toFixed(3) + ' ppm', ml: 46
    };
  });
  let znWon = false;
  const updZn = () => {
    const x = +$('#zn-x').value, U = zn.U(x), Un = zn.U(x + 1);
    $('#zn-pred').textContent = sg(zn.A + zn.B * x, 3) + ' ppm';
    $('#zn-u').innerHTML = '<span class="' + (U <= TARGET ? 'pass' : 'fail') + '">' + U.toFixed(3) + ' ppm</span>';
    $('#zn-b').textContent = sg(zn.B * 12, 2) + ' ppm/yr';
    const at = x === zn.xmax;
    $('#zn-msg').innerHTML = U <= TARGET
      ? (at ? '<b>That is the edge:</b> one more month and U grows to ' + Un.toFixed(3) + ' ppm, over the 0.30 limit.' : 'Passes. Can you stretch it further?')
      : 'Too far: the prediction cone is wider than the 0.30 ppm you can afford. Pull it back.';
    if (at && !znWon) { znWon = true; EO.hit('DIALED IN!', '#zn-u', 'ding', { c: 'green', size: 30 }); EO.done('zener'); }
    znPlot.draw();
  };
  EO.range('zn-x', (v) => v.toFixed(0), updZn);
  $('#zn-new').addEventListener('click', (e) => { newZener(); znWon = false; EO.hit('NEW BOX!', e, 'pop', { c: 'blue', size: 26 }); updZn(); });
  updZn();
  $('#zn-x').closest('.ctl').querySelector('output').textContent = $('#zn-x').value;

  // ---------- two wires or four ----------
  const kv = { mode: '2', r: 0.1, lead: 0.05 };
  const kvHost = $('#kv-fig');
  const kvSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  kvHost.appendChild(kvSvg);
  const fmtR = (r) => (r >= 1000 ? (r / 1000).toFixed(r >= 10000 ? 3 : 4) + ' kΩ' : r >= 1 ? r.toFixed(4) + ' Ω' : (r * 1000).toFixed(2) + ' mΩ');
  const drawKv = () => {
    const W = kvHost.clientWidth, H = kvHost.clientHeight;
    if (!W) return;
    const four = kv.mode === '4';
    const mx = 18, mw = Math.min(120, W * 0.3), my = H * 0.18, mh = H * 0.64, rx = W - 70, ry = H / 2;
    let s = '<rect x="' + mx + '" y="' + my + '" width="' + mw + '" height="' + mh + '" rx="10" fill="#ffe14d" stroke="#000" stroke-width="3"/>';
    s += '<rect x="' + (mx + 10) + '" y="' + (my + 10) + '" width="' + (mw - 20) + '" height="30" rx="4" fill="#c9e3b3" stroke="#000" stroke-width="2"/>';
    s += '<text x="' + (mx + mw / 2) + '" y="' + (my + 31) + '" text-anchor="middle" style="font:500 13px IBM Plex Mono,monospace;fill:#111">' + (four ? '4W Ω' : '2W Ω') + '</text>';
    s += '<rect x="' + (rx - 10) + '" y="' + (ry - 34) + '" width="20" height="68" rx="6" fill="#e9c98f" stroke="#000" stroke-width="3"/>';
    s += '<text x="' + (rx + 16) + '" y="' + (ry + 5) + '" class="lab">' + fmtR(kv.r) + '</text>';
    const tx = mx + mw, lead = (y1, y2, cls, dash) => '<path d="M' + tx + ',' + y1 + ' C' + (tx + 60) + ',' + y1 + ' ' + (rx - 60) + ',' + y2 + ' ' + (rx - 10) + ',' + y2 + '" fill="none" stroke="' + cls + '" stroke-width="' + (dash ? 2.5 : 5) + '"' + (dash ? ' stroke-dasharray="6 4"' : '') + '/>';
    s += lead(my + 56, ry - 26, '#ff5d8f', false) + lead(my + mh - 14, ry + 26, '#111', false);
    if (four) s += lead(my + 76, ry - 14, '#ff5d8f', true) + lead(my + mh - 34, ry + 14, '#6fe6ff', true);
    s += '<text x="' + ((tx + rx) / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="lab">' + (four ? 'thick pair carries current · dashed pair only senses' : 'both leads carry current and are measured') + '</text>';
    kvSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    kvSvg.innerHTML = s;
    const read = kv.mode === '4' ? kv.r : kv.r + 2 * kv.lead;
    const err = (read - kv.r) / kv.r;
    $('#kv-read').textContent = fmtR(read);
    $('#kv-err').innerHTML = '<span class="' + (Math.abs(err) < 1e-4 ? 'pass' : 'fail') + '">' + (Math.abs(err) >= 0.01 ? sg(err * 100, 1) + ' %' : sg(err * 1e6, 0) + ' ppm') + '</span>';
  };
  EO.range('kv-lead', (v) => v.toFixed(0) + ' mΩ', (v) => { kv.lead = v / 1000; drawKv(); })();
  EO.seg($('#kv-mode'), (v, b) => {
    kv.mode = v;
    drawKv();
    if (v === '4') { EO.hit(kv.r <= 1 ? 'KELVIN SAYS HI!' : 'FOUR WIRES!', b, 'ding', { c: 'green', size: 28 }); if (kv.r <= 1) EO.done('kelvin'); }
    else EO.hit('TWO WIRES…', b, 'womp', { size: 24, c: 'red' });
  });
  EO.seg($('#kv-r'), (v) => { kv.r = +v; drawKv(); if (kv.mode === '4' && kv.r <= 1) EO.done('kelvin'); });
  const roKv = new ResizeObserver(drawKv);
  roKv.observe(kvHost);

  // ---------- Wheatstone bridge ----------
  const R12 = 5000, VS = 10;
  const br = { d: [5, 0, 0, 0, 0], rx: 0, won: false };
  const newRx = () => { br.rx = Math.round((1000 + Math.random() * 8999) * 10) / 10; br.won = false; };
  const r3 = () => br.d[0] * 1000 + br.d[1] * 100 + br.d[2] * 10 + br.d[3] + br.d[4] * 0.1;
  const brHost = $('#br-fig');
  const brSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  brHost.appendChild(brSvg);
  let needle = null;
  const buildBr = () => {
    const W = brHost.clientWidth, H = brHost.clientHeight;
    if (!W) return;
    const cx = W * 0.36, top = 18, bot = H - 18, midY = H / 2, lx = cx - Math.min(110, W * 0.26), rx2 = cx + Math.min(110, W * 0.26);
    const res = (x1, y1, x2, y2, label, hot) => {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="var(--mut)" stroke-width="3"/><rect x="' + (mx - 18) + '" y="' + (my - 9) + '" width="36" height="18" rx="4" transform="rotate(' + (Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI).toFixed(1) + ' ' + mx + ' ' + my + ')" fill="' + (hot ? '#ffe14d' : '#e9c98f') + '" stroke="#000" stroke-width="2.5"/><text x="' + (mx + (x1 < cx ? -24 : 24)) + '" y="' + (my + 5) + '" text-anchor="' + (x1 < cx ? 'end' : 'start') + '" class="lab">' + label + '</text>';
    };
    let s = '';
    s += res(cx, top, lx, midY, 'R₁') + res(cx, top, rx2, midY, 'R₂') + res(lx, midY, cx, bot, 'R₃ (yours)', true) + res(rx2, midY, cx, bot, 'Rₓ ?');
    s += '<line x1="' + lx + '" y1="' + midY + '" x2="' + rx2 + '" y2="' + midY + '" stroke="var(--mut)" stroke-width="2" stroke-dasharray="4 4"/>';
    s += '<circle cx="' + cx + '" cy="' + midY + '" r="26" fill="#0c0820" stroke="#000" stroke-width="3"/><path d="M' + (cx - 18) + ',' + (midY + 8) + ' A20,20 0 0 1 ' + (cx + 18) + ',' + (midY + 8) + '" fill="none" stroke="#6fe6ff" stroke-width="1.5"/>';
    s += '<line id="br-needle" x1="' + cx + '" y1="' + (midY + 12) + '" x2="' + cx + '" y2="' + (midY - 18) + '" stroke="#ff5d8f" stroke-width="3" stroke-linecap="round" style="transform-origin:' + cx + 'px ' + (midY + 12) + 'px;transition:transform .55s cubic-bezier(.3,1.7,.5,1)"/>';
    s += '<text x="' + cx + '" y="' + (midY + 40) + '" text-anchor="middle" class="lab">null detector</text>';
    s += '<rect x="' + (W * 0.78) + '" y="' + (midY - 30) + '" width="34" height="60" rx="5" fill="#ffe14d" stroke="#000" stroke-width="3"/><text x="' + (W * 0.78 + 17) + '" y="' + (midY + 6) + '" text-anchor="middle" class="big" style="fill:#111">10V</text>';
    s += '<path d="M' + cx + ',' + top + ' H' + (W * 0.78 + 17) + ' V' + (midY - 30) + ' M' + (W * 0.78 + 17) + ',' + (midY + 30) + ' V' + bot + ' H' + cx + '" fill="none" stroke="var(--mut)" stroke-width="2.5"/>';
    brSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    brSvg.innerHTML = s;
    needle = brSvg.querySelector('#br-needle');
    updBr(false);
  };
  const updBr = (user) => {
    const R3 = r3();
    const vg = VS * (R3 / (R12 + R3) - br.rx / (R12 + br.rx));
    const ang = 62 * Math.tanh(vg / 0.004);
    if (needle) needle.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
    $('#br-r3').textContent = R3.toFixed(1) + ' Ω';
    const near = Math.abs(R3 - br.rx) < 0.05;
    $('#br-null').innerHTML = near ? '<span class="pass">NULL</span>' : (vg >= 0 ? '+' : '−') + (Math.abs(vg) >= 1e-3 ? (Math.abs(vg) * 1000).toFixed(2) + ' mV' : (Math.abs(vg) * 1e6).toFixed(0) + ' µV');
    if (user && near && !br.won) { br.won = true; EO.hit('DING! NULL! Rₓ = ' + br.rx.toFixed(1) + ' Ω', brHost, 'ding', { c: 'green', size: 28 }); EO.done('bridge'); }
    else if (user && Math.abs(ang) > 55) EO.snd('buzz');
  };
  const decHost = $('#br-dec');
  const labels = ['×1000', '×100', '×10', '×1', '×0.1'];
  decHost.innerHTML = labels.map((l, i) => '<div class="dec"><button data-d="' + i + '" data-s="1" aria-label="Increase ' + l + ' decade">▲</button><span class="dg" id="dg' + i + '">' + br.d[i] + '</span><button data-d="' + i + '" data-s="-1" aria-label="Decrease ' + l + ' decade">▼</button><small>' + l + ' Ω</small></div>').join('');
  decHost.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-d]');
    if (!b) return;
    const i = +b.dataset.d;
    br.d[i] = (br.d[i] + +b.dataset.s + 10) % 10;
    $('#dg' + i).textContent = br.d[i];
    EO.snd('tick');
    updBr(true);
  });
  $('#br-new').addEventListener('click', (e) => { newRx(); EO.hit('NEW MYSTERY!', e, 'pop', { c: 'blue', size: 26 }); updBr(false); });
  newRx();
  const roBr = new ResizeObserver(buildBr);
  roBr.observe(brHost);
}
