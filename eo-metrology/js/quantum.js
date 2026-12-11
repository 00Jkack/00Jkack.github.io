/* Josephson steps, quantum Hall plateaus, polygon closure */
{
  const { $, fx, grp, sg } = EO;

  // ---------- Josephson ----------
  const fact = [1];
  for (let i = 1; i < 60; i++) fact[i] = fact[i - 1] * i;
  const J = (n, a) => { n = Math.abs(n); let s = 0; for (let k = 0; k < 30; k++) s += ((k % 2 ? -1 : 1) * (a / 2) ** (2 * k + n)) / (fact[k] * fact[k + n]); return s; };
  const jj = { f: 70, a: 1.8, v: 10, i: 0, step: 0 };
  const jjCurve = () => {
    const V1 = (jj.f * 1e9 / EO.KJ) * 1e6; // µV
    const pts = [];
    for (let n = -4; n <= 4; n++) {
      const w = 0.92 * Math.abs(J(n, jj.a));
      pts.push([2 * n - w, n * V1], [2 * n + w, n * V1]);
    }
    return { V1, pts };
  };
  // voltage at a bias current: on a plateau (locked to step n) or on the ramp between plateaus
  const atBias = (x) => {
    const { pts } = jjCurve();
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
      if (x >= x0 && x <= x1) return { v: x1 === x0 ? y0 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0), lock: k % 2 === 0 ? k / 2 - 4 : null };
    }
    return { v: NaN, lock: null };
  };
  const jjPlot = EO.plot($('#jj-fig'), () => {
    const { V1, pts } = jjCurve();
    const lines = [];
    for (let n = -3; n <= 3; n++) if (n) lines.push({ y: n * V1, cls: 's-mut dash', label: n === 1 ? 'n = 1: ' + V1.toFixed(2) + ' µV' : n === 2 ? 'n = 2' : '', right: false });
    const b = atBias(jj.i);
    return {
      x: { min: -8.6, max: 8.6, label: 'Bias current (arbitrary units)', fmt: (v) => v.toFixed(0) },
      y: { min: -3.6 * V1, max: 3.6 * V1, fmt: (v) => v.toFixed(0) },
      series: [{ pts, cls: 's-red', label: 'Voltage', w: 3 }],
      hlines: lines,
      points: isFinite(b.v) ? [{ x: jj.i, y: b.v, cls: b.lock !== null ? 'f-ink' : 'f-mut', r: 8 }] : [],
      labels: [{ x: -8.4, y: 3.3 * V1, text: 'Voltage (µV)' }],
      tipX: (x) => 'I = ' + x.toFixed(2), tipY: (y) => y.toFixed(2) + ' µV', ml: 52
    };
  });
  const updJJ = (fromBias) => {
    const V1 = jj.f * 1e9 / EO.KJ;
    $('#jj-v1').textContent = (V1 * 1e6).toFixed(3) + ' µV';
    $('#jj-n').textContent = grp(Math.ceil(jj.v / V1));
    const b = atBias(jj.i);
    $('#jj-at').textContent = b.lock !== null ? 'locked, n = ' + b.lock : 'between steps';
    if (fromBias && b.lock !== null && b.lock !== jj.step) EO.hit('CLICK!', '#jj-fig', 'tick', { c: 'ink', size: 22, dy: -60 });
    if (b.lock !== null) jj.step = b.lock;
    jjPlot.draw();
  };
  EO.range('jj-f', (v) => v.toFixed(1) + ' GHz', (v) => { jj.f = v; updJJ(); })();
  EO.range('jj-a', (v) => v.toFixed(2), (v) => { jj.a = v; updJJ(); })();
  EO.range('jj-i', (v) => v.toFixed(2), (v) => { jj.i = v; updJJ(true); })();
  EO.range('jj-v', (v) => v.toFixed(1) + ' V', (v) => { jj.v = v; updJJ(); })();

  // ---------- quantum Hall ----------
  const qh = { n: 4.5, w: 0.06 };
  const h_e = EO.H / EO.E;
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const qhData = () => {
    const n = qh.n * 1e15;
    const Bmax = (n * h_e) / 0.8;
    const xy = [], xx = [], cl = [];
    for (let i = 0; i <= 500; i++) {
      const B = 0.3 + ((Bmax - 0.3) * i) / 500;
      const nu = (n * h_e) / B;
      let ne = 0, d = 0;
      const K = Math.ceil(nu) + 4;
      for (let k = 1; k <= K; k++) { const s = sig((nu - (k - 0.5)) / qh.w); ne += s; d += s * (1 - s); }
      xy.push([B, EO.RK / Math.max(ne, 0.3) / 1000]);
      cl.push([B, EO.RK / nu / 1000]);
      xx.push([B, d * Math.min(1, 1 / Math.sqrt(nu))]);
    }
    const mx = Math.max(...xx.map((p) => p[1]));
    xx.forEach((p) => (p[1] /= mx || 1));
    return { xy, xx, cl, Bmax };
  };
  let qd = qhData();
  const qxy = EO.plot($('#qh-xy'), () => ({
    x: { min: 0, max: qd.Bmax, fmt: (v) => v.toFixed(0) },
    y: { min: 0, max: 29, ticks: [0, 5, 10, 15, 20, 25], fmt: (v) => v.toFixed(0) },
    mb: 22,
    series: [{ pts: qd.cl, cls: 's-mut', dash: true, label: 'Classical', w: 1.5 }, { pts: qd.xy, cls: 's-blue', label: 'R_xy' }],
    hlines: [{ y: EO.RK / 1000, cls: 's-ink dash', label: 'h/e², i = 1' }, { y: EO.RK / 2000, cls: 's-ink dash', label: 'h/2e², i = 2' }],
    labels: [{ x: qd.Bmax * 0.02, y: 27, text: 'kΩ' }],
    tipX: (x) => 'B = ' + x.toFixed(2) + ' T', tipY: (y) => y.toFixed(4) + ' kΩ', ml: 40
  }));
  const qxx = EO.plot($('#qh-xx'), () => ({
    x: { min: 0, max: qd.Bmax, label: 'Magnetic field (T)', fmt: (v) => v.toFixed(0) },
    y: { min: 0, max: 1.1, ticks: [0, 1], fmt: (v) => v.toFixed(0) },
    series: [{ pts: qd.xx, cls: 's-ochre', label: 'R_xx' }],
    tipX: (x) => 'B = ' + x.toFixed(2) + ' T', tipY: (y) => y.toFixed(2), ml: 40, mt: 6
  }));
  const updQH = () => {
    qd = qhData();
    $('#qh-b2').textContent = ((qh.n * 1e15 * h_e) / 2).toFixed(2) + ' T';
    qxy.draw();
    qxx.draw();
  };
  EO.range('qh-n', (v) => v.toFixed(1) + ' × 10¹⁵ m⁻²', (v) => { qh.n = v; updQH(); })();
  EO.range('qh-w', (v) => (v < 0.08 ? 'cold, ' : v < 0.18 ? 'warmer, ' : 'too warm, ') + v.toFixed(2), (v) => { qh.w = v; updQH(); })();

  // ---------- polygon closure ----------
  const N = 12;
  const pc = { e: [], r: 0, m: [], k: 0, solved: false };
  const newPoly = () => {
    const rnd = Math.random;
    const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
    pc.e = Array.from({ length: N }, () => g() * 1.4);
    const mean = pc.e.reduce((a, b) => a + b, 0) / N;
    pc.e = pc.e.map((x) => x - mean);
    pc.r = (rnd() * 2 - 1) * 4;
    pc.m = pc.e.map((x) => x - pc.r + g() * 0.08);
    pc.k = 0;
    pc.solved = false;
    $('#pc-solve').disabled = true;
    $('#pc-ref').textContent = '–';
    render();
  };
  const host = $('#poly');
  const psvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  host.appendChild(psvg);
  const drawPoly = () => {
    const W = host.clientWidth, H = host.clientHeight;
    if (!W) return;
    const cx = W * 0.38, cy = H / 2, R = Math.min(W * 0.32, H * 0.38);
    const ang = (d) => (d * Math.PI) / 180;
    const vx = (k) => cx + R * Math.cos(ang(k * 30 - 15)), vy = (k) => cy - R * Math.sin(ang(k * 30 - 15));
    const cur = Math.min(pc.k, N - 1);
    let faces = '', labels = '';
    let body = '';
    for (let k = 0; k < N; k++) body += (k ? 'L' : 'M') + vx(k).toFixed(1) + ',' + vy(k).toFixed(1);
    for (let i = 0; i < N; i++) {
      faces += '<line class="face' + (i === cur && pc.k < N ? ' on' : '') + '" x1="' + vx(i).toFixed(1) + '" y1="' + vy(i).toFixed(1) + '" x2="' + vx(i + 1).toFixed(1) + '" y2="' + vy(i + 1).toFixed(1) + '"/>';
      const lx = cx + R * 0.72 * Math.cos(ang(i * 30)), ly = cy - R * 0.72 * Math.sin(ang(i * 30));
      labels += '<text x="' + lx.toFixed(1) + '" y="' + (ly + 4).toFixed(1) + '" text-anchor="middle" style="font-size:12px">' + (i + 1) + '</text>';
    }
    const rot = pc.k < N ? cur * 30 : 0;
    const acx = W - 8;
    let s = '<g class="rot" style="transform-origin:' + cx + 'px ' + cy + 'px;transform:rotate(' + rot + 'deg)"><path class="body" d="' + body + 'Z"/>' + faces + labels + '</g>';
    s += '<rect x="' + (acx - W * 0.16) + '" y="' + (cy - 18) + '" width="' + W * 0.16 + '" height="36" rx="4" style="fill:var(--ink)"/>';
    s += '<line x1="' + (cx + R * Math.cos(ang(15))) + '" y1="' + cy + '" x2="' + (acx - W * 0.16) + '" y2="' + cy + '" style="stroke:var(--red);stroke-width:2;stroke-dasharray:4 3"/>';
    s += '<text x="' + (acx - W * 0.08) + '" y="' + (cy + 34) + '" text-anchor="middle" style="font-size:12px">autocollimator</text>';
    psvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    psvg.innerHTML = s;
  };
  const render = () => {
    drawPoly();
    $('#pc-n').textContent = pc.k + ' of ' + N;
    const vals = pc.e.concat(pc.m.slice(0, pc.k));
    const sc = Math.max(2, ...vals.map(Math.abs)) * 1.15;
    const rEst = pc.k === N ? pc.m.reduce((a, b) => a + b, 0) / N : 0;
    $('#pc-dv').innerHTML = '<div class="z" style="position:absolute;inset:auto 0 50% 0"></div>' + pc.e.map((e, i) => {
      const bar = (v, cls) => { const hh = (Math.abs(v) / sc) * 50; return '<i class="' + cls + '" style="top:' + (v > 0 ? 50 - hh : 50) + '%;height:' + Math.max(0.6, hh) + '%"></i>'; };
      let h = '<div class="c" title="Face ' + (i + 1) + '">';
      if (i < pc.k) h += bar(pc.m[i], 't');
      if (pc.solved) h += bar(pc.m[i] - rEst, 'e');
      if (pc.solved) h += '<b style="position:absolute;left:8%;right:8%;height:2px;background:var(--ink);top:calc(' + (50 - (e / sc) * 50) + '% - 1px)"></b>';
      return h + '</div>';
    }).join('');
    $('#pc-dv').style.position = 'relative';
  };
  $('#pc-meas').addEventListener('click', () => { if (pc.k < N) { pc.k++; render(); } if (pc.k === N) $('#pc-solve').disabled = false; });
  $('#pc-all').addEventListener('click', () => { pc.k = N; render(); $('#pc-solve').disabled = false; });
  $('#pc-solve').addEventListener('click', () => {
    pc.solved = true;
    const rEst = pc.m.reduce((a, b) => a + b, 0) / N;
    $('#pc-ref').textContent = sg(-rEst, 2) + '″ (true ' + sg(pc.r, 2) + '″)';
    EO.hit('360° CLOSED!', '#pc-solve', 'snap', { c: 'green', size: 28 });
    render();
    EO.done('closure');
  });
  $('#pc-new').addEventListener('click', newPoly);
  const roPoly = new ResizeObserver(drawPoly);
  roPoly.observe(host);
  newPoly();

  EO.onTheme(() => { jjPlot.draw(); qxy.draw(); qxx.draw(); });
}
