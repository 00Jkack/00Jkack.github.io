/* Statistics engine for the uncertainty lab (EO.st) and a small SVG chart with bars, lines, dots and hover (EO.chart).
   Distributions are computed from the regularized incomplete beta and gamma functions, so t, F and chi-square
   quantiles match the published tables. Everything the Auto-Budget does is built from the functions here. */
(function () {
  'use strict';
  const st = (EO.st = {});
  const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
  st.sum = sum;
  st.mean = (a) => sum(a) / a.length;
  st.devsq = (a) => { const m = st.mean(a); let s = 0; for (const v of a) s += (v - m) * (v - m); return s; };
  st.variance = (a) => (a.length > 1 ? st.devsq(a) / (a.length - 1) : NaN);
  st.sd = (a) => Math.sqrt(st.variance(a));
  st.median = (a) => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };

  // ---------- special functions ----------
  const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  st.lgamma = (x) => {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - st.lgamma(1 - x);
    x -= 1;
    let a = LG[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  };
  const TINY = 1e-300;
  const betacf = (x, a, b) => { // modified Lentz continued fraction (Numerical Recipes)
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - (qab * x) / qap;
    if (Math.abs(d) < TINY) d = TINY;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 400; m++) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d; h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 3e-16) break;
    }
    return h;
  };
  st.ibeta = (x, a, b) => { // regularized incomplete beta I_x(a, b)
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(st.lgamma(a + b) - st.lgamma(a) - st.lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? (bt * betacf(x, a, b)) / a : 1 - (bt * betacf(1 - x, b, a)) / b;
  };
  st.gammap = (a, x) => { // regularized lower incomplete gamma P(a, x)
    if (x <= 0) return 0;
    const lead = Math.exp(-x + a * Math.log(x) - st.lgamma(a));
    if (x < a + 1) {
      let ap = a, del = 1 / a, s = del;
      for (let n = 0; n < 600; n++) { ap += 1; del *= x / ap; s += del; if (Math.abs(del) < Math.abs(s) * 1e-16) break; }
      return s * lead;
    }
    let b = x + 1 - a, c = 1 / TINY, d = 1 / b, h = d;
    for (let i = 1; i < 600; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < TINY) d = TINY;
      c = b + an / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return 1 - lead * h;
  };
  const erfc = (x) => { // fractional error below 1.2e-7 everywhere (Numerical Recipes erfcc)
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  };

  // ---------- distributions ----------
  st.npdf = (z) => Math.exp(-(z * z) / 2) / Math.sqrt(2 * Math.PI);
  st.ncdf = (z) => 0.5 * erfc(-z / Math.SQRT2);
  st.nsf = (z) => 0.5 * erfc(z / Math.SQRT2);
  st.ninv = (p) => { // Acklam start plus one Halley step
    let x = EO.invPhi(p);
    const e = st.ncdf(x) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
    x -= u / (1 + (x * u) / 2);
    return x;
  };
  st.tpdf = (t, nu) => (isFinite(nu) ? Math.exp(st.lgamma((nu + 1) / 2) - st.lgamma(nu / 2) - 0.5 * Math.log(nu * Math.PI) - ((nu + 1) / 2) * Math.log(1 + (t * t) / nu)) : st.npdf(t));
  st.tp2 = (t, nu) => (isFinite(nu) ? st.ibeta(nu / (nu + t * t), nu / 2, 0.5) : 2 * st.nsf(Math.abs(t))); // P(|T| > t)
  st.tcdf = (t, nu) => (t >= 0 ? 1 - st.tp2(t, nu) / 2 : st.tp2(t, nu) / 2);
  // k with P(|T| <= k) = p. The GUM truncates nu_eff to a whole number (G.4.1); trunc=false keeps it as is.
  st.tinv2 = (p, nu, trunc = true) => {
    if (!isFinite(nu) || nu > 1e8) return st.ninv(0.5 + p / 2);
    if (trunc) nu = Math.max(1, Math.floor(nu + 1e-9));
    const tail = 1 - p;
    let lo = 0, hi = 4;
    while (st.tp2(hi, nu) > tail && hi < 1e12) hi *= 2;
    for (let i = 0; i < 200 && hi - lo > 1e-13 * hi; i++) { const mid = (lo + hi) / 2; if (st.tp2(mid, nu) > tail) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  st.fsf = (f, d1, d2) => (f <= 0 ? 1 : st.ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2)); // P(F > f)
  st.chi2cdf = (x, k) => st.gammap(k / 2, x / 2);
  st.chi2inv = (p, k) => {
    let lo = 0, hi = Math.max(10, 4 * k);
    while (st.chi2cdf(hi, k) < p) hi *= 2;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (st.chi2cdf(mid, k) < p) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };

  // ---------- estimators and tests ----------
  st.linreg = (x, y) => {
    const n = x.length, mx = st.mean(x), my = st.mean(y);
    let sxx = 0, sxy = 0;
    for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); }
    const b = sxy / sxx, a = my - b * mx;
    let sse = 0;
    for (let i = 0; i < n; i++) sse += (y[i] - a - b * x[i]) ** 2;
    const s = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN, seb = s / Math.sqrt(sxx), t = b / seb;
    return { n, a, b, s, seb, t, p: n > 2 && isFinite(t) ? st.tp2(t, n - 2) : NaN, resid: y.map((v, i) => v - a - b * x[i]) };
  };
  st.anova = (groups) => {
    const gs = groups.filter((g) => g.length);
    const k = gs.length, N = gs.reduce((s, g) => s + g.length, 0);
    const gm = st.mean(gs.flat());
    let ssw = 0, ssb = 0;
    const means = gs.map(st.mean);
    gs.forEach((g, j) => { ssw += g.length > 1 ? st.devsq(g) : 0; ssb += g.length * (means[j] - gm) ** 2; });
    const dfw = N - k, dfb = k - 1;
    const msw = dfw > 0 ? ssw / dfw : NaN, msb = dfb > 0 ? ssb / dfb : NaN;
    const F = msw > 0 && dfb > 0 ? msb / msw : NaN;
    const n0 = dfb > 0 ? (N - gs.reduce((s, g) => s + g.length * g.length, 0) / N) / dfb : NaN;
    const sb2 = dfb > 0 && dfw > 0 ? Math.max(0, (msb - msw) / n0) : 0;
    const sr = dfw > 0 ? Math.sqrt(msw) : NaN;
    return { k, N, gm, ssw, ssb, dfw, dfb, msw, msb, F, p: isFinite(F) ? st.fsf(F, dfb, dfw) : NaN, n0, sr, sb: Math.sqrt(sb2),
      sR: Math.sqrt((isFinite(sr) ? sr * sr : 0) + sb2), nur: dfw, nub: sb2 > 0 ? (msb - msw) ** 2 / (msb * msb / dfb + msw * msw / dfw) : NaN,
      means, ns: gs.map((g) => g.length) };
  };
  st.acf1 = (x) => {
    const n = x.length, m = st.mean(x);
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { den += (x[i] - m) ** 2; if (i < n - 1) num += (x[i] - m) * (x[i + 1] - m); }
    return den > 0 ? num / den : NaN;
  };
  // variance factor for the mean of m consecutive AR(1) readings with lag-1 correlation r
  st.gammaAR = (r, m) => (r > 0 && r < 1 && m > 1 ? 1 + 2 * (r / (1 - r) - (r * (1 - r ** m)) / (m * (1 - r) ** 2)) : 1);
  // Grubbs: largest deviation from its own group mean, scaled by the pooled s
  st.grubbs = (resid, s, alpha = 0.05) => {
    const N = resid.length;
    if (N < 3 || !(s > 0)) return null;
    let im = 0;
    resid.forEach((r, i) => { if (Math.abs(r) > Math.abs(resid[im])) im = i; });
    const t = st.tinv2(1 - alpha / N, N - 2, false);
    const Gc = ((N - 1) / Math.sqrt(N)) * Math.sqrt((t * t) / (N - 2 + t * t));
    const G = Math.abs(resid[im]) / s;
    return { G, Gc, i: im, flag: G > Gc };
  };
  // Anderson-Darling normality test, mean and variance estimated (D'Agostino and Stephens 1986)
  st.adtest = (x) => {
    const n = x.length;
    if (n < 8) return null;
    const m = st.mean(x), s = st.sd(x);
    if (!(s > 0)) return null;
    const z = x.map((v) => (v - m) / s).sort((a, b) => a - b);
    let S = 0;
    for (let i = 0; i < n; i++) S += (2 * i + 1) * (Math.log(Math.max(st.ncdf(z[i]), TINY)) + Math.log(Math.max(st.nsf(z[n - 1 - i]), TINY)));
    const A2 = -n - S / n, A = A2 * (1 + 0.75 / n + 2.25 / (n * n));
    let p;
    if (A >= 0.6) p = Math.exp(1.2937 - 5.709 * A + 0.0186 * A * A);
    else if (A >= 0.34) p = Math.exp(0.9177 - 4.279 * A - 1.38 * A * A);
    else if (A >= 0.2) p = 1 - Math.exp(-8.318 + 42.796 * A - 59.938 * A * A);
    else p = 1 - Math.exp(-13.436 + 101.14 * A - 223.73 * A * A);
    return { A2, A, p: Math.min(1, Math.max(0, p)) };
  };
  st.skew = (x) => { const n = x.length, m = st.mean(x), s = st.sd(x); if (n < 3 || !(s > 0)) return NaN; return (n / ((n - 1) * (n - 2))) * sum(x.map((v) => ((v - m) / s) ** 3)); };
  st.welch = (rows) => { // rows: [{u, nu}], u already multiplied by its sensitivity coefficient
    let v = 0, den = 0;
    rows.forEach((r) => { v += r.u * r.u; if (r.u > 0 && isFinite(r.nu) && r.nu > 0) den += r.u ** 4 / r.nu; });
    const uc = Math.sqrt(v);
    return { uc, nu: den > 0 ? uc ** 4 / den : Infinity };
  };
  // round U up to two significant digits; return the decimal places used
  st.round2 = (U) => {
    if (!(U > 0) || !isFinite(U)) return { U, dec: 2 };
    const dec = 1 - Math.floor(Math.log10(U)), f = 10 ** dec;
    return { U: Math.ceil(+(U * f).toPrecision(12)) / f, dec };
  };
  st.fixed = (x, dec) => (dec >= 0 ? x.toFixed(dec) : (Math.round(x / 10 ** -dec) * 10 ** -dec).toFixed(0)).replace('-', '−');
  st.gauss = () => EO.gauss(Math.random);
  st.DIST = { // shape: divisor, sampler on half-width a
    rect: { n: 'Rectangular', div: Math.sqrt(3), draw: (a) => a * (2 * Math.random() - 1) },
    tri: { n: 'Triangular', div: Math.sqrt(6), draw: (a) => a * (Math.random() + Math.random() - 1) },
    ushape: { n: 'U-shaped', div: Math.SQRT2, draw: (a) => a * Math.sin(2 * Math.PI * Math.random()) },
    norm: { n: 'Normal (U at k = 2)', div: 2, draw: (a) => (a / 2) * st.gauss() }
  };
  // decimals actually written in pasted numbers (a hint for the display resolution)
  st.decimals = (tokens) => {
    let d = 0, sci = false;
    tokens.forEach((t) => { if (/e/i.test(t)) sci = true; const m = t.match(/\.(\d+)/); if (m) d = Math.max(d, m[1].length); });
    return sci ? null : d;
  };

  // ---------- chart: bars, lines, dots, bands, hover ----------
  const NS = 'http://www.w3.org/2000/svg';
  const nice = (min, max, n) => {
    const span = max - min;
    if (!(span > 0)) return [min];
    const s0 = span / n, mag = 10 ** Math.floor(Math.log10(s0)), err = s0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const out = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) out.push(+v.toPrecision(12));
    return out;
  };
  const fmt = (v) => { const a = Math.abs(v); return (a !== 0 && (a < 1e-3 || a >= 1e6) ? v.toExponential(1) : String(+v.toPrecision(6))).replace('-', '−'); };
  st.nice = nice;
  let cid = 0;
  EO.chart = (host, getCfg) => {
    const id = 'sc' + cid++;
    host.classList.add('fig', 'chart');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('role', 'img');
    host.appendChild(svg);
    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.hidden = true;
    host.appendChild(tip);
    let geo = null;
    const draw = () => {
      const cfg = getCfg();
      const W = host.clientWidth, H = host.clientHeight;
      if (!W || !H || !cfg) return;
      const narrow = W < 520;
      const m = { l: cfg.ml ?? (narrow ? 48 : 58), r: cfg.mr ?? 14, t: cfg.mt ?? 14, b: cfg.x.label ? 46 : 28 };
      const pw = W - m.l - m.r, ph = H - m.t - m.b;
      const X = (v) => m.l + ((v - cfg.x.min) / (cfg.x.max - cfg.x.min)) * pw;
      const Y = (v) => m.t + ph - ((v - cfg.y.min) / (cfg.y.max - cfg.y.min)) * ph;
      const f1 = (v) => v.toFixed(1);
      let s = '<defs><clipPath id="' + id + '"><rect x="' + m.l + '" y="' + (m.t - 2) + '" width="' + pw + '" height="' + (ph + 4) + '"/></clipPath></defs>';
      (cfg.bands || []).forEach((b) => {
        const x0 = Math.max(m.l, X(b.x0)), x1 = Math.min(m.l + pw, X(b.x1));
        if (x1 > x0) s += '<rect class="' + (b.cls || 'band-f') + '" x="' + f1(x0) + '" y="' + m.t + '" width="' + f1(x1 - x0) + '" height="' + ph + '"/>' +
          (b.label && x1 - x0 > 30 ? '<text x="' + f1((x0 + x1) / 2) + '" y="' + (m.t + 13) + '" text-anchor="middle" font-size="12">' + b.label + '</text>' : '');
      });
      (cfg.ybands || []).forEach((b) => {
        const y0 = Math.max(m.t, Y(b.y1)), y1 = Math.min(m.t + ph, Y(b.y0));
        if (y1 > y0) s += '<rect class="' + (b.cls || 'band-f') + '" x="' + m.l + '" y="' + f1(y0) + '" width="' + pw + '" height="' + f1(y1 - y0) + '"/>';
      });
      const yt = cfg.y.ticks || nice(cfg.y.min, cfg.y.max, narrow ? 4 : 5);
      yt.forEach((v) => {
        const y = f1(Y(v));
        s += '<line class="grid" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (m.l - 7) + '" y="' + y + '" dy="4" text-anchor="end">' + (cfg.y.fmt || fmt)(v) + '</text>';
      });
      let xt = cfg.x.ticks || nice(cfg.x.min, cfg.x.max, narrow ? 4 : 7);
      if (narrow && xt.length > 7) xt = xt.filter((_, i) => i % 2 === 0);
      xt.forEach((v) => { s += '<text x="' + f1(X(v)) + '" y="' + (m.t + ph + 18) + '" text-anchor="middle">' + (cfg.x.fmt || fmt)(v) + '</text>'; });
      s += '<g clip-path="url(#' + id + ')">';
      const base = Y(Math.max(cfg.y.min, 0));
      (cfg.bars || []).forEach((b, i) => {
        if (!isFinite(b.y)) return;
        const x0 = X(b.x0) + 1, x1 = X(b.x1) - 1, yt0 = Y(b.y);
        const w = x1 - x0, h = base - yt0;
        if (w <= 0 || h <= 0.5) return;
        const r = Math.min(4, w / 2, h);
        s += '<path class="bar ' + (b.cls || 'c1') + '" data-i="' + i + '" d="M' + f1(x0) + ',' + f1(base) + 'V' + f1(yt0 + r) + 'Q' + f1(x0) + ',' + f1(yt0) + ' ' + f1(x0 + r) + ',' + f1(yt0) + 'H' + f1(x1 - r) + 'Q' + f1(x1) + ',' + f1(yt0) + ' ' + f1(x1) + ',' + f1(yt0 + r) + 'V' + f1(base) + 'Z"/>';
      });
      (cfg.lines || []).forEach((ln) => {
        const pts = ln.pts.filter((p) => isFinite(p[0]) && isFinite(p[1]));
        if (pts.length < 2) return;
        const d = pts.map((p, i) => (i ? 'L' : 'M') + f1(X(p[0])) + ',' + f1(Y(EO.clamp(p[1], cfg.y.min - (cfg.y.max - cfg.y.min), cfg.y.max + (cfg.y.max - cfg.y.min))))).join('');
        s += '<path class="ln ' + (ln.cls || 'c2') + (ln.dash ? ' dash' : '') + '" d="' + d + '"' + (ln.w ? ' style="stroke-width:' + ln.w + 'px"' : '') + '/>';
      });
      (cfg.dots || []).forEach((p, i) => {
        if (!isFinite(p.x) || !isFinite(p.y)) return;
        s += '<circle class="dt ' + (p.cls || 'c1') + '" data-d="' + i + '" cx="' + f1(X(p.x)) + '" cy="' + f1(Y(p.y)) + '" r="' + (p.r || 4.5) + '"/>';
      });
      s += '</g>';
      (cfg.hlines || []).forEach((h) => {
        if (h.y < cfg.y.min || h.y > cfg.y.max) return;
        const y = f1(Y(h.y));
        s += '<line class="ref ' + (h.cls || 'mut') + '" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + y + '" y2="' + y + '"/>' +
          (h.label ? '<text class="lab" x="' + (h.left ? m.l + 6 : m.l + pw - 4) + '" y="' + y + '" dy="' + (h.below ? 15 : -6) + '" text-anchor="' + (h.left ? 'start' : 'end') + '">' + h.label + '</text>' : '');
      });
      (cfg.vlines || []).forEach((v) => {
        if (v.x < cfg.x.min || v.x > cfg.x.max) return;
        const x = f1(X(v.x));
        s += '<line class="ref ' + (v.cls || 'mut') + '" x1="' + x + '" x2="' + x + '" y1="' + m.t + '" y2="' + (m.t + ph) + '"/>' +
          (v.label ? '<text class="lab" x="' + x + '" y="' + (m.t + (v.dy || 14)) + '" dx="' + (v.left ? -5 : 5) + '" text-anchor="' + (v.left ? 'end' : 'start') + '">' + v.label + '</text>' : '');
      });
      (cfg.labels || []).forEach((l) => { s += '<text class="lab" x="' + f1(X(l.x)) + '" y="' + f1(Y(l.y)) + '" dx="' + (l.dx || 0) + '" dy="' + (l.dy || 0) + '" text-anchor="' + (l.anchor || 'start') + '">' + l.text + '</text>'; });
      s += '<line class="axis" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + f1(base) + '" y2="' + f1(base) + '"/>';
      if (cfg.x.label) s += '<text x="' + (m.l + pw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + cfg.x.label + '</text>';
      if (cfg.y.label) s += '<text class="lab" x="' + (m.l + 6) + '" y="' + (m.t + 13) + '">' + cfg.y.label + '</text>';
      s += '<g class="hov"></g>';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      if (cfg.title) svg.setAttribute('aria-label', cfg.title);
      svg.innerHTML = s;
      geo = { cfg, X, Y, m, pw, ph, W };
    };
    const hide = () => { tip.hidden = true; const g = svg.querySelector('.hov'); if (g) g.innerHTML = ''; svg.querySelectorAll('.on').forEach((e) => e.classList.remove('on')); };
    svg.addEventListener('pointermove', (ev) => {
      if (!geo) return;
      const { cfg, X, Y, m, pw, ph } = geo;
      const r = svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      if (px < m.l - 4 || px > m.l + pw + 4 || py < m.t - 8 || py > m.t + ph + 8) { hide(); return; }
      svg.querySelectorAll('.on').forEach((e) => e.classList.remove('on'));
      let html = null;
      if (cfg.bars && cfg.bars.length) {
        const i = cfg.bars.findIndex((b) => px >= X(b.x0) && px <= X(b.x1));
        if (i >= 0) { const el = svg.querySelector('[data-i="' + i + '"]'); if (el) el.classList.add('on'); html = cfg.bars[i].tip; }
      }
      if (!html && cfg.dots && cfg.dots.length) {
        let best = -1, bd = 26 * 26;
        cfg.dots.forEach((p, i) => { const d = (X(p.x) - px) ** 2 + (Y(p.y) - py) ** 2; if (d < bd) { bd = d; best = i; } });
        if (best >= 0) { const el = svg.querySelector('[data-d="' + best + '"]'); if (el) el.classList.add('on'); html = cfg.dots[best].tip; }
      }
      const g = svg.querySelector('.hov');
      if (!html && cfg.lines && cfg.lines.some((l) => l.label)) {
        const x = cfg.x.min + ((px - m.l) / pw) * (cfg.x.max - cfg.x.min);
        let h = '<line class="xh" x1="' + px.toFixed(1) + '" x2="' + px.toFixed(1) + '" y1="' + m.t + '" y2="' + (m.t + ph) + '"/>';
        const rows = [];
        cfg.lines.forEach((ln) => {
          if (!ln.label) return;
          let best = null;
          ln.pts.forEach((p) => { if (!best || Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p; });
          if (!best || !isFinite(best[1]) || best[1] < cfg.y.min || best[1] > cfg.y.max) return;
          h += '<circle class="dt ' + (ln.cls || 'c2') + '" cx="' + X(best[0]).toFixed(1) + '" cy="' + Y(best[1]).toFixed(1) + '" r="5"/>';
          rows.push(ln.label + ': <b>' + (cfg.tipY || fmt)(best[1]) + '</b>');
        });
        if (g) g.innerHTML = h;
        html = (cfg.tipX || fmt)(x) + (rows.length ? '<br>' + rows.join('<br>') : '');
      } else if (g) g.innerHTML = '';
      if (!html) { hide(); return; }
      tip.innerHTML = html;
      tip.hidden = false;
      tip.style.left = px + 'px';
      tip.style.top = py + 'px';
      tip.classList.toggle('left', px > geo.W * 0.6);
    });
    svg.addEventListener('pointerleave', hide);
    new ResizeObserver(draw).observe(host);
    draw();
    return { draw };
  };
  // histogram helper: bin values into bars for EO.chart
  st.hist = (vals, lo, hi, nb, cls, fmtv) => {
    const w = (hi - lo) / nb, cnt = new Array(nb).fill(0);
    vals.forEach((v) => { const i = Math.floor((v - lo) / w); if (i >= 0 && i < nb) cnt[i]++; else if (v === hi) cnt[nb - 1]++; });
    const f = fmtv || fmt;
    return { w, cnt, bars: cnt.map((c, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, y: c, cls: cls || 'c1', tip: f(lo + i * w) + ' to ' + f(lo + (i + 1) * w) + '<br><b>' + c + '</b>' })) };
  };
})();
