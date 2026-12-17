/* Stats lab, part 2: the vector stacker and tolerance stack, the guess-your-weight booth, the data factory and the reflex drill. */
(function () {
  'use strict';
  const { $ } = EO;
  const st = EO.st;
  const g3 = (v) => (isFinite(v) ? (+v.toPrecision(3)).toString().replace('-', '−') : '–');

  // ---------- vector stacker ----------
  (() => {
    const host = $('#vec');
    if (!host) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    host.appendChild(svg);
    const v = { u1: 0.6, u2: 0.8, r: 0 };
    const draw = () => {
      const W = host.clientWidth, H = host.clientHeight;
      if (!W) return;
      const th = Math.acos(EO.clamp(v.r, -1, 1));
      const B = [v.u1 + v.u2 * Math.cos(th), v.u2 * Math.sin(th)];
      const xs = [0, v.u1, B[0]], ys = [0, 0, B[1]];
      const sc = Math.min((W - 80) / 2, (H - 70) / 1.05);
      const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys);
      const ox = (W - (maxX + minX) * sc) / 2, oy = H / 2 + (maxY * sc) / 2;
      const P = (x, y) => [ox + x * sc, oy - y * sc];
      const O = P(0, 0), A = P(v.u1, 0), Bp = P(B[0], B[1]);
      const arrow = (p, q, cls, mk) => '<line class="' + cls + '" x1="' + p[0].toFixed(1) + '" y1="' + p[1].toFixed(1) + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '" marker-end="url(#' + mk + ')"/>';
      const mid = (p, q, dx, dy) => [(p[0] + q[0]) / 2 + dx, (p[1] + q[1]) / 2 + dy];
      const ext = P(v.u1 + 0.25, 0), ar = 30;
      let s = '<defs>' + ['m1:var(--c1)', 'm2:var(--c2)', 'mr:var(--ink)'].map((d) => { const [id, c] = d.split(':'); return '<marker id="' + id + '" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:' + c + '"/></marker>'; }).join('') + '</defs>';
      s += '<line class="arc" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + ext[0] + '" y2="' + ext[1] + '"/>';
      if (th > 0.03) s += '<path class="arc" d="M' + (A[0] + ar) + ',' + A[1] + ' A' + ar + ',' + ar + ' 0 0 0 ' + (A[0] + ar * Math.cos(th)).toFixed(1) + ',' + (A[1] - ar * Math.sin(th)).toFixed(1) + '"/><text x="' + (A[0] + (ar + 14) * Math.cos(th / 2)).toFixed(1) + '" y="' + (A[1] - (ar + 14) * Math.sin(th / 2) + 5).toFixed(1) + '" text-anchor="middle">θ</text>';
      s += arrow(O, A, 'a1', 'm1') + arrow(A, Bp, 'a2', 'm2') + arrow(O, Bp, 'ar', 'mr');
      const l1 = mid(O, A, 0, 22), l2 = mid(A, Bp, 16, 0), l3 = mid(O, Bp, -16, -10);
      s += '<text x="' + l1[0] + '" y="' + l1[1] + '" text-anchor="middle">u₁</text><text x="' + l2[0] + '" y="' + l2[1] + '">u₂</text><text x="' + l3[0] + '" y="' + l3[1] + '" text-anchor="end">u_c</text>';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = s;
    };
    const upd = () => {
      const uc = Math.sqrt(Math.max(0, v.u1 * v.u1 + v.u2 * v.u2 + 2 * v.r * v.u1 * v.u2));
      $('#vec-uc').textContent = uc.toFixed(3);
      $('#vec-rss').textContent = Math.hypot(v.u1, v.u2).toFixed(3);
      $('#vec-lin').textContent = (v.u1 + v.u2).toFixed(3);
      $('#vec-th').textContent = ((Math.acos(EO.clamp(v.r, -1, 1)) * 180) / Math.PI).toFixed(0) + '°';
      const msg = $('#vec-msg');
      if (v.r <= -0.97 && Math.abs(v.u1 - v.u2) <= 0.02) {
        msg.textContent = 'Opposite and equal: the two errors cancel. This is why a substitution measurement against a near-identical standard beats measuring each one separately.';
        if (!EO.get('done', {}).cosine) { EO.done('cosine'); EO.hit('CANCELLED!', host, 'fanfare', { size: 44, c: 'green' }); }
      } else if (Math.abs(v.r) < 0.03) msg.textContent = 'r = 0: a right angle, so plain root-sum-square (Pythagoras).';
      else if (v.r > 0.97) msg.textContent = 'r = +1: the arrows line up and the uncertainties add straight.';
      else if (v.r < -0.97) msg.textContent = 'r = −1: they point opposite ways. Make them equal to cancel completely.';
      else msg.textContent = 'Correlation ' + v.r.toFixed(2) + ' sets the corner to θ = ' + ((Math.acos(v.r) * 180) / Math.PI).toFixed(0) + '°: ' + (v.r > 0 ? 'wider than RSS.' : 'narrower than RSS.');
      draw();
    };
    EO.range('vec-u1', (x) => x.toFixed(2), (x) => { v.u1 = x; upd(); });
    EO.range('vec-u2', (x) => x.toFixed(2), (x) => { v.u2 = x; upd(); });
    const rr = EO.range('vec-r', (x) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2), (x) => { v.r = x; upd(); });
    if (rr) rr();
    new ResizeObserver(draw).observe(host);
    upd();

    const bars = $('#stk-bars');
    const stack = (n) => {
      const worst = n * 0.05, stat = (2 * Math.sqrt(n) * 0.05) / Math.sqrt(3), mx = 20 * 0.05;
      bars.innerHTML = [['Worst case', worst, 'c2'], ['Statistical, 95 %', stat, 'c1']].map((b) => '<div class="hbar"><span>' + b[0] + '</span><span class="tr"><i class="' + b[2] + '" style="width:' + ((100 * b[1]) / mx).toFixed(1) + '%"></i></span><output>±' + b[1].toFixed(3) + ' mm</output></div>').join('') +
        '<p class="small">' + (n === 1 ? 'One part: nothing to stack. The 95 % band of a single rectangle is even narrower than its ± limit.' : 'The statistical stack is ' + ((100 * stat) / worst).toFixed(0) + ' % of the worst case. The gap grows like √N: ' + n + ' parts, √' + n + ' = ' + Math.sqrt(n).toFixed(2) + '.') + '</p>';
    };
    const sr = EO.range('stk-n', (x) => String(x), stack);
    if (sr) sr();
  })();

  // ---------- guess-your-weight booth ----------
  (() => {
    const host = $('#bo-fig');
    if (!host) return;
    let n = 3, rule = 'two', last = null;
    const kOf = () => (rule === 't' ? st.tinv2(0.9545, n - 1) : 2);
    const plot = EO.chart(host, () => {
      const nu = n - 1, k = kOf(), tp = [], np = [];
      for (let i = 0; i <= 300; i++) { const x = -6 + (12 * i) / 300; tp.push([x, st.tpdf(x, nu)]); np.push([x, st.npdf(x)]); }
      return { title: 'Student t with ' + nu + ' degrees of freedom against the normal curve', x: { min: -6, max: 6, label: 'Error of the mean, in units of s/√n' }, y: { min: 0, max: 0.44, fmt: (v) => v.toFixed(1) },
        lines: [{ pts: np, cls: 'c2', label: 'Normal' }, { pts: tp, cls: 'c1', label: 't, ν = ' + nu }],
        vlines: [{ x: -k, cls: 'ink dash', label: '−k', left: true }, { x: k, cls: 'ink dash', label: '+k = ' + k.toFixed(2) }],
        tipY: (v) => v.toFixed(3) };
    });
    const NUS = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, Infinity];
    const table = () => {
      $('#kt').innerHTML = '<tr><th>ν</th>' + NUS.map((u) => '<td class="' + (u === n - 1 ? 'on' : '') + '">' + (isFinite(u) ? u : '∞') + '</td>').join('') + '</tr><tr><th>k</th>' + NUS.map((u) => '<td class="' + (u === n - 1 ? 'on' : '') + '">' + st.tinv2(0.9545, u).toFixed(2) + '</td>').join('') + '</tr>';
    };
    const show = () => {
      const k = kOf(), theory = 1 - st.tp2(k, n - 1);
      $('#bo-k').textContent = k.toFixed(2);
      if (!last || last.n !== n || last.rule !== rule) {
        $('#bo-cov').textContent = '–';
        $('#bo-miss').textContent = '–';
        $('#bo-msg').textContent = 'Theory for this setting: ' + (100 * theory).toFixed(1) + ' % coverage. Run the booth to see it happen.';
      }
      table();
      plot.draw();
    };
    $('#bo-run').addEventListener('click', (e) => {
      const T = 2000, k = kOf();
      let miss = 0;
      for (let i = 0; i < T; i++) {
        const xs = Array.from({ length: n }, () => st.gauss());
        if (Math.abs(st.mean(xs)) > (k * st.sd(xs)) / Math.sqrt(n)) miss++;
      }
      const cov = 1 - miss / T, theory = 1 - st.tp2(k, n - 1);
      last = { n, rule };
      $('#bo-cov').textContent = (100 * cov).toFixed(1) + ' %';
      $('#bo-miss').textContent = miss + ' of 2,000';
      const msg = $('#bo-msg');
      if (rule === 'two' && n <= 5) msg.textContent = 'The barker missed ' + miss + ' guesses, far more than 1 in 20. With ' + n + ' readings his estimate of the wobble is shaky, and k = 2 is too small. Theory: ' + (100 * theory).toFixed(1) + ' %.';
      else if (rule === 't') msg.textContent = 'k = ' + k.toFixed(2) + ' from Student\'s t brings coverage back to about 95 % (theory ' + (100 * theory).toFixed(2) + ' %), even with ' + n + ' readings.';
      else msg.textContent = 'With ' + n + ' readings the wobble estimate is decent, so k = 2 nearly works: ' + (100 * theory).toFixed(1) + ' % in theory.';
      EO.hit(cov >= 0.94 ? 'PRIZE!' : 'MISSED!', e, cov >= 0.94 ? 'ding' : 'womp', { c: cov >= 0.94 ? 'green' : 'red' });
      if (rule === 't' && n <= 3 && cov >= 0.94 && !EO.get('done', {}).coverage) { EO.done('coverage'); EO.hit('JACKPOT!', host, 'fanfare', { size: 46, c: 'green' }); }
    });
    const br = EO.range('bo-n', (x) => String(x), (x) => { n = x; show(); });
    if (br) br();
    EO.seg($('#bo-rule'), (v2) => { rule = v2; show(); });
    show();
  })();

  // ---------- data factory ----------
  (() => {
    const host = $('#fa-fig');
    if (!host) return;
    const val = (id) => +document.getElementById(id).value;
    let D = null;
    ['fa-sr', 'fa-sb', 'fa-dr', 'fa-rho'].forEach((id) => EO.range(id, (x) => x.toFixed(2), null));
    ['fa-k', 'fa-n'].forEach((id) => EO.range(id, (x) => String(x), null));
    ['fa-sr', 'fa-sb', 'fa-dr', 'fa-rho', 'fa-k', 'fa-n'].forEach((id) => { const u = EO.range(id, (x) => (id === 'fa-k' || id === 'fa-n' ? String(x) : x.toFixed(2)), null); if (u) u(); });
    const make = () => {
      const t = { sr: val('fa-sr'), sb: val('fa-sb'), dr: val('fa-dr'), rho: val('fa-rho'), k: val('fa-k'), n: val('fa-n') };
      const groups = [];
      for (let i = 0; i < t.k; i++) {
        const b = t.sb * st.gauss();
        let e = st.gauss();
        const g = [];
        for (let j = 0; j < t.n; j++) { if (j) e = t.rho * e + Math.sqrt(1 - t.rho * t.rho) * st.gauss(); g.push(10 + b + t.dr * (i + 1) + t.sr * e); }
        groups.push(g);
      }
      const A = st.anova(groups), tr = st.linreg(groups.map((_, i) => i + 1), A.means);
      let num = 0, den = 0;
      groups.forEach((g, j) => g.forEach((x, i) => { const d0 = x - A.means[j]; den += d0 * d0; if (i < g.length - 1) num += d0 * (g[i + 1] - A.means[j]); }));
      D = { t, groups, A, tr, r1: den > 0 ? num / den : NaN };
    };
    const plot = EO.chart(host, () => {
      if (!D) return { x: { min: 0, max: 1 }, y: { min: 0, max: 1 } };
      const { groups, A, tr, t } = D, all = groups.flat(), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * 0.1 || 1;
      const dots = [], bands = [];
      groups.forEach((g, i) => {
        g.forEach((v, j) => dots.push({ x: i + 1 + (j - (g.length - 1) / 2) * (0.7 / Math.max(1, g.length - 1)), y: v, cls: 'c1', r: 3.5, tip: 'Day ' + (i + 1) + ', reading ' + (j + 1) + '<br><b>' + v.toFixed(3) + '</b>' }));
        if (i % 2 === 0) bands.push({ x0: i + 0.5, x1: i + 1.5, cls: 'bgrp' });
      });
      A.means.forEach((m, i) => dots.push({ x: i + 1, y: m, cls: 'c2', r: 6, tip: 'Day ' + (i + 1) + ' mean<br><b>' + m.toFixed(3) + '</b>' }));
      return { title: 'Simulated readings by day, with daily means and the fitted trend', x: { min: 0.5, max: t.k + 0.5, label: 'Day', fmt: (v) => (Number.isInteger(v) ? String(v) : '') }, y: { min: lo - pad, max: hi + pad, fmt: (v) => v.toFixed(1) },
        bands, dots, lines: t.k >= 3 ? [{ pts: [[1, tr.a + tr.b], [t.k, tr.a + tr.b * t.k]], cls: 'c3' }] : [] };
    });
    const show = () => {
      make();
      const { t, A, tr, r1 } = D;
      const row = (q, tv, ev) => '<tr><td>' + q + '</td><td class="n">' + tv + '</td><td class="n">' + ev + '</td></tr>';
      const N = A.N;
      $('#fa-out').innerHTML = '<div class="tbl-wrap"><table class="btab" style="margin-top:10px"><thead><tr><th>Quantity</th><th>You set</th><th>Recovered</th></tr></thead><tbody>' +
        row('Repeatability σ_r', t.sr.toFixed(2), g3(A.sr)) + row('Day-to-day σ_b', t.sb.toFixed(2), g3(A.sb)) +
        row('Drift per day', t.dr.toFixed(2), t.k >= 3 ? g3(tr.b) + (tr.p < 0.05 ? ' ✓ significant' : '') : '–') + row('Within-day ρ', t.rho.toFixed(2), g3(r1)) +
        '</tbody></table></div><p class="small">Uncertainty of the grand mean of all ' + N + ' readings: naive s/√N = <b>' + g3(st.sd(D.groups.flat()) / Math.sqrt(N)) + '</b>, honest √(MS_between/N) = <b>' + g3(Math.sqrt(A.msb / N)) + '</b>. The naive one pretends every reading is independent; day-to-day effects say otherwise.</p>';
      const msg = $('#fa-msg');
      const fp = A.p;
      let s = 'F = ' + g3(A.F) + ', p = ' + (fp < 0.001 ? fp.toExponential(1) : fp.toFixed(3)) + '. ';
      if (t.sb > 0 && fp < 0.01) {
        s += 'Caught: the days differ by more than their own scatter explains, so the day-to-day term belongs in the budget.';
        if (!EO.get('done', {}).factory) { EO.done('factory'); EO.hit('CAUGHT!', host, 'fanfare', { size: 44, c: 'green' }); }
      } else if (t.sb > 0) s += 'Missed: a day-to-day effect this small hides in ' + t.k + ' days of noise. More days (or more readings per day) sharpen the test.';
      else if (Math.abs(t.dr) > 0) s += 'No day-to-day spread was set, but drift makes the days differ anyway: ANOVA sees a trend as day-to-day variation unless you model it.';
      else s += 'No day-to-day effect was set. ' + (fp < 0.05 ? 'This is one of the 1-in-20 false alarms at the 5 % level.' : 'The test agrees.');
      if (t.rho >= 0.5) s += ' With ρ = ' + t.rho.toFixed(2) + ', readings within a day lean on each other: s_r comes out low and the naive s/√N is far too optimistic.';
      msg.textContent = s;
      plot.draw();
    };
    $('#fa-go').addEventListener('click', (e) => { show(); EO.hit('CLANK!', e, 'kachunk', {}); });
    show();
  })();

  // ---------- reflex drill ----------
  (() => {
    const host = $('#rx');
    if (!host) return;
    const pick = EO.pick;
    const nice = (a) => pick(a);
    const gens = [
      () => { const a = nice([0.05, 0.2, 0.5, 1.2, 3]); return { q: 'A spec says ±' + a + ' °C and nothing else. Standard uncertainty?', a: a / Math.sqrt(3), u: '°C', x: 'Rectangular: divide by √3.' }; },
      () => { const d = nice([0.01, 0.1, 0.001, 1]); return { q: 'Display resolution is one digit = ' + d + ' V. Standard uncertainty from resolution?', a: d / 2 / Math.sqrt(3), u: 'V', x: 'Half a digit each way, rectangular: (d/2)/√3.' }; },
      () => { const U = nice([0.4, 1.2, 0.06, 2.4]); return { q: 'Certificate: U = ' + U + ' µV at k = 2. Standard uncertainty?', a: U / 2, u: 'µV', x: 'Divide by the stated k.' }; },
      () => { const s = nice([0.8, 1.5, 0.3, 2.4]), n = nice([4, 9, 16, 25]); return { q: 's = ' + s + ' mV from ' + n + ' readings. Standard uncertainty of their mean?', a: s / Math.sqrt(n), u: 'mV', x: 's/√n.' }; },
      () => { const a = nice([3, 5, 6, 0.3]), b = nice([4, 12, 8, 0.4]); return { q: 'Independent contributions ' + a + ' and ' + b + ' (same units). Combined?', a: Math.hypot(a, b), u: '', x: 'Root-sum-square: √(a² + b²).' }; },
      () => { const nu = nice([2, 3, 4, 9]); return { q: 'ν_eff = ' + nu + '. Coverage factor k for about 95 % (95.45 %)?', a: st.tinv2(0.9545, nu), u: '', x: 'Student\'s t at 95.45 %: few degrees of freedom need a bigger k.' }; },
      () => { const n = nice([4, 5, 10, 20]); return { q: 'You have ' + n + ' readings. How many readings would halve s/√n?', a: 4 * n, u: 'readings', x: 'Halving needs √n to double: four times the readings.' }; },
      () => { const T = nice([10, 4, 2, 1]), U = nice([2.5, 1, 0.5, 0.25]); return { q: 'Tolerance ±' + T + ', expanded uncertainty U = ' + U + '. TUR?', a: T / U, u: ': 1', x: 'TUR = tolerance / U.' }; },
      () => { const a = nice([0.03, 0.1, 0.2, 0.05]); return { q: 'Mismatch limit ±' + a + ' dB, U-shaped. Standard uncertainty?', a: a / Math.SQRT2, u: 'dB', x: 'U-shaped: divide by √2.' }; },
      () => { const a = nice([0.06, 0.3, 1.2, 0.6]); return { q: 'An error of ±' + a + ', most likely near zero (triangular). Standard uncertainty?', a: a / Math.sqrt(6), u: '', x: 'Triangular: divide by √6.' }; },
      () => { const u = nice([0.5, 1, 2]), c = nice([0.2, 5, 11.5]); return { q: 'u(x) = ' + u + ' and the sensitivity c = ' + c + '. Contribution to u(y)?', a: u * c, u: '', x: 'Multiply by the lever arm: |c|·u.' }; },
      () => { const s = nice([2, 4, 6]); return { q: 'Day-to-day s_b = ' + s / 2 + ', repeatability s_r = ' + s + ', you average 4 readings on one day. u?', a: Math.sqrt((s / 2) ** 2 + (s * s) / 4), u: '', x: '√(s_b² + s_r²/m): day-to-day does not average away within a day.' }; }
    ];
    EO.reflex(host, gens, { goal: 'reflex', bestKey: 'rxBest', seconds: 25 });
  })();
})();
