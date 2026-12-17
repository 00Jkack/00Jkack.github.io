/* RF lab, part 1: radar cover, the cases, the power ladder, bands and wavelength, the transmission line and the Smith chart */
{
  const { $, $$, sci, fx, sg, esc } = EO;
  // tiny complex arithmetic, shared with part 2
  const cx = (re, im = 0) => ({ re, im });
  const add = (a, b) => cx(a.re + b.re, a.im + b.im), sub = (a, b) => cx(a.re - b.re, a.im - b.im);
  const mul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const div = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
  const abs = (a) => Math.hypot(a.re, a.im), arg = (a) => Math.atan2(a.im, a.re);
  const polar = (m, th) => cx(m * Math.cos(th), m * Math.sin(th));
  const Z0 = 50;
  const gammaOf = (z) => div(sub(z, cx(Z0)), add(z, cx(Z0)));
  const zOf = (g) => mul(cx(Z0), div(add(cx(1), g), sub(cx(1), g)));
  const fmtZ = (z) => (Math.abs(z.re) >= 1e4 ? '∞' : z.re.toFixed(1)) + (z.im >= 0 ? ' + j' : ' − j') + Math.abs(z.im).toFixed(1) + ' Ω';
  const vswr = (g) => (g >= 0.9999 ? Infinity : (1 + g) / (1 - g));
  EO.rf = { cx, add, sub, mul, div, abs, arg, polar, gammaOf, zOf, fmtZ, vswr };

  // ---------- radar cover ----------
  const rcv = $('#radar-cv');
  const blips = Array.from({ length: 6 }, (_, i) => ({ a: (i / 6) * 6.283 + Math.random() * 0.8, r: 0.25 + Math.random() * 0.65, glow: 0 }));
  const pings = [];
  let sweep = 0, rRun = false, rLast = 0, rW = 0;
  const drawRadar = (dt) => {
    const { ctx, W, H } = EO.canvas(rcv);
    if (W !== rW) { rW = W; ctx.fillStyle = '#021008'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = 'rgba(2,16,8,0.16)';
    ctx.fillRect(0, 0, W, H);
    const c = { x: W / 2, y: H / 2 }, R = Math.min(W, H) * 0.44;
    ctx.strokeStyle = 'rgba(90,255,150,.25)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.arc(c.x, c.y, (R * k) / 4, 0, 6.283); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(c.x - R, c.y); ctx.lineTo(c.x + R, c.y); ctx.moveTo(c.x, c.y - R); ctx.lineTo(c.x, c.y + R); ctx.stroke();
    sweep = (sweep + dt * 1.6) % 6.283;
    const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
    g.addColorStop(0, 'rgba(120,255,170,.0)'); g.addColorStop(1, 'rgba(120,255,170,.35)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, R, sweep - 0.35, sweep); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(170,255,200,.95)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + Math.cos(sweep) * R, c.y + Math.sin(sweep) * R); ctx.stroke();
    blips.forEach((b) => {
      const d = (sweep - b.a + 6.283) % 6.283;
      if (d < 0.08) b.glow = 1;
      b.glow = Math.max(0, b.glow - dt * 0.5);
      if (b.glow > 0.02) {
        ctx.fillStyle = 'rgba(160,255,190,' + b.glow.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(c.x + Math.cos(b.a) * b.r * R, c.y + Math.sin(b.a) * b.r * R, 4 + b.glow * 3, 0, 6.283); ctx.fill();
      }
    });
    for (let i = pings.length - 1; i >= 0; i--) {
      const p = pings[i];
      p.r += dt * R * 0.9;
      ctx.strokeStyle = 'rgba(255,216,77,' + Math.max(0, 1 - p.r / R).toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(c.x, c.y, p.r, 0, 6.283); ctx.stroke();
      if (p.r > R) pings.splice(i, 1);
    }
  };
  const radarLoop = (now) => { if (!rRun) return; const dt = Math.min(0.05, (now - rLast) / 1000 || 0.016); rLast = now; drawRadar(dt); requestAnimationFrame(radarLoop); };
  EO.visible(rcv, (v) => { if (v && !rRun) { if (EO.reduced()) { for (let i = 0; i < 40; i++) drawRadar(0.05); return; } rRun = true; rLast = performance.now(); requestAnimationFrame(radarLoop); } if (!v) rRun = false; });
  rcv.parentElement.addEventListener('click', (e) => {
    pings.push({ r: 0 });
    EO.hit('PING!', e, 'ping', { c: 'blue', size: 34 });
    setTimeout(() => EO.hit(EO.pick(['BLIP!', 'BLEEP!', 'BLOOP!']), { x: e.clientX + 60, y: e.clientY - 40 }, 'beep', { size: 24, c: 'green' }), 600);
  });
  const roRadar = new ResizeObserver(() => { rW = 0; drawRadar(0); });
  roRadar.observe(rcv);

  // ---------- the cases ----------
  EO.strips([
    { key: 'power', el: '#strip-power',
      panels: [
        { cap: 'The 50 MHz reference: exactly 1.000 mW.', who: 'sensor', mood: 'smug', say: 'My calibration factor is certified to about 1 %. I never miss.', fx: 'BEEP!' },
        { cap: 'On a 10 GHz source, through a worn adapter…', who: 'sensor', mood: 'shock', say: 'I read 0.93 mW! Who stole 7 %?', fx: 'BLEEP?!' },
        { cap: 'The waves start talking.', who: 'dish', mood: 'worry', say: 'The source reflects 20 % of the wave, the sensor 20 % too. We bounce between them!', fx: 'BOING!' }
      ],
      q: 'Who stole the milliwatt?',
      opts: [['The sensor\'s calibration factor', 'CLOSE! It is good to about 1 %; 7 % is far bigger.'], ['Mismatch between source and sensor', ''], ['The 50 MHz reference', 'NOPE! It checked out at exactly 1.000 mW.'], ['The cosmic microwave background', 'NOPE! It is far, far too faint to notice at a milliwatt.']],
      right: 1,
      win: 'BUSTED! With |Γ| of 0.2 at each end, the bounces can add or cancel: limits of about ±8 %. Mismatch is usually the biggest term in RF power.' },
    { key: 'cable', el: '#strip-cable',
      panels: [
        { cap: 'Monday: the network analyzer is calibrated.', who: 'meter', mood: 'smug', disp: '−40 dB', say: 'The load reflects −40 dB. Perfect calibration!', fx: 'DING!' },
        { cap: 'Then someone reroutes the test cable.', who: 'cable', mood: 'worry', say: 'I got bent around the bench leg after the calibration…', fx: 'CREAK!' },
        { cap: 'Same load, measured again.', who: 'meter', mood: 'shock', disp: '−28 dB', say: 'Now it reads −28 dB! Did the load break?', fx: 'WHAT?!' }
      ],
      q: 'Who changed the answer?',
      opts: [['The load', 'NOPE! With the cable put back, it reads −40 dB again.'], ['Cable flexing after calibration', ''], ['The calibration kit\'s definitions', 'CLOSE! Kit definitions matter, but they did not change since Monday.'], ['The phase of the moon', 'NOPE! Tides, maybe. Return loss, no.']],
      right: 1,
      win: 'BUSTED! A calibration only holds for the cables as they were. Flexing changes their phase and loss: tie test cables down, use phase-stable cables, and check a verification standard first.' }
  ], 'case');

  // ---------- power ladder ----------
  const LAND = [[60, 'Microwave oven, 1 kW'], [43.4, 'Probe transmitter, 22 W'], [23, 'Phone transmitting, 200 mW'], [0, '1 mW: the reference'], [-30, '1 µW'], [-50, 'Strong Wi-Fi a room away'], [-100, 'Phone at the edge of coverage'], [-130, 'GPS signal at the ground'], [-153, 'Deep-space probe at a 70 m dish'], [-174, 'Noise in 1 Hz at 290 K']];
  const TOP = 66, BOT = -176;
  const bar = $('#db-bar');
  const yOf = (d) => ((TOP - d) / (TOP - BOT)) * 100;
  bar.innerHTML = LAND.map((l) => '<div class="rung" style="top:' + yOf(l[0]).toFixed(2) + '%"><span>' + l[1] + '</span><b>' + (l[0] > 0 ? '+' : '') + l[0] + ' dBm</b></div>').join('') +
    '<svg class="ship" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3c7 6 9 16 6 26h-12c-3-10-1-20 6-26z" fill="#e8f1ff" stroke="#000" stroke-width="2.5"/><circle cx="20" cy="16" r="4" fill="#5ad1ff" stroke="#000" stroke-width="2"/><path d="M14 29l-5 7h9M26 29l5 7h-9" fill="#ff5a6e" stroke="#000" stroke-width="2"/></svg>';
  const ship = bar.querySelector('.ship');
  const PFX = [[1e3, 'kW'], [1, 'W'], [1e-3, 'mW'], [1e-6, 'µW'], [1e-9, 'nW'], [1e-12, 'pW'], [1e-15, 'fW'], [1e-18, 'aW'], [1e-21, 'zW']];
  const fmtW = (w) => { for (const [k, u] of PFX) if (w >= k * 0.9995) return (w / k).toPrecision(3) + ' ' + u; return (w / 1e-21).toPrecision(3) + ' zW'; };
  const TG = [[-30, '1 µW'], [20, '100 mW'], [-90, '1 pW']];
  const got = new Set(EO.get('dbHits', []));
  const paintTg = () => { $('#db-tg').innerHTML = '<span class="small mut" style="border:0;background:none;padding:0">Targets:</span>' + TG.map((t, i) => '<span class="' + (got.has(i) ? 'hit' : '') + '">' + (got.has(i) ? '✓ ' : '') + t[1] + '</span>').join(''); };
  const updDb = (user) => {
    const d = +$('#db-p').value, w = 1e-3 * 10 ** (d / 10);
    ship.style.top = yOf(d).toFixed(2) + '%';
    $('#db-w').textContent = fmtW(w);
    $('#db-dbw').textContent = (d - 30).toFixed(1) + ' dBW';
    if (!user) return;
    TG.forEach((t, i) => {
      if (!got.has(i) && Math.abs(d - t[0]) <= 0.5) {
        got.add(i);
        EO.set('dbHits', [...got]);
        EO.hit('PING! ' + t[1].toUpperCase(), ship, 'ping', { c: 'blue', size: 28 });
        paintTg();
        if (got.size === TG.length) EO.done('db');
      }
    });
  };
  EO.range('db-p', (v) => (v > 0 ? '+' : '') + v.toFixed(1) + ' dBm', () => updDb(true))();
  updDb(false);
  paintTg();
  const BANDS = [[3e5, 3e6, 'MF'], [3e6, 3e7, 'HF'], [3e7, 3e8, 'VHF'], [3e8, 1e9, 'UHF'], [1e9, 2e9, 'L'], [2e9, 4e9, 'S'], [4e9, 8e9, 'C'], [8e9, 12e9, 'X'], [12e9, 18e9, 'Ku'], [18e9, 27e9, 'K'], [27e9, 40e9, 'Ka'], [40e9, 75e9, 'V'], [75e9, 110e9, 'W']];
  const fmtF = (f) => (f >= 1e9 ? (f / 1e9).toPrecision(3) + ' GHz' : f >= 1e6 ? (f / 1e6).toPrecision(3) + ' MHz' : (f / 1e3).toPrecision(3) + ' kHz');
  const fmtL = (l) => (l >= 1 ? l.toPrecision(3) + ' m' : l >= 0.01 ? (l * 100).toPrecision(3) + ' cm' : (l * 1000).toPrecision(3) + ' mm');
  EO.range('wl-f', (v) => fmtF(10 ** v), (v) => {
    const f = 10 ** v, l = EO.C / f;
    const b = BANDS.find((x) => f >= x[0] && f < x[1]);
    $('#wl-band').textContent = b ? b[2] + ' band' : '–';
    $('#wl-l').textContent = fmtL(l);
    $('#wl-c').textContent = fmtL(l / Math.sqrt(2.1));
  })();

  // ---------- transmission line ----------
  const ln = { r: 100, x: 0, open: false, t: 0, run: false, last: 0, won: false };
  const loadG = () => (ln.open ? cx(1) : gammaOf(cx(ln.r, ln.x)));
  const lcv = $('#ln-cv');
  const drawLn = () => {
    const { ctx, W, H } = EO.canvas(lcv);
    ctx.fillStyle = '#05071a';
    ctx.fillRect(0, 0, W, H);
    const G = loadG(), gm = abs(G), ga = arg(G);
    const x0 = 16, x1 = W - 60, mid = H / 2 + 6, A = H * 0.17, beta = (2 * Math.PI) / ((x1 - x0) / 2.25);
    ctx.fillStyle = '#20305a';
    ctx.fillRect(x0, mid - 2, x1 - x0, 4);
    ctx.fillStyle = '#ffd84d';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.fillRect(x1 + 4, mid - 30, 40, 60);
    ctx.strokeRect(x1 + 4, mid - 30, 40, 60);
    ctx.fillStyle = '#111';
    ctx.font = '15px Bangers, Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOAD', x1 + 24, mid + 6);
    const wv = (fn, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let x = x0; x <= x1; x += 2) { const d = x1 - x, y = mid - A * fn(d); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); };
    const wt = ln.t * 4;
    wv((d) => Math.cos(wt + beta * d), 'rgba(255,216,77,.55)', 1.5);
    wv((d) => gm * Math.cos(wt - beta * d + ga), 'rgba(255,90,110,.6)', 1.5);
    wv((d) => Math.cos(wt + beta * d) + gm * Math.cos(wt - beta * d + ga), '#5ad1ff', 3);
    ctx.setLineDash([5, 4]);
    [1, -1].forEach((s) => wv((d) => s * Math.hypot(1 + gm * Math.cos(ga - 2 * beta * d), gm * Math.sin(ga - 2 * beta * d)), 'rgba(255,255,255,.75)', 1.5));
    ctx.setLineDash([]);
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px "Comic Neue", sans-serif';
    ctx.fillStyle = '#ffd84d'; ctx.fillText('forward →', x0 + 2, 16);
    ctx.fillStyle = '#ff5a6e'; ctx.fillText('← echo', x0 + 82, 16);
    ctx.fillStyle = '#5ad1ff'; ctx.fillText('total', x0 + 140, 16);
    ctx.fillStyle = '#fff'; ctx.fillText('- - envelope', x0 + 186, 16);
  };
  const lnLoop = (now) => { if (!ln.run) return; ln.t += Math.min(0.05, (now - ln.last) / 1000 || 0.016); ln.last = now; drawLn(); requestAnimationFrame(lnLoop); };
  EO.visible(lcv, (v) => { if (v && !ln.run && !EO.reduced()) { ln.run = true; ln.last = performance.now(); requestAnimationFrame(lnLoop); } if (!v) ln.run = false; });
  const updLn = (user) => {
    const g = abs(loadG()), v = vswr(g);
    $('#ln-g').textContent = g.toFixed(3);
    $('#ln-v').innerHTML = '<span class="' + (v <= 1.05 ? 'pass' : '') + '">' + (isFinite(v) ? v.toFixed(3) : '∞') + '</span>';
    $('#ln-rl').textContent = g < 1e-6 ? '∞ dB' : g >= 0.9999 ? '0 dB' : (-20 * Math.log10(g)).toFixed(2) + ' dB';
    $('#ln-ml').textContent = g >= 0.9999 ? 'all of it' : (-10 * Math.log10(1 - g * g)).toFixed(3) + ' dB';
    if (user && v <= 1.05 && !ln.won) { ln.won = true; EO.hit('SWALLOWED! NO ECHO!', lcv, 'ding', { c: 'green', size: 30 }); EO.done('match'); }
    if (v > 1.2) ln.won = false;
    if (!ln.run) drawLn();
  };
  const rR = EO.range('ln-r', (v) => v.toFixed(1) + ' Ω', (v) => { ln.r = v; ln.open = false; updLn(true); });
  const rX = EO.range('ln-x', (v) => (v >= 0 ? '+j' : '−j') + Math.abs(v).toFixed(1) + ' Ω', (v) => { ln.x = v; ln.open = false; updLn(true); });
  rR(); rX();
  EO.seg($('#ln-pre'), (v, b) => {
    const [r, x] = v.split(',').map(Number);
    ln.open = r > 1e5;
    if (!ln.open) { rR.el.value = r; rX.el.value = x; ln.r = r; ln.x = x; rR.el.closest('.ctl').querySelector('output').textContent = r.toFixed(1) + ' Ω'; rX.el.closest('.ctl').querySelector('output').textContent = (x >= 0 ? '+j' : '−j') + Math.abs(x).toFixed(1) + ' Ω'; }
    else rR.el.closest('.ctl').querySelector('output').textContent = 'open';
    EO.hit(ln.open ? 'BOING!' : r === 0 ? 'SPLAT!' : r === 50 && x === 0 ? 'GULP!' : 'BOUNCE!', b, ln.open || r === 0 ? 'bonk' : 'pop', { size: 26, c: 'blue' });
    updLn(true);
  });
  const roLn = new ResizeObserver(drawLn);
  roLn.observe(lcv);

  // ---------- Smith chart star map ----------
  const smHost = $('#sm-host');
  const smSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  smHost.appendChild(smSvg);
  const POOL = [[25, -25], [100, 50], [20, 40], [150, -60], [35, -15], [75, 75], [12.5, 0], [60, -90], [200, 0], [40, 30]];
  const sm = { g: cx(-0.5, 0.3), tg: [], hit: new Set(), won: false };
  const newMap = () => { sm.tg = EO.shuffle(POOL).slice(0, 3).map(([r, x]) => ({ z: cx(r, x), g: gammaOf(cx(r, x)) })); sm.hit = new Set(); sm.won = false; };
  const stars = (() => { const r = EO.rng(91); return Array.from({ length: 50 }, () => [r() * 2.2 - 1.1, r() * 2.2 - 1.1, 0.4 + r() * 1.1]); })();
  let geo = null;
  const drawSm = () => {
    const W = smHost.clientWidth;
    if (!W) return;
    const c = W / 2, R = W * 0.46, P = (g) => [c + g.re * R, c - g.im * R];
    let s = '<defs><clipPath id="smc"><circle cx="' + c + '" cy="' + c + '" r="' + R + '"/></clipPath><radialGradient id="smbg"><stop offset="0" stop-color="#10204a"/><stop offset="1" stop-color="#050919"/></radialGradient></defs>';
    s += '<circle cx="' + c + '" cy="' + c + '" r="' + R + '" fill="url(#smbg)" stroke="#5ad1ff" stroke-width="3"/>';
    stars.forEach(([x, y, r]) => { s += '<circle cx="' + (c + x * R) + '" cy="' + (c + y * R) + '" r="' + r + '" fill="#cfe3ff" opacity=".5"/>'; });
    s += '<g clip-path="url(#smc)" fill="none" stroke="rgba(90,209,255,.45)" stroke-width="1.2">';
    [0.2, 0.5, 1, 2, 5].forEach((r) => { s += '<circle cx="' + (c + (r / (1 + r)) * R) + '" cy="' + c + '" r="' + R / (1 + r) + '"/>'; });
    [0.2, 0.5, 1, 2, 5].forEach((x) => [x, -x].forEach((xx) => { s += '<circle cx="' + (c + R) + '" cy="' + (c - R / xx) + '" r="' + Math.abs(R / xx) + '"/>'; }));
    s += '<line x1="' + (c - R) + '" y1="' + c + '" x2="' + (c + R) + '" y2="' + c + '"/></g>';
    s += '<text x="' + (c - R + 6) + '" y="' + (c - 6) + '" style="font:700 11px var(--body);fill:var(--mut)">short</text><text x="' + (c + R - 6) + '" y="' + (c - 6) + '" text-anchor="end" style="font:700 11px var(--body);fill:var(--mut)">open</text>';
    s += '<text x="' + c + '" y="' + (c - R * 0.55) + '" text-anchor="middle" style="font:700 11px var(--body);fill:var(--mut)">inductive</text><text x="' + c + '" y="' + (c + R * 0.62) + '" text-anchor="middle" style="font:700 11px var(--body);fill:var(--mut)">capacitive</text>';
    sm.tg.forEach((t, i) => {
      const [x, y] = P(t.g), hit = sm.hit.has(i);
      s += '<path d="M' + x + ',' + (y - 11) + ' l3,7 7,1 -5,5 1.5,7 -6.5,-3.5 -6.5,3.5 1.5,-7 -5,-5 7,-1z" fill="' + (hit ? '#5dffb0' : '#ffd84d') + '" stroke="#000" stroke-width="1.5"/><text x="' + (x + 10) + '" y="' + (y - 8) + '" style="font:14px Bangers,Impact,sans-serif;fill:' + (hit ? '#5dffb0' : '#ffd84d') + '">' + (i + 1) + '</text>';
    });
    const gm = abs(sm.g), [px, py] = P(sm.g);
    s += '<circle cx="' + c + '" cy="' + c + '" r="' + gm * R + '" fill="none" stroke="rgba(255,90,110,.7)" stroke-width="1.5" stroke-dasharray="5 4"/>';
    s += '<line x1="' + c + '" y1="' + c + '" x2="' + px + '" y2="' + py + '" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/>';
    s += '<g transform="translate(' + px + ',' + py + ')"><circle r="11" fill="#ff5a6e" stroke="#000" stroke-width="3"/><circle r="4" fill="#fff"/></g>';
    smSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + W);
    smSvg.innerHTML = s;
    geo = { c, R };
  };
  const updSm = (user) => {
    const z = zOf(sm.g), gm = abs(sm.g);
    $('#sm-z').textContent = fmtZ(z);
    $('#sm-g').textContent = gm.toFixed(3) + ' ∠ ' + ((arg(sm.g) * 180) / Math.PI).toFixed(1) + '°';
    $('#sm-v').textContent = isFinite(vswr(gm)) ? vswr(gm).toFixed(2) : '∞';
    sm.tg.forEach((t, i) => {
      if (user && !sm.hit.has(i) && abs(sub(sm.g, t.g)) < 0.035) {
        sm.hit.add(i);
        EO.hit('WARP! STAR ' + (i + 1), smHost, 'ping', { c: 'blue', size: 28 });
        if (sm.hit.size === sm.tg.length && !sm.won) { sm.won = true; EO.done('smith'); EO.hit('STAR MAP COMPLETE!', smHost, 'fanfare', { size: 34, c: 'green', dy: 60 }); }
      }
    });
    $('#sm-msg').innerHTML = 'Targets: ' + sm.tg.map((t, i) => (sm.hit.has(i) ? '<span class="pass">✓ ' : '<span>') + '★' + (i + 1) + ' ' + fmtZ(t.z) + '</span>').join(' · ');
    drawSm();
  };
  const setFrom = (e) => {
    if (!geo) return;
    const r = smHost.getBoundingClientRect(), s = r.width / smHost.clientWidth;
    let g = cx((e.clientX - r.left) / s - geo.c, -((e.clientY - r.top) / s - geo.c));
    g = cx(g.re / geo.R, g.im / geo.R);
    const m = abs(g);
    if (m > 0.985) g = polar(0.985, arg(g));
    sm.g = g;
    updSm(true);
  };
  let dragging = false;
  smHost.addEventListener('pointerdown', (e) => { dragging = true; try { smHost.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } setFrom(e); });
  smHost.addEventListener('pointermove', (e) => { if (dragging) setFrom(e); });
  ['pointerup', 'pointercancel'].forEach((ev) => smHost.addEventListener(ev, () => { dragging = false; }));
  smHost.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!k) return;
    e.preventDefault();
    let g = cx(sm.g.re + k[0] * 0.02, sm.g.im + k[1] * 0.02);
    if (abs(g) > 0.985) g = polar(0.985, arg(g));
    sm.g = g;
    updSm(true);
  });
  $('#sm-new').addEventListener('click', (e) => { newMap(); EO.hit('NEW SECTOR!', e, 'whoosh', { c: 'blue', size: 26 }); updSm(false); });
  newMap();
  const roSm = new ResizeObserver(() => updSm(false));
  roSm.observe(smHost);
}
