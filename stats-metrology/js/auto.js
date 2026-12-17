/* The Auto-Budget: paste readings, run every test in the issue, pull out the data's own uncertainty lines,
   ask only for the effects the data could not see, and write the result. Exports rows for the Excel template. */
(function () {
  'use strict';
  const { $, $$ } = EO;
  const st = EO.st;
  const host = $('#ab');
  if (!host) return;
  const esc = EO.esc;
  const g4 = (v) => (!isFinite(v) ? '–' : v !== 0 && (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6) ? v.toExponential(3).replace('-', '−') : (+v.toPrecision(4)).toString().replace('-', '−'));
  const pf = (p) => (!isFinite(p) ? '–' : p < 0.001 ? p.toExponential(1) : p.toFixed(3));
  const nuTxt = (nu) => (!isFinite(nu) ? '∞' : nu >= 100 ? Math.round(nu).toLocaleString('en-US') : nu.toFixed(1));

  const DISTS = { normk: ['Normal, U with k', 'Normal U,k'], n95: ['Normal, 95 %', 'Normal 95%'], n1: ['Normal, 1σ', 'Normal 1σ'], rect: ['Rectangular', 'Rectangular'], tri: ['Triangular', 'Triangular'], u: ['U-shaped', 'U-shaped'] };
  const divisor = (r) => (r.dist === 'normk' ? (+r.k > 0 ? +r.k : NaN) : { n95: 1.959964, n1: 1, rect: Math.sqrt(3), tri: Math.sqrt(6), u: Math.SQRT2 }[r.dist]);
  const VARIED = [
    ['setup', 'The setup was taken down and re-connected between groups'],
    ['ops', 'More than one operator took readings'],
    ['temp', 'The room temperature moved through its normal range'],
    ['uut', 'The readings are of the unit under test itself, not a check standard']
  ];
  const BASE = () => [
    { id: 'ref', name: 'Reference standard: calibration certificate', dist: 'normk', k: 2, v: '', c: 1, nu: '', rule: 'never' },
    { id: 'refdrift', name: 'Reference standard: drift since its calibration', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'never' },
    { id: 'res', name: 'Resolution (half a digit)', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'res' },
    { id: 'temp', name: 'Temperature effects', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'temp' },
    { id: 'ops', name: 'Operator technique', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'ops' },
    { id: 'setup', name: 'Setup, connections and fixturing', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'setup' },
    { id: 'uut', name: 'Unit under test: its own noise and digits', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'uut' }
  ];
  const PRESETS = {
    excel: { ref: { v: 0.4 }, refdrift: { v: 0.3 }, temp: { name: 'Temperature effects (lab standard\'s tempco)', v: 0.1 }, setup: { name: 'Operator and setup (re-connected every day)', v: 0.15 },
      extra: [{ name: 'Thermal EMFs in the connections', dist: 'rect', v: 0.1 }, { name: 'DMM gain error on the small difference', dist: 'rect', v: 0.01 }] },
    gauge: { ref: { name: 'Master gauge block: calibration certificate', v: 0.00006 }, refdrift: { name: 'Master gauge block: drift since calibration', v: 0.00002 }, temp: { name: 'Temperature difference between block and gauge', v: 0.00003 } },
    blank: {}
  };
  let uid = 0;
  const S = { layout: 'auto', units: '', res: '', m: 10, d: 1, T: 0, y: '', tol: '', varied: {}, rows: BASE(), over: {} };
  let R = null, touched = false;

  // ---------- reading the paste ----------
  const isNum = (c) => typeof c === 'string' && /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(c.trim());
  const splitLine = (l) => (l.includes('\t') ? l.split('\t') : l.includes(';') ? l.split(';') : l.includes(',') ? l.split(',') : l.trim().split(/\s+/));
  const parse = (text, layout) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l));
    if (!lines.length) return { error: 'Paste some readings to start, or load a sample above.' };
    const rows = lines.map((l) => splitLine(l).map((c) => c.trim()));
    let header = null;
    if (rows.length > 1 && !rows[0].some(isNum) && rows.slice(1).some((r) => r.some(isNum))) header = rows.shift();
    const ncol = Math.max(...rows.map((r) => r.length));
    let lay = layout;
    if (lay === 'auto') lay = ncol === 2 && rows.every((r) => r[0] && !isNum(r[0]) && isNum(r[1] || '')) ? 'label' : 'cols';
    const tokens = [], groups = [], names = [];
    let times = null;
    if (lay === 'cols') {
      for (let j = 0; j < ncol; j++) {
        const g = [];
        rows.forEach((r) => { if (isNum(r[j] || '')) { g.push(+r[j]); tokens.push(r[j]); } });
        if (g.length) { groups.push(g); names.push(header && header[j] ? header[j] : ncol > 1 ? 'Group ' + (j + 1) : 'Run'); }
      }
    } else if (lay === 'label') {
      const map = new Map();
      rows.forEach((r) => { const v = r[r.length - 1]; if (r[0] && isNum(v || '')) { if (!map.has(r[0])) map.set(r[0], []); map.get(r[0]).push(+v); tokens.push(v); } });
      map.forEach((g, key) => { groups.push(g); names.push(key); });
    } else {
      const ts = [], vs = [], dates = !rows.every((r) => isNum(r[0] || ''));
      rows.forEach((r) => {
        if (r.length < 2 || !isNum(r[1])) return;
        const t = isNum(r[0]) ? +r[0] : Date.parse(r[0]);
        if (!isFinite(t)) return;
        ts.push(t); vs.push(+r[1]); tokens.push(r[1]);
      });
      if (dates && ts.length) { const t0 = Math.min(...ts); for (let i = 0; i < ts.length; i++) ts[i] = (ts[i] - t0) / 86400000; }
      if (vs.length) { groups.push(vs); names.push('Series'); times = ts; }
    }
    const N = groups.reduce((s, g) => s + g.length, 0);
    if (N < 3) return { error: 'I found ' + N + ' reading' + (N === 1 ? '' : 's') + '. The tests need at least 3.' };
    return { groups, names, times, lay, N, dec: st.decimals(tokens) };
  };

  // ---------- the analysis ----------
  const analyze = (P) => {
    const gs = P.groups, k = gs.length, all = gs.flat(), N = all.length;
    const A = st.anova(gs);
    const o = { P, k, N, A, all, gm: st.mean(all) };
    let tr = null, basis = '';
    if (P.lay === 'time' && P.times.length >= 4) { tr = st.linreg(P.times, gs[0]); basis = 'readings against your times'; }
    else if (k >= 3) { tr = st.linreg(A.means.map((_, i) => i + 1), A.means); basis = 'group means against group order'; }
    else if (k === 1 && N >= 6) { tr = st.linreg(gs[0].map((_, i) => i + 1), gs[0]); basis = 'readings against reading order'; }
    o.tr = tr; o.basis = basis; o.trSig = !!(tr && isFinite(tr.p) && tr.p < 0.05);
    o.detrended = k === 1 && o.trSig;
    o.sr = o.detrended ? tr.s : isFinite(A.sr) ? A.sr : st.sd(all);
    o.nur = o.detrended ? N - 2 : A.dfw > 0 ? A.dfw : N - 1;
    const resid = [], where = [];
    if (o.detrended) tr.resid.forEach((r, i) => { resid.push(r); where.push([0, i]); });
    else gs.forEach((g, j) => g.forEach((v, i) => { resid.push(v - A.means[j]); where.push([j, i]); }));
    o.resid = resid;
    o.gr = st.grubbs(resid, o.sr);
    if (o.gr) o.gr.at = where[o.gr.i];
    o.ad = st.adtest(resid);
    if (k === 1) o.r1 = st.acf1(o.detrended ? tr.resid : gs[0]);
    else {
      let num = 0, den = 0;
      gs.forEach((g, j) => g.forEach((v, i) => { const e = v - A.means[j]; den += e * e; if (i < g.length - 1) num += e * (g[i + 1] - A.means[j]); }));
      o.r1 = den > 0 ? num / den : NaN;
    }
    o.r1raw = o.r1;
    if (isFinite(o.r1)) o.r1 += k / N; // deviations from a mean have E[r1] near -1/n even when independent
    o.r1lim = 2 / Math.sqrt(N);
    o.corr = isFinite(o.r1) && o.r1 > o.r1lim && o.r1 < 1;
    return o;
  };
  const resNow = () => (S.res !== '' && +S.res > 0 ? +S.res : R && R.P.dec !== null ? 10 ** -R.P.dec : NaN);
  const mdT = () => ({ m: Math.max(1, Math.round(+S.m || 1)), d: Math.max(1, Math.round(+S.d || 1)), T: Math.max(0, +S.T || 0) });
  const typeA = () => {
    const { m, d, T } = mdT(), out = [];
    const gam = R.corr ? st.gammaAR(R.r1, m) : 1;
    out.push({ name: 'Repeatability of the result (from your data)', u: R.sr * Math.sqrt(gam / (m * d)), nu: R.nur, a: true,
      how: 's_r = ' + g4(R.sr) + ' × √(' + (gam !== 1 ? gam.toFixed(2) + ' / ' : '1 / ') + m * d + ')' });
    if (R.k > 1) out.push({ name: 'Day-to-day between groups (from your data)', u: R.A.sb / Math.sqrt(d), nu: R.A.nub, a: true, how: 's_b = ' + g4(R.A.sb) + (d > 1 ? ' ÷ √' + d : '') });
    if (R.trSig && T > 0) out.push({ name: 'Drift over T = ' + T + ' (from the trend)', u: (Math.abs(R.tr.b) * T) / Math.sqrt(3), nu: Infinity, a: false, half: Math.abs(R.tr.b) * T, how: '|b|·T = ' + g4(Math.abs(R.tr.b) * T) + ', rectangular' });
    return out;
  };
  const isEmb = (r) => {
    if (r.id in S.over) return S.over[r.id];
    if (r.rule === 'never' || r.rule === 'res' || r.rule === 'custom') return false;
    return !!S.varied[r.rule];
  };
  const rowCalc = (r) => {
    let v = r.v === '' ? NaN : +r.v;
    const res = resNow();
    if (r.id === 'res' && r.v === '' && res > 0) v = res / 2;
    const dv = divisor(r), c = r.c === '' || !isFinite(+r.c) ? 1 : +r.c, nu = r.nu === '' || !(+r.nu > 0) ? Infinity : +r.nu;
    const u = isFinite(v) && dv > 0 ? Math.abs(v) / dv : NaN, emb = isEmb(r);
    return { r, v, u, c, cu: isFinite(u) ? Math.abs(c * u) : NaN, nu, emb, counted: !emb && isFinite(u) && u > 0 };
  };

  // ---------- the static shell ----------
  const sampleBtns = Object.entries(EO.SAMPLES || {}).map(([k, s]) => '<button class="btn" data-sample="' + k + '">' + esc(s.name) + '</button>').join('');
  host.innerHTML =
    '<div class="mstep"><span class="n">1</span><h4>Paste your readings</h4></div>' +
    '<div class="samples"><span class="small mut" style="align-self:center">Or load a sample:</span>' + sampleBtns + '</div>' +
    '<label class="small mut" for="ab-text">One column per group (day, operator, setup), or a single column for one run. Tabs, commas or spaces between columns; a header row is fine. Copy straight from Excel.</label>' +
    '<textarea id="ab-text" spellcheck="false" autocomplete="off"></textarea>' +
    '<div class="opts"><label>Layout <select id="ab-layout"><option value="auto">Auto-detect</option><option value="cols">Columns are groups</option><option value="label">Label, value per line</option><option value="time">Time, value per line</option></select></label>' +
    '<label>Units <input type="text" id="ab-units" placeholder="e.g. µV" style="width:7em"></label>' +
    '<label>Digit step <input type="number" step="any" id="ab-res" placeholder="auto"></label></div>' +
    '<p class="small" id="ab-parse" aria-live="polite"></p>' +
    '<div class="mstep"><span class="n">2</span><h4>What the data says</h4></div>' +
    '<div class="diag" id="ab-diag"></div>' +
    '<div class="two-ch"><div><div class="fig" id="ab-run"></div><div class="legend"><span><i class="dot c1"></i>Readings</span><span><i class="c2"></i>Group means</span><span><i class="c3"></i>Trend, if significant</span><span><i class="dot" style="background:var(--bad)"></i>Suspected outlier</span></div></div>' +
    '<div><div class="fig" id="ab-hist"></div><div class="legend"><span><i class="sq c1"></i>Deviations from their group mean</span><span><i class="c2"></i>Normal curve with s_r</span></div></div></div>' +
    '<div class="mstep"><span class="n">3</span><h4>How you report the result</h4></div>' +
    '<div class="opts"><label>Readings averaged per result, m <input type="number" min="1" step="1" id="ab-m"></label><label>Groups (days) averaged, d <input type="number" min="1" step="1" id="ab-d"></label>' +
    '<label id="ab-Tl">Drift horizon T <input type="number" min="0" step="any" id="ab-T"></label><label>Result y <input type="number" step="any" id="ab-y" placeholder="mean"></label><label>Tolerance ± <input type="number" step="any" id="ab-tol" placeholder="for TUR"></label></div>' +
    '<div id="ab-typea"></div>' +
    '<div class="mstep"><span class="n">4</span><h4>What changed while you collected it?</h4></div>' +
    '<p class="small mut">Tick everything that really varied. Whatever varied is already inside your scatter, so its Type B line is switched off below to avoid counting it twice.</p>' +
    '<div class="varied" id="ab-varied">' + VARIED.map((v) => '<label><input type="checkbox" data-var="' + v[0] + '"><span>' + v[1] + '</span></label>').join('') + '</div>' +
    '<div class="mstep"><span class="n">5</span><h4>Only what your data couldn\'t see</h4></div>' +
    '<p class="small mut">Type each value as its source states it (a ± limit, or U for a certificate) and pick its shape; the divisor is automatic. Leave a row blank if it doesn\'t apply.</p>' +
    '<div class="tbl-wrap"><table class="btab" id="ab-tb"><thead><tr><th>Source</th><th>Value as stated</th><th>Shape</th><th>k</th><th>Sensitivity c</th><th>ν</th><th>Already in data?</th><th>u</th><th></th></tr></thead><tbody id="ab-tbody"></tbody></table></div>' +
    '<div class="row"><button class="btn" id="ab-add">+ Add a row</button></div>' +
    '<div class="mstep"><span class="n">6</span><h4>The answer</h4></div>' +
    '<div class="result"><div class="stmt" id="ab-stmt"></div><p class="small" id="ab-stmt2"></p><div class="reads" id="ab-reads"></div></div>' +
    '<div class="tbl-wrap"><table class="btab" id="ab-final" style="margin-top:16px"></table></div>' +
    '<h4 style="margin:18px 0 4px">Where the variance comes from</h4><div class="pareto" id="ab-pareto"></div>' +
    '<div class="row" style="margin-top:16px"><button class="btn pri" id="ab-copy">Copy rows for the Excel template</button><button class="btn" id="ab-csv">Download as CSV</button></div>' +
    '<p class="small" id="ab-copied" aria-live="polite"></p>';

  const runFig = EO.chart($('#ab-run'), () => {
    if (!R) return null;
    const gs = R.P.groups, flag = R.gr && R.gr.flag ? R.gr.at : null, units = S.units ? ' ' + esc(S.units) : '';
    const dots = [], bands = [], lines = [];
    let idx = 0;
    const timeX = R.P.lay === 'time';
    gs.forEach((g, j) => {
      const first = idx + 1;
      g.forEach((v, i) => {
        idx++;
        const bad = flag && flag[0] === j && flag[1] === i, x = timeX ? R.P.times[i] : idx;
        dots.push({ x, y: v, cls: bad ? 'bad' : 'c1', r: bad ? 6.5 : 3.5, tip: esc(R.P.names[j]) + ', reading ' + (i + 1) + '<br><b>' + g4(v) + units + '</b>' + (bad ? '<br>suspected outlier' : '') });
      });
      if (R.k > 1) {
        if (j % 2 === 0) bands.push({ x0: first - 0.5, x1: idx + 0.5, cls: 'bgrp' });
        lines.push({ pts: [[first - 0.4, R.A.means[j]], [idx + 0.4, R.A.means[j]]], cls: 'c2', w: 3 });
      }
    });
    if (R.trSig) {
      const tr = R.tr;
      if (timeX) { const t = R.P.times, a = Math.min(...t), b = Math.max(...t); lines.push({ pts: [[a, tr.a + tr.b * a], [b, tr.a + tr.b * b]], cls: 'c3' }); }
      else if (R.k === 1) lines.push({ pts: [[1, tr.a + tr.b], [R.N, tr.a + tr.b * R.N]], cls: 'c3' });
      else { let c = 0; const pts = gs.map((g, j) => { const mid = c + (g.length + 1) / 2; c += g.length; return [mid, tr.a + tr.b * (j + 1)]; }); lines.push({ pts, cls: 'c3' }); }
    }
    const lo = Math.min(...R.all), hi = Math.max(...R.all), pad = (hi - lo) * 0.12 || Math.abs(lo) * 0.01 || 1;
    const xs = dots.map((d) => d.x);
    return { title: 'Run chart of the readings', x: { min: Math.min(...xs) - 0.5, max: Math.max(...xs) + 0.5, label: timeX ? 'Time (your units; dates become days)' : 'Reading, in the order pasted' }, y: { min: lo - pad, max: hi + pad, fmt: g4 }, ml: 64, bands, lines, dots };
  });
  const histFig = EO.chart($('#ab-hist'), () => {
    if (!R) return null;
    const s = R.sr, lim = Math.max(...R.resid.map(Math.abs), 3 * (s || 0)) * 1.05 || 1;
    const nb = Math.max(5, Math.min(21, Math.round(Math.sqrt(R.N) * 1.3)));
    const h = st.hist(R.resid, -lim, lim, nb, 'c1', g4);
    const pts = [];
    if (s > 0) for (let i = 0; i <= 200; i++) { const x = -lim + (2 * lim * i) / 200; pts.push([x, (R.N * h.w * st.npdf(x / s)) / s]); }
    const top = Math.max(2, ...h.cnt, s > 0 ? (R.N * h.w * st.npdf(0)) / s : 0) * 1.15;
    return { title: 'Histogram of the deviations from their group means', x: { min: -lim, max: lim, label: 'Deviation from its group mean', fmt: g4 }, y: { min: 0, max: top, fmt: (v) => String(Math.round(v)) }, bars: h.bars, lines: pts.length ? [{ pts, cls: 'c2', label: 'Normal' }] : [] };
  });

  // ---------- rendering ----------
  const pill = (cls, txt) => '<span class="pillst ' + cls + '">' + { ok: '✓', warn: '⚠', bad: '✗', info: 'i' }[cls] + ' ' + txt + '</span>';
  const card = (t, cls, lab, body, num) => '<div class="dg"><h5>' + t + pill(cls, lab) + '</h5><div>' + body + '</div>' + (num ? '<div class="num">' + num + '</div>' : '') + '</div>';
  const renderDiag = () => {
    const u = S.units ? ' ' + esc(S.units) : '', c = [];
    const gr = R.gr;
    if (!gr) c.push(card('Outliers', 'info', 'Note', 'Needs at least 3 readings with some scatter.'));
    else if (gr.flag) c.push(card('Outliers', 'bad', 'Check', 'Reading ' + (gr.at[1] + 1) + ' in ' + esc(R.P.names[gr.at[0]]) + ' (' + g4(R.P.groups[gr.at[0]][gr.at[1]]) + u + ') sits too far from its group to be ordinary noise. Check the logbook before deleting it: if it was a real slip, remove it and paste again.', 'G = ' + gr.G.toFixed(2) + ' > ' + gr.Gc.toFixed(2) + ' (Grubbs, 5 %, N = ' + R.N + ')'));
    else c.push(card('Outliers', 'ok', 'Fine', 'No reading is too far from its group mean.', 'G = ' + gr.G.toFixed(2) + ' < ' + gr.Gc.toFixed(2) + ' (Grubbs, 5 %)'));
    if (!R.ad) c.push(card('Shape', 'info', 'Note', 'Too few readings (under 8) to judge the shape. Lean on k from the t-table and plot more data when you can.'));
    else if (R.ad.p < 0.05) c.push(card('Shape', 'warn', 'Watch', 'Not bell-shaped. Look for an outlier, drift or two populations mixed together before trusting k; a dominant non-normal effect calls for Monte Carlo.', 'Anderson–Darling A* = ' + R.ad.A.toFixed(3) + ', p = ' + pf(R.ad.p)));
    else c.push(card('Shape', 'ok', 'Fine', 'Bell-shaped enough for a coverage factor from the t-table.', 'Anderson–Darling A* = ' + R.ad.A.toFixed(3) + ', p = ' + pf(R.ad.p)));
    if (!R.tr) c.push(card('Trend', 'info', 'Note', 'Not enough groups or readings in order to test for drift (needs 3+ groups, 6+ readings in one run, or times).'));
    else if (R.trSig) c.push(card('Trend', 'warn', 'Drifting', 'The process moved while you measured (' + R.basis + '). ' + (R.detrended ? 'Repeatability is taken from the scatter around the trend. ' : '') + 'Set a drift horizon T in step 3 to carry the drift into the budget.', 'slope ' + g4(R.tr.b) + u + (R.P.lay === 'time' ? ' per time unit' : ' per step') + ', t = ' + R.tr.t.toFixed(2) + ', p = ' + pf(R.tr.p)));
    else c.push(card('Trend', 'ok', 'Fine', 'No significant drift (' + R.basis + ').', 'slope ' + g4(R.tr.b) + u + (R.P.lay === 'time' ? ' per time unit' : ' per step') + ', p = ' + pf(R.tr.p)));
    if (!isFinite(R.r1)) c.push(card('Memory', 'info', 'Note', 'Too few readings in a row to test.'));
    else if (R.corr) { const { m } = mdT(), gm = st.gammaAR(R.r1, m); c.push(card('Memory', 'warn', 'Correlated', 'Neighbouring readings lean on each other, so averaging helps less than √n promises. The repeatability line is widened by √γ = ' + Math.sqrt(gm).toFixed(2) + ' for a mean of m = ' + m + '.', 'r₁ = ' + R.r1.toFixed(3) + ' (bias-corrected) > ' + R.r1lim.toFixed(3) + ' · effective n ≈ ' + Math.max(1, (R.N * (1 - R.r1)) / (1 + R.r1)).toFixed(1) + ' of ' + R.N)); }
    else if (R.r1 < -R.r1lim) c.push(card('Memory', 'info', 'Alternating', 'Neighbouring readings swing opposite ways, so averaging beats √n here. The machine stays cautious and does not shrink anything for it.', 'r₁ = ' + R.r1.toFixed(3) + ' (bias-corrected) < −' + R.r1lim.toFixed(3)));
    else c.push(card('Memory', 'ok', 'Fine', 'Readings behave as independent.', 'lag-1 r₁ = ' + R.r1.toFixed(3) + ' (bias-corrected; limit ±' + R.r1lim.toFixed(3) + ')'));
    if (R.k === 1) c.push(card('Day-to-day', 'info', 'One group', 'One run, so day-to-day effects are not in this data. Spread readings over several days (one column each) to capture them.'));
    else if (R.A.p < 0.05) c.push(card('Day-to-day', 'warn', 'Real', 'The ' + R.k + ' groups differ by more than their own scatter explains. That effect is measured here and counted as its own line.', 'F = ' + R.A.F.toFixed(2) + ', p = ' + pf(R.A.p) + ' · s_b = ' + g4(R.A.sb) + u));
    else c.push(card('Day-to-day', 'ok', 'Small', 'No significant difference between the ' + R.k + ' groups. Its small estimate is still counted.', 'F = ' + R.A.F.toFixed(2) + ', p = ' + pf(R.A.p) + ' · s_b = ' + g4(R.A.sb) + u));
    const res = resNow();
    if (!(res > 0)) c.push(card('Resolution', 'info', 'Note', 'Enter the digit step (one count of the display) above to check it.'));
    else if (R.sr === 0) c.push(card('Resolution', 'bad', 'Blind', 'The readings never changed: the scatter cannot see below one digit. The resolution row carries this.', 'digit ' + g4(res) + u));
    else if (R.sr < res) c.push(card('Resolution', 'warn', 'Coarse', 'The scatter is smaller than one digit, so the resolution row must be counted.', 's_r = ' + (R.sr / res).toFixed(2) + ' digits'));
    else c.push(card('Resolution', 'ok', 'Fine', 'The scatter spans several digits, so resolution already shows up in it. Its row is kept, which is the cautious choice; tick "in data" to drop it.', 's_r = ' + (R.sr / res).toFixed(1) + ' digits of ' + g4(res) + u));
    $('#ab-diag').innerHTML = c.join('');
  };
  const renderTA = () => {
    const A = typeA(), u = S.units ? ' ' + esc(S.units) : '';
    $('#ab-Tl').style.display = R.trSig ? '' : 'none';
    $('#ab-typea').innerHTML = '<p class="small"><b>From your data:</b> ' + A.map((l) => esc(l.name.replace(/ \(from.*\)$/, '')) + ' u = <b>' + g4(l.u) + u + '</b> (' + l.how + ', ν = ' + nuTxt(l.nu) + ')').join(' · ') +
      '. ' + (R.k > 1 ? 'Each group is a ' + (R.k === 1 ? 'run' : 'group') + ' of about ' + Math.round(R.N / R.k) + ' readings.' : '') + '</p>';
  };
  const renderTB = () => {
    $('#ab-tbody').innerHTML = S.rows.map((r) => '<tr data-id="' + r.id + '"><td class="src" data-l="Source"><input type="text" class="nm" value="' + esc(r.name) + '" aria-label="Source name"><div class="small mut why"></div></td>' +
      '<td data-l="Value as stated"><input type="number" step="any" class="v" value="' + esc(r.v) + '" placeholder="' + (r.id === 'res' ? 'auto' : 'type it') + '" aria-label="Value"></td>' +
      '<td data-l="Shape"><select class="dist" aria-label="Shape">' + Object.entries(DISTS).map(([k, v]) => '<option value="' + k + '"' + (k === r.dist ? ' selected' : '') + '>' + v[0] + '</option>').join('') + '</select></td>' +
      '<td data-l="k"><input type="number" step="any" class="k" value="' + esc(r.k) + '" aria-label="Coverage factor on the certificate"' + (r.dist !== 'normk' ? ' disabled' : '') + '></td>' +
      '<td data-l="Sensitivity c"><input type="number" step="any" class="c" value="' + esc(r.c) + '" aria-label="Sensitivity coefficient"></td>' +
      '<td data-l="ν (blank = ∞)"><input type="number" step="any" min="1" class="nu" value="' + esc(r.nu) + '" placeholder="∞" aria-label="Degrees of freedom"></td>' +
      '<td data-l="Already in data?"><label class="tg"><input type="checkbox" class="emb"' + (r.rule === 'never' ? ' disabled title="A fixed offset never shows up in the scatter"' : '') + '> in data</label></td>' +
      '<td class="n" data-l="u"><output class="u"></output></td><td><button class="x" aria-label="Remove this row">×</button></td></tr>').join('');
  };
  const syncTB = () => {
    const res = resNow();
    $$('#ab-tbody tr').forEach((tr) => {
      const r = S.rows.find((x) => x.id === tr.dataset.id);
      if (!r) return;
      const c = rowCalc(r), emb = tr.querySelector('.emb');
      emb.checked = c.emb;
      tr.classList.toggle('emb', c.emb);
      tr.querySelector('.k').disabled = r.dist !== 'normk';
      tr.querySelector('.u').textContent = isFinite(c.u) ? g4(c.cu) : '';
      let why = '';
      if (r.rule === 'never') why = 'Never in the data: a fixed offset is invisible to the scatter.';
      else if (r.rule === 'res') why = res > 0 ? (r.v === '' ? 'Auto: half of the ' + g4(res) + ' digit. ' : '') + (R && R.sr >= res ? 'Already shows up in your scatter; kept to be cautious.' : 'Your scatter is finer than a digit: count it.') : 'Enter the digit step in step 1.';
      else if (c.emb) why = 'Already in your data: you said it varied while you measured.';
      else if (r.rule !== 'custom') why = 'Not in your data unless you tick it in step 4.';
      tr.querySelector('.why').textContent = why;
    });
  };
  const lastBudget = { rows: [] };
  const calc = () => {
    if (!R) {
      ['#ab-stmt', '#ab-stmt2', '#ab-reads', '#ab-final', '#ab-pareto'].forEach((q) => ($(q).innerHTML = ''));
      return;
    }
    syncTB();
    renderTA();
    const A = typeA(), B = S.rows.map(rowCalc);
    const lines = A.map((l) => ({ name: l.name, cu: l.u, nu: l.nu, a: l.a, shape: l.half ? 'Rectangular' : 'from data', stated: l.half || l.u, emb: false }))
      .concat(B.filter((b) => b.counted).map((b) => ({ name: b.r.name, cu: b.cu, nu: b.nu, a: false, shape: DISTS[b.r.dist][0], stated: b.v, emb: false })));
    const embRows = B.filter((b) => b.emb && isFinite(b.u));
    const W = st.welch(lines.map((l) => ({ u: l.cu, nu: l.nu })));
    const k = st.tinv2(0.9545, W.nu), U = k * W.uc, r2 = st.round2(U);
    const y = S.y !== '' && isFinite(+S.y) ? +S.y : R.gm, unit = S.units ? ' ' + S.units : '';
    const v2 = lines.reduce((s, l) => s + (l.cu > 0 ? l.cu * l.cu : 0), 0);
    lines.forEach((l) => (l.share = v2 > 0 ? (l.cu * l.cu) / v2 : 0));
    $('#ab-stmt').textContent = W.uc > 0 ? 'y = ' + st.fixed(y, r2.dec) + ' ± ' + st.fixed(r2.U, r2.dec) + unit : 'y = ' + g4(y) + unit;
    $('#ab-stmt2').textContent = W.uc > 0 ? '(k = ' + k.toFixed(2) + ', coverage probability about 95 %, ν_eff = ' + nuTxt(W.nu) + '). U is rounded up to two significant digits and y to the same decimal place.' : '';
    const tol = S.tol !== '' ? +S.tol : NaN;
    $('#ab-reads').innerHTML = '<div class="read"><div class="k">u_c</div><div class="v">' + g4(W.uc) + '</div></div><div class="read"><div class="k">ν_eff</div><div class="v">' + nuTxt(W.nu) + '</div></div>' +
      '<div class="read"><div class="k">k (95.45 %)</div><div class="v">' + k.toFixed(3) + '</div></div><div class="read hl"><div class="k">U = k·u_c</div><div class="v">' + g4(U) + '</div></div>' +
      (tol > 0 ? '<div class="read"><div class="k">TUR</div><div class="v">' + (tol / U).toFixed(1) + ' : 1</div></div>' : '');
    const dom = lines.reduce((b, l, i) => (l.cu > (lines[b] ? lines[b].cu : -1) ? i : b), 0);
    $('#ab-final').innerHTML = '<thead><tr><th>Line in the budget</th><th>Shape</th><th>|c·u|</th><th>% of variance</th><th>ν</th></tr></thead><tbody>' +
      lines.map((l, i) => '<tr class="' + (i === dom && l.cu > 0 ? 'dom' : '') + '"><td class="src">' + esc(l.name) + (l.a ? '<span class="tag a">Type A</span>' : '<span class="tag">Type B</span>') + '</td><td data-l="Shape">' + esc(l.shape) + '</td><td class="n" data-l="|c·u|">' + g4(l.cu) + '</td><td class="n" data-l="% of variance">' + (100 * l.share).toFixed(1) + ' %</td><td class="n" data-l="ν">' + nuTxt(l.nu) + '</td></tr>').join('') +
      embRows.map((b) => '<tr class="emb"><td class="src">' + esc(b.r.name) + '<span class="tag">in data</span></td><td data-l="Shape">' + DISTS[b.r.dist][0] + '</td><td class="n" data-l="|c·u|">' + g4(b.cu) + '</td><td class="n" data-l="% of variance">not counted</td><td class="n" data-l="ν">–</td></tr>').join('') + '</tbody>';
    $('#ab-pareto').innerHTML = lines.slice().filter((l) => l.cu > 0).sort((a, b) => b.share - a.share).map((l) => '<div class="pr"><span>' + esc(l.name) + '</span><span class="tr"><i class="' + (l.a ? 'a' : '') + '" style="width:' + (100 * l.share).toFixed(1) + '%"></i></span><output>' + (100 * l.share).toFixed(1) + ' %</output></div>').join('');
    lastBudget.rows = { A, B, W, k, U, r2, y, unit };
    if (touched && B.some((b) => b.counted && b.r.v !== '') && W.uc > 0 && !EO.get('done', {}).auto) { EO.done('auto'); EO.hit('BUDGET DONE!', $('#ab-stmt'), 'fanfare', { size: 44, c: 'green' }); }
  };
  const run = () => {
    const P = parse($('#ab-text').value, S.layout), msg = $('#ab-parse');
    if (P.error) { R = null; msg.innerHTML = '<span class="err">' + esc(P.error) + '</span>'; $('#ab-diag').innerHTML = ''; $('#ab-typea').innerHTML = ''; runFig.draw(); histFig.draw(); calc(); return; }
    R = analyze(P);
    const res = resNow();
    msg.textContent = 'Read ' + P.N + ' readings in ' + P.groups.length + ' group' + (P.groups.length > 1 ? 's' : '') + ' (' + { cols: 'columns are groups', label: 'label, value', time: 'time, value' }[P.lay] + ')' +
      (P.dec !== null ? '; digit step ' + (S.res !== '' ? g4(+S.res) + ' (yours)' : g4(10 ** -P.dec) + ' (from the decimals you pasted)') : '') + '. Grand mean ' + g4(R.gm) + (S.units ? ' ' + S.units : '') + ', s_r ' + g4(R.sr) + '.';
    $('#ab-res').placeholder = res > 0 ? g4(res) : 'auto';
    $('#ab-y').placeholder = g4(R.gm);
    renderDiag();
    runFig.draw();
    histFig.draw();
    calc();
  };

  // ---------- samples and inputs ----------
  const setInputs = () => {
    $('#ab-layout').value = S.layout;
    $('#ab-units').value = S.units;
    $('#ab-res').value = S.res;
    $('#ab-m').value = S.m;
    $('#ab-d').value = S.d;
    $('#ab-T').value = S.T;
    $('#ab-y').value = S.y;
    $('#ab-tol').value = S.tol;
    $$('#ab-varied input').forEach((c) => (c.checked = !!S.varied[c.dataset.var]));
  };
  const load = (key) => {
    const s = EO.SAMPLES[key];
    if (!s) return;
    $('#ab-text').value = s.text;
    Object.assign(S, { layout: s.layout === 'time' ? 'time' : 'auto', units: s.units, res: String(s.res), m: s.m, d: s.d, T: s.T || 0, y: '', tol: key === 'days' ? 2 : '', varied: {}, over: {} });
    (s.varied || []).forEach((v) => (S.varied[v] = true));
    const pre = PRESETS[s.tb] || {};
    S.rows = BASE().map((r) => Object.assign(r, pre[r.id] || {}));
    (pre.extra || []).forEach((x) => S.rows.push(Object.assign({ id: 'x' + uid++, k: 2, c: 1, nu: '', rule: 'custom', dist: 'rect', v: '' }, x)));
    setInputs();
    renderTB();
    run();
  };
  host.addEventListener('click', (e) => {
    const sb = e.target.closest('[data-sample]');
    if (sb) { load(sb.dataset.sample); EO.hit('LOADED!', e, 'kachunk', {}); return; }
    if (e.target.closest('#ab-add')) { S.rows.push({ id: 'x' + uid++, name: 'Another effect', dist: 'rect', k: 2, v: '', c: 1, nu: '', rule: 'custom' }); renderTB(); calc(); const ins = $$('#ab-tbody .nm'); ins[ins.length - 1].select(); return; }
    const x = e.target.closest('.x');
    if (x) { const id = x.closest('tr').dataset.id; S.rows = S.rows.filter((r) => r.id !== id); delete S.over[id]; renderTB(); calc(); EO.hit('POOF!', e, 'pop', {}); return; }
    if (e.target.closest('#ab-copy')) copyTSV(e);
    if (e.target.closest('#ab-csv')) downloadCSV(e);
  });
  let deb = 0;
  host.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'ab-text') { clearTimeout(deb); deb = setTimeout(run, 250); return; }
    if (t.id === 'ab-units') { S.units = t.value; run(); return; }
    if (t.id === 'ab-res') { S.res = t.value; run(); return; }
    const map = { 'ab-m': 'm', 'ab-d': 'd', 'ab-T': 'T', 'ab-y': 'y', 'ab-tol': 'tol' };
    if (map[t.id]) { S[map[t.id]] = t.value; if (R) { renderDiag(); calc(); } return; }
    const tr = t.closest('#ab-tbody tr');
    if (tr) {
      const r = S.rows.find((x) => x.id === tr.dataset.id);
      if (!r) return;
      if (t.classList.contains('nm')) r.name = t.value;
      else if (t.classList.contains('v')) r.v = t.value;
      else if (t.classList.contains('k')) r.k = t.value;
      else if (t.classList.contains('c')) r.c = t.value;
      else if (t.classList.contains('nu')) r.nu = t.value;
      touched = true;
      calc();
    }
  });
  host.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'ab-layout') { S.layout = t.value; run(); return; }
    if (t.dataset.var) { S.varied[t.dataset.var] = t.checked; calc(); EO.hit(t.checked ? 'IN THE DATA!' : 'OUT!', t, 'click', {}); return; }
    const tr = t.closest('#ab-tbody tr');
    if (!tr) return;
    const r = S.rows.find((x) => x.id === tr.dataset.id);
    if (t.classList.contains('dist')) { r.dist = t.value; calc(); }
    if (t.classList.contains('emb')) { S.over[r.id] = t.checked; calc(); }
  });

  // ---------- export ----------
  const tsvRows = () => {
    const b = lastBudget.rows, out = [];
    if (!b || !b.A) return out;
    const num = (v) => (isFinite(v) ? String(+v.toPrecision(10)) : '');
    b.A.forEach((l) => out.push([l.name, l.a ? 'A' : 'B', 'No', num(l.half || l.u), l.half ? 'Rectangular' : 'Normal 1σ', '', '1', isFinite(l.nu) ? num(+l.nu.toFixed(1)) : '', 'Auto-Budget: ' + l.how]));
    b.B.filter((c) => isFinite(c.v)).forEach((c) => out.push([c.r.name, 'B', c.emb ? 'Yes' : 'No', num(c.v), DISTS[c.r.dist][1], c.r.dist === 'normk' ? num(+c.r.k) : '', num(c.c), isFinite(c.nu) ? num(c.nu) : '', c.emb ? 'Already in the data' : '']));
    return out;
  };
  const copyTSV = (e) => {
    const rows = tsvRows();
    if (!rows.length) return;
    const lines = rows.slice(0, 25).map((r) => r.join('\t'));
    while (lines.length < 25) lines.push(new Array(9).fill('').join('\t'));
    const text = lines.join('\n');
    const ok = () => { $('#ab-copied').textContent = 'Copied ' + rows.length + ' rows (padded to 25 to clear the example). In the template\'s Budget sheet, click cell C11 and paste. Then paste your readings into its Data sheet, or type your result into Budget!D5.'; EO.hit('COPIED!', e, 'ding', { c: 'green' }); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, () => fallback(text, ok));
    else fallback(text, ok);
  };
  const fallback = (text, ok) => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); ok(); } catch (err) { $('#ab-copied').textContent = 'Your browser blocked the clipboard; use Download as CSV instead.'; }
    ta.remove();
  };
  const downloadCSV = (e) => {
    const b = lastBudget.rows;
    if (!b || !b.A) return;
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const rows = [['Source', 'Type', 'Already in data?', 'Value as stated', 'Distribution', 'k', 'Sensitivity c', 'nu', 'Notes']].concat(tsvRows());
    rows.push([], ['Combined standard uncertainty u_c', g4(b.W.uc)], ['Effective degrees of freedom', nuTxt(b.W.nu)], ['Coverage factor k (95.45 %)', b.k.toFixed(3)], ['Expanded uncertainty U', g4(b.U)],
      ['Result', 'y = ' + st.fixed(b.y, b.r2.dec) + ' ± ' + st.fixed(b.r2.U, b.r2.dec) + b.unit + ' (k = ' + b.k.toFixed(2) + ', about 95 %)']);
    const blob = new Blob(['﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'uncertainty-budget.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    EO.hit('SAVED!', e, 'ding', { c: 'green' });
  };

  load('days');
  EO.renderProgress();
})();
