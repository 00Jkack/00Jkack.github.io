/* Lab kit core: constants, formatting, per-lab and shared storage, progress, physics, an SVG plotter and an uncertainty-budget builder. Shared by every metrology lab. */
(function () {
  'use strict';
  const EO = (window.EO = {});

  // 2019 SI defining constants (exact) and derived constants
  EO.C = 299792458;
  EO.H = 6.62607015e-34;
  EO.E = 1.602176634e-19;
  EO.KB = 1.380649e-23;
  EO.DNU = 9192631770;
  EO.KCD = 683;
  EO.NA = 6.02214076e23;
  EO.KJ = (2 * EO.E) / EO.H; // Hz/V
  EO.RK = EO.H / (EO.E * EO.E); // ohm
  EO.MILE = 1609.344;
  EO.INCH = 0.0254;
  EO.I2 = { f: 473612353604e3, lam: 632.99121258, ur: 2.1e-11 };

  EO.$ = (s, r = document) => r.querySelector(s);
  EO.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  EO.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  EO.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  EO.sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
  EO.sci = (x, d = 2) => {
    if (x === 0) return '0';
    if (!isFinite(x)) return '–';
    const neg = x < 0;
    x = Math.abs(x);
    let e = Math.floor(Math.log10(x));
    let m = x / 10 ** e;
    let ms = m.toFixed(Math.max(0, d - 1));
    if (parseFloat(ms) >= 10) { e += 1; ms = (m / 10).toFixed(Math.max(0, d - 1)); }
    return (neg ? '−' : '') + ms + ' × 10' + EO.sup(e);
  };
  EO.pow = (e) => '10' + EO.sup(e);
  EO.fx = (x, d = 2) => (isFinite(x) ? (x < 0 ? '−' : '') + Math.abs(x).toFixed(d) : '–');
  EO.sg = (x, d = 2) => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d);
  EO.grp = (x, d = 0) => (x < 0 ? '−' : '') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  // length with auto unit
  EO.len = (m, d = 2) => {
    const a = Math.abs(m);
    if (a >= 1) return EO.fx(m, d) + ' m';
    if (a >= 1e-2) return EO.fx(m * 100, d) + ' cm';
    if (a >= 1e-3) return EO.fx(m * 1e3, d) + ' mm';
    if (a >= 1e-6) return EO.fx(m * 1e6, d) + ' µm';
    return EO.fx(m * 1e9, d) + ' nm';
  };
  EO.time = (s, d = 2) => {
    const a = Math.abs(s);
    if (a >= 1e-3) return EO.fx(s * 1e3, d) + ' ms';
    if (a >= 1e-6) return EO.fx(s * 1e6, d) + ' µs';
    if (a >= 1e-9) return EO.fx(s * 1e9, d) + ' ns';
    return EO.fx(s * 1e12, d) + ' ps';
  };

  // ---------- storage and progress ----------
  // each lab keeps its own progress; settings shared across the site (sound, level) live in one key
  const LAB = document.documentElement.dataset.lab || 'site';
  const KEY = LAB === 'eo' ? 'eo-metrology-v1' : 'ee-' + LAB + '-v1';
  EO.labKey = KEY;
  let state = {};
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { state = {}; }
  EO.get = (k, d) => (state[k] === undefined ? d : state[k]);
  EO.set = (k, v) => { state[k] = v; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ } };
  const SKEY = 'ee-site-v1';
  let shared = {};
  try { shared = JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { shared = {}; }
  EO.sget = (k, d) => (shared[k] === undefined ? d : shared[k]);
  EO.sset = (k, v) => { shared[k] = v; try { localStorage.setItem(SKEY, JSON.stringify(shared)); } catch (e) { /* storage unavailable */ } };
  // read another lab's saved progress (for the hub's badge counts)
  EO.peek = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; } };
  EO.done = (id) => {
    const d = EO.get('done', {});
    if (!d[id]) { d[id] = Date.now(); EO.set('done', d); }
    EO.renderProgress();
  };
  EO.renderProgress = () => {
    const d = EO.get('done', {});
    const ids = [...new Set(EO.$$('[data-goal]').map((el) => el.dataset.goal))];
    EO.$$('[data-goal]').forEach((el) => el.classList.toggle('got', !!d[el.dataset.goal]));
    const n = ids.filter((id) => d[id]).length;
    (EO.progressHooks || []).forEach((f) => { try { f(n, ids.length, d); } catch (e) { console.error(e); } });
  };

  // ---------- math ----------
  EO.erf = (x) => {
    const s = x < 0 ? -1 : 1; x = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * x);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x));
    return s * y;
  };
  EO.Phi = (z) => 0.5 * (1 + EO.erf(z / Math.SQRT2));
  EO.phi = (z) => Math.exp(-(z * z) / 2) / Math.sqrt(2 * Math.PI);
  EO.invPhi = (p) => { // Acklam
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    let q, r;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  EO.simpson = (f, a, b, n = 400) => {
    if (n % 2) n++;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return (s * h) / 3;
  };
  EO.rng = (seed) => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  EO.gauss = (r) => { const u = Math.max(1e-12, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // ---------- physics ----------
  // Saturation vapour pressure over water (Magnus form), Pa
  EO.psv = (t) => 611.2 * Math.exp((17.62 * t) / (243.12 + t));
  // Modified Edlén equation (Birch & Downs 1993/1994). lam in nm (vacuum), t in °C, p in Pa, rh in %
  EO.edlen = (lam, t, p, rh) => {
    const s2 = (1000 / lam) ** 2;
    const ns = (8342.54 + 2406147 / (130 - s2) + 15998 / (38.9 - s2)) * 1e-8;
    const ntp = ((p * ns) / 96095.43) * (1 + 1e-8 * (0.601 - 0.00972 * t) * p) / (1 + 0.003661 * t);
    const f = (rh / 100) * EO.psv(t);
    return 1 + ntp - f * (3.7345 - 0.0401 * s2) * 1e-10;
  };
  EO.ngroup = (lam, t, p, rh) => {
    const d = 0.5;
    const dn = (EO.edlen(lam + d, t, p, rh) - EO.edlen(lam - d, t, p, rh)) / (2 * d);
    return EO.edlen(lam, t, p, rh) - lam * dn;
  };
  // Planck spectral radiance, W/(m^2 sr um), lam in um
  EO.planck = (lam, T) => 1.191042972e8 / lam ** 5 / (Math.exp(14387.7688 / (lam * T)) - 1);

  // ---------- colour for canvas ----------
  const probe = document.createElement('i');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  EO.col = (name) => { probe.style.color = 'var(--' + name + ')'; return getComputedStyle(probe).color; };
  EO.alpha = (rgb, a) => { const n = rgb.match(/[\d.]+/g) || [0, 0, 0]; return 'rgba(' + n[0] + ',' + n[1] + ',' + n[2] + ',' + a + ')'; };
  const themeHooks = [];
  EO.onTheme = (fn) => themeHooks.push(fn);
  const fire = () => themeHooks.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
  new MutationObserver(fire).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fire); } catch (e) { /* old browser */ }
  EO.reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  EO.canvas = (cv) => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W, H, dpr };
  };
  // run fn when element is on screen (for animations)
  EO.visible = (el, fn) => {
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((e) => fn(e.isIntersecting)), { threshold: 0.05 });
    io.observe(el);
  };
  // wire a range input to an output and a callback
  EO.range = (id, fmt, cb) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const out = el.closest('.ctl') ? el.closest('.ctl').querySelector('output') : null;
    const upd = () => { if (out) out.textContent = fmt(+el.value); if (cb) cb(+el.value); };
    el.addEventListener('input', upd);
    upd.el = el;
    return upd;
  };
  EO.seg = (host, cb) => {
    const bs = EO.$$('button', host);
    bs.forEach((b) => b.addEventListener('click', () => { bs.forEach((x) => x.setAttribute('aria-pressed', x === b)); cb(b.dataset.v, b); }));
  };

  // ---------- SVG plotter ----------
  let plotId = 0;
  const niceTicks = (min, max, n) => {
    const span = max - min;
    const s0 = span / n;
    const mag = 10 ** Math.floor(Math.log10(s0));
    const err = s0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const t = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) t.push(+v.toPrecision(12));
    return t;
  };
  const mkScale = (ax, a, b) => {
    if (ax.log) {
      const l0 = Math.log10(ax.min), l1 = Math.log10(ax.max);
      const f = (v) => a + ((Math.log10(v) - l0) / (l1 - l0)) * (b - a);
      f.inv = (p) => 10 ** (l0 + ((p - a) / (b - a)) * (l1 - l0));
      return f;
    }
    const f = (v) => a + ((v - ax.min) / (ax.max - ax.min)) * (b - a);
    f.inv = (p) => ax.min + ((p - a) / (b - a)) * (ax.max - ax.min);
    return f;
  };
  const defFmt = (v) => {
    const a = Math.abs(v);
    if (a !== 0 && (a < 1e-3 || a >= 1e6)) return EO.sci(v, 1);
    return String(+v.toPrecision(6)).replace('-', '−');
  };
  const logLabel = (e) => '10<tspan dy="-7" font-size="10">' + String(e).replace('-', '−') + '</tspan>';

  EO.plot = (host, getCfg) => {
    const id = 'pc' + plotId++;
    host.classList.add('fig');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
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
      if (!W || !H) return;
      const narrow = W < 520;
      const m = { l: cfg.ml ?? (narrow ? 46 : 60), r: cfg.mr ?? (narrow ? 12 : 22), t: cfg.mt ?? 14, b: cfg.mb ?? (cfg.x.label ? 46 : 28) };
      const pw = W - m.l - m.r, ph = H - m.t - m.b;
      const sx = mkScale(cfg.x, m.l, m.l + pw), sy = mkScale(cfg.y, m.t + ph, m.t);
      const X = (v) => sx(v).toFixed(1), Y = (v) => sy(v).toFixed(1);
      let s = '<defs><clipPath id="' + id + '"><rect x="' + m.l + '" y="' + m.t + '" width="' + pw + '" height="' + ph + '"/></clipPath></defs>';
      if (cfg.title) svg.setAttribute('aria-label', cfg.title);
      // bands
      (cfg.bands || []).forEach((b) => {
        const x0 = Math.max(m.l, sx(b.x0)), x1 = Math.min(m.l + pw, sx(b.x1));
        if (x1 > x0) {
          s += '<rect class="' + (b.cls || 'band-f') + '" x="' + x0.toFixed(1) + '" y="' + m.t + '" width="' + (x1 - x0).toFixed(1) + '" height="' + ph + '"/>';
          if (b.label && x1 - x0 > 24) s += '<text x="' + ((x0 + x1) / 2).toFixed(1) + '" y="' + (m.t + 14) + '" text-anchor="middle" font-size="12">' + b.label + '</text>';
        }
      });
      // y grid and ticks
      const yt = cfg.y.log
        ? Array.from({ length: Math.floor(Math.log10(cfg.y.max)) - Math.ceil(Math.log10(cfg.y.min)) + 1 }, (_, i) => 10 ** (Math.ceil(Math.log10(cfg.y.min)) + i)).filter((v, i, arr) => !narrow || arr.length < 7 || i % 2 === 0)
        : cfg.y.ticks || niceTicks(cfg.y.min, cfg.y.max, narrow ? 4 : 5);
      yt.forEach((v) => {
        const y = Y(v);
        s += '<line class="grid" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + y + '" y2="' + y + '"/>';
        const lab = cfg.y.log ? logLabel(Math.round(Math.log10(v))) : (cfg.y.fmt || defFmt)(v);
        s += '<text x="' + (m.l - 7) + '" y="' + y + '" dy="4" text-anchor="end">' + lab + '</text>';
      });
      // x ticks
      let xt;
      if (cfg.x.log) {
        xt = [];
        for (let e = Math.ceil(Math.log10(cfg.x.min)); e <= Math.floor(Math.log10(cfg.x.max)); e++) xt.push(10 ** e);
        if (cfg.x.minor) {
          const extra = [];
          xt.forEach((v) => [2, 5].forEach((k) => { if (v * k <= cfg.x.max) extra.push(v * k); }));
          if (cfg.x.min < xt[0]) [2, 5].forEach((k) => { const v = (xt[0] / 10) * k; if (v >= cfg.x.min) extra.push(v); });
          xt = xt.concat(extra).sort((a, b) => a - b);
        }
      } else xt = cfg.x.ticks || niceTicks(cfg.x.min, cfg.x.max, narrow ? 4 : 7);
      if (narrow && xt.length > 6) xt = xt.filter((_, i) => i % 2 === 0);
      xt.forEach((v) => {
        const x = X(v);
        s += '<line class="grid" x1="' + x + '" x2="' + x + '" y1="' + m.t + '" y2="' + (m.t + ph) + '" opacity=".6"/>';
        const lab = cfg.x.log && !cfg.x.minor ? logLabel(Math.round(Math.log10(v))) : (cfg.x.fmt || defFmt)(v);
        s += '<text x="' + x + '" y="' + (m.t + ph + 18) + '" text-anchor="middle">' + lab + '</text>';
      });
      s += '<line class="axis" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + (m.t + ph) + '" y2="' + (m.t + ph) + '"/>';
      if (cfg.x.label) s += '<text x="' + (m.l + pw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + cfg.x.label + '</text>';
      // reference lines
      (cfg.hlines || []).forEach((h) => {
        if (h.y < cfg.y.min || h.y > cfg.y.max) return;
        const y = Y(h.y);
        s += '<line class="' + (h.cls || 's-mut dash') + '" x1="' + m.l + '" x2="' + (m.l + pw) + '" y1="' + y + '" y2="' + y + '"/>';
        if (h.label) s += '<text class="lab" x="' + (h.right ? m.l + pw - 4 : m.l + 6) + '" y="' + y + '" dy="-6" text-anchor="' + (h.right ? 'end' : 'start') + '">' + h.label + '</text>';
      });
      (cfg.vlines || []).forEach((v) => {
        if (v.x < cfg.x.min || v.x > cfg.x.max) return;
        const x = X(v.x);
        s += '<line class="' + (v.cls || 's-mut dash') + '" x1="' + x + '" x2="' + x + '" y1="' + m.t + '" y2="' + (m.t + ph) + '"/>';
        if (v.label) s += '<text class="lab" x="' + x + '" y="' + (m.t + (v.dy || 14)) + '" dx="' + (v.left ? -5 : 5) + '" text-anchor="' + (v.left ? 'end' : 'start') + '">' + v.label + '</text>';
      });
      // series
      s += '<g clip-path="url(#' + id + ')">';
      (cfg.series || []).forEach((se) => {
        const pts = se.pts.filter((p) => isFinite(p[0]) && isFinite(p[1]) && (!cfg.y.log || p[1] > 0) && (!cfg.x.log || p[0] > 0));
        if (pts.length < 2) return;
        let d = '';
        pts.forEach((p, i) => { d += (i ? 'L' : 'M') + X(p[0]) + ',' + Y(EO.clamp(p[1], cfg.y.log ? cfg.y.min / 10 : cfg.y.min - (cfg.y.max - cfg.y.min), cfg.y.max * (cfg.y.log ? 10 : 2))); });
        if (se.fill) s += '<path d="' + d + 'L' + X(pts[pts.length - 1][0]) + ',' + (m.t + ph) + 'L' + X(pts[0][0]) + ',' + (m.t + ph) + 'Z" class="' + se.fill + '" stroke="none"/>';
        s += '<path d="' + d + '" class="' + (se.cls || 's-ink') + (se.dash ? ' dash' : '') + '"' + (se.w ? ' style="stroke-width:' + se.w + '"' : '') + (se.op ? ' opacity="' + se.op + '"' : '') + '/>';
      });
      s += '</g>';
      // points and direct labels
      (cfg.points || []).forEach((p) => {
        if (p.x < cfg.x.min || p.x > cfg.x.max || p.y < cfg.y.min || p.y > cfg.y.max) return;
        s += '<circle class="dot ' + (p.cls || 'f-ink') + '" cx="' + X(p.x) + '" cy="' + Y(p.y) + '" r="' + (p.r || 5) + '"/>';
        if (p.label) s += '<text class="lab" x="' + X(p.x) + '" y="' + Y(p.y) + '" dx="' + (p.dx ?? 8) + '" dy="' + (p.dy ?? -8) + '" text-anchor="' + (p.anchor || 'start') + '">' + p.label + '</text>';
      });
      (cfg.labels || []).forEach((l) => {
        s += '<text class="lab" x="' + X(l.x) + '" y="' + Y(l.y) + '" dx="' + (l.dx || 0) + '" dy="' + (l.dy || 0) + '" text-anchor="' + (l.anchor || 'start') + '">' + l.text + '</text>';
      });
      if (cfg.y.label) s += '<text class="lab" x="' + (m.l + 6) + '" y="' + (m.t + 14) + '">' + cfg.y.label + '</text>';
      s += '<g class="hov"></g>';
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.innerHTML = s;
      geo = { cfg, sx, sy, m, pw, ph, W };
    };

    const nearest = (pts, x) => {
      let lo = 0, hi = pts.length - 1;
      if (!pts.length) return null;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid][0] < x) lo = mid; else hi = mid; }
      return Math.abs(pts[lo][0] - x) < Math.abs(pts[hi][0] - x) ? pts[lo] : pts[hi];
    };
    const move = (ev) => {
      if (!geo || geo.cfg.hover === false) return;
      const r = svg.getBoundingClientRect();
      const px = ev.clientX - r.left, py = ev.clientY - r.top;
      const { cfg, sx, sy, m, pw, ph } = geo;
      const g = svg.querySelector('.hov');
      if (px < m.l || px > m.l + pw || py < m.t - 6 || py > m.t + ph + 6) { tip.hidden = true; if (g) g.innerHTML = ''; return; }
      const x = sx.inv(px);
      let h = '<line class="xh" x1="' + px.toFixed(1) + '" x2="' + px.toFixed(1) + '" y1="' + m.t + '" y2="' + (m.t + ph) + '"/>';
      const rows = [];
      (cfg.series || []).forEach((se) => {
        if (se.hover === false || !se.label) return;
        const p = nearest(se.pts, x);
        if (!p || !isFinite(p[1]) || p[1] < cfg.y.min || p[1] > cfg.y.max) return;
        h += '<circle class="dot ' + (se.cls || 's-ink').replace('s-', 'f-').replace(' dash', '') + '" cx="' + sx(p[0]).toFixed(1) + '" cy="' + sy(p[1]).toFixed(1) + '" r="4.5"/>';
        rows.push(se.label + ': <b>' + (cfg.tipY || defFmt)(p[1], se) + '</b>');
      });
      if (g) g.innerHTML = h;
      const head = (cfg.tipX || defFmt)(x);
      tip.innerHTML = head + (rows.length ? '<br>' + rows.join('<br>') : '');
      tip.hidden = false;
      tip.style.left = px + 'px';
      tip.style.top = py + 'px';
      tip.classList.toggle('left', px > geo.W * 0.6);
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerleave', () => { tip.hidden = true; const g = svg.querySelector('.hov'); if (g) g.innerHTML = ''; });
    const ro = new ResizeObserver(draw);
    ro.observe(host);
    draw();
    return { draw };
  };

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
})();
