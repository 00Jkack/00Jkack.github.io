/* False-accept risk simulator and Type B divisors */
{
  const { $, Phi } = EO;
  const rk = { tur: 4, eopr: 90, gb: 0 };
  const sdU = (eopr) => 1 / EO.invPhi((1 + eopr / 100) / 2);
  const risk = (tur, eopr, gb) => {
    const su = sdU(eopr), sm = 1 / (2 * tur), A = 1 - gb / 100;
    const acc = (x) => Phi((A - x) / sm) - Phi((-A - x) / sm);
    const pdf = (x) => EO.phi(x / su) / su;
    const pfa = 2 * EO.simpson((x) => pdf(x) * acc(x), 1, 1 + 9 * su, 600);
    const pfr = EO.simpson((x) => pdf(x) * (1 - acc(x)), -1, 1, 600);
    return { pfa, pfr, su, sm, A };
  };
  // fixed random sample so points move smoothly with the sliders
  const r = EO.rng(424242);
  const Z = Array.from({ length: 1800 }, () => [EO.gauss(r), EO.gauss(r)]);
  const cv = $('#pfa-cv');
  const drawCv = (res) => {
    const { ctx, W, H } = EO.canvas(cv);
    const bg = EO.col('bg'), ink = EO.col('ink'), mut = EO.col('mut'), red = EO.col('red'), och = EO.col('ochre'), rule = EO.col('rule');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const R = Math.min(4, Math.max(1.7, 3.2 * res.su));
    const ml = 44, mb = 34, mt = 10, mr = 10;
    const X = (v) => ml + ((v + R) / (2 * R)) * (W - ml - mr);
    const Y = (v) => mt + (1 - (v + R) / (2 * R)) * (H - mt - mb);
    // accept band
    ctx.fillStyle = EO.alpha(ink, 0.05);
    ctx.fillRect(ml, Y(res.A), W - ml - mr, Y(-res.A) - Y(res.A));
    let fa = 0, fr = 0;
    Z.forEach(([z1, z2]) => {
      const x = z1 * res.su, y = x + z2 * res.sm;
      const inT = Math.abs(x) <= 1, acc = Math.abs(y) <= res.A;
      let c = EO.alpha(mut, 0.35), rad = 1.6;
      if (!inT && acc) { c = red; rad = 3; fa++; }
      else if (inT && !acc) { c = och; rad = 2.6; fr++; }
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(X(x), Y(y), rad, 0, 6.283);
      ctx.fill();
    });
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    [-1, 1].forEach((v) => { ctx.beginPath(); ctx.moveTo(X(v), mt); ctx.lineTo(X(v), H - mb); ctx.stroke(); });
    ctx.setLineDash([2, 3]);
    [-res.A, res.A].forEach((v) => { ctx.beginPath(); ctx.moveTo(ml, Y(v)); ctx.lineTo(W - mr, Y(v)); ctx.stroke(); });
    ctx.setLineDash([]);
    ctx.strokeStyle = rule;
    ctx.strokeRect(ml, mt, W - ml - mr, H - mt - mb);
    ctx.fillStyle = mut;
    ctx.font = 'bold 12px "Comic Neue", "Comic Sans MS", sans-serif';
    ctx.textAlign = 'center';
    [-1, 0, 1].forEach((v) => ctx.fillText(v === 0 ? '0' : (v > 0 ? '+' : '−') + 'L', X(v), H - mb + 16));
    ctx.fillText('True error of the unit, in tolerance limits L', (ml + W - mr) / 2, H - 4);
    ctx.save();
    ctx.translate(12, (mt + H - mb) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Measured error', 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Comic Neue", "Comic Sans MS", sans-serif';
    const tag = (t, x, y, c) => { const w = ctx.measureText(t).width + 10; ctx.fillStyle = bg; ctx.fillRect(x - 5, y - 13, w, 18); ctx.fillStyle = c; ctx.fillText(t, x, y); };
    tag('False accepts: ' + fa, X(1) + 6, Y(0) - 2, red);
    tag('False rejects: ' + fr, ml + 6, mt + 16, och);
    tag('accept band', W - mr - 82, Y(res.A) + 15, mut);
  };
  const curve = EO.plot($('#pfa-curve'), () => {
    const a = [], b = [];
    for (let t = 1; t <= 10.001; t += 0.25) { a.push([t, risk(t, rk.eopr, 0).pfa * 100]); b.push([t, risk(t, rk.eopr, rk.gb).pfa * 100]); }
    const mx = Math.max(4, ...a.map((p) => p[1])) * 1.08;
    const cur = risk(rk.tur, rk.eopr, rk.gb).pfa * 100;
    return {
      x: { min: 1, max: 10, label: 'TUR', fmt: (v) => v + ':1' },
      y: { min: 0, max: mx, fmt: (v) => v.toFixed(0) + ' %' },
      series: [{ pts: a, cls: 's-red', label: 'No guard band' }].concat(rk.gb ? [{ pts: b, cls: 's-ink', dash: true, label: 'Guard band ' + rk.gb + ' %' }] : []),
      hlines: [{ y: 2, cls: 's-mut dash', label: '2 % limit', right: true }],
      vlines: [{ x: 4, label: '4:1', dy: 14 }],
      points: [{ x: rk.tur, y: cur, cls: 'f-ink', r: 5.5 }],
      tipX: (x) => 'TUR ' + x.toFixed(2) + ':1', tipY: (y) => y.toFixed(2) + ' %', ml: 48
    };
  });
  let prevOk = null;
  const upd = () => {
    const res = risk(rk.tur, rk.eopr, rk.gb);
    $('#pfa-a').textContent = (res.pfa * 100).toFixed(2) + ' %';
    $('#pfa-r').textContent = (res.pfr * 100).toFixed(2) + ' %';
    const ok = res.pfa <= 0.02;
    if (prevOk !== null && ok !== prevOk) EO.hit(ok ? 'PHEW!' : 'UH-OH!', '#pfa-ok', ok ? 'ding' : 'womp', { c: ok ? 'green' : 'red', size: 30 });
    prevOk = ok;
    $('#pfa-ok').innerHTML = '<span class="' + (ok ? 'pass' : 'fail') + '">' + (ok ? '✓ Pass' : '✗ Fail') + '</span>';
    drawCv(res);
    curve.draw();
    if (ok && rk.tur <= 2.05 && rk.gb > 0) EO.done('pfa');
  };
  EO.range('pfa-tur', (v) => v.toFixed(1) + ' : 1', (v) => { rk.tur = v; upd(); })();
  EO.range('pfa-eopr', (v) => v.toFixed(1) + ' %', (v) => { rk.eopr = v; upd(); })();
  EO.range('pfa-gb', (v) => v + ' % of L', (v) => { rk.gb = v; upd(); })();
  const roPfa = new ResizeObserver(() => upd());
  roPfa.observe(cv);

  // ---------- Type B divisors ----------
  const dists = {
    rect: { d: Math.sqrt(3), n: 'u = a / √3 = 0.577 a', use: 'Use it for a resolution limit, or a specification with nothing known about where in the interval the value sits.', f: (x) => (Math.abs(x) <= 1 ? 0.5 : 0) },
    tri: { d: Math.sqrt(6), n: 'u = a / √6 = 0.408 a', use: 'Use it when values near the centre are more likely than near the limits, such as the difference of two rectangular quantities.', f: (x) => Math.max(0, 1 - Math.abs(x)) },
    u: { d: Math.SQRT2, n: 'u = a / √2 = 0.707 a', use: 'Use it for a sinusoidal quantity, such as an RF mismatch or a temperature that cycles between limits.', f: (x) => (Math.abs(x) < 0.995 ? Math.min(2.2, 1 / (Math.PI * Math.sqrt(1 - x * x))) : NaN) },
    norm: { d: 1.96, n: 'u = a / 1.96 = 0.510 a', use: 'Use it for a certificate that states ±a at 95 % confidence with a normal distribution; if it says k = 2, divide by 2.', f: (x) => EO.phi(x * 1.96) * 1.96 }
  };
  let dv = 'rect';
  const dvPlot = EO.plot($('#dv-fig'), () => {
    const D = dists[dv];
    const pts = [];
    for (let x = -1.4; x <= 1.4001; x += 0.005) pts.push([x, D.f(x)]);
    const u = 1 / D.d;
    return {
      x: { min: -1.4, max: 1.4, ticks: [-1, -u, 0, u, 1], fmt: (v) => (Math.abs(v) === 1 ? (v < 0 ? '−a' : '+a') : v === 0 ? '0' : (v < 0 ? '−u' : '+u')) },
      y: { min: 0, max: 2.3, ticks: [], fmt: () => '' },
      series: [{ pts, cls: 's-ink', label: 'pdf', hover: false, fill: 'band-f' }],
      vlines: [{ x: -u, cls: 's-red' }, { x: u, cls: 's-red' }],
      hover: false, ml: 14, mr: 14, mb: 26
    };
  });
  const updDv = () => { $('#dv-msg').innerHTML = '<b>' + dists[dv].n + '.</b> ' + dists[dv].use; dvPlot.draw(); };
  EO.seg($('#dv-dist'), (v) => { dv = v; updDv(); });
  updDv();

  EO.onTheme(() => { upd(); dvPlot.draw(); });
}
