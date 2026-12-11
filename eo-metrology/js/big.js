/* Hero ladder, traceability pyramid, constants, toolbox cards, sorter game */
{
  const { $, $$, sci, esc } = EO;

  // ---------------- hero ladder ----------------
  const chains = {
    inch: {
      name: 'One inch', cls: 'red',
      st: [
        { n: 'Iodine-stabilized HeNe', u: 2.1e-11, d: 'The CIPM value for the ¹²⁷I₂ line at 633 nm: f = 473 612 353 604 kHz, u<sub>r</sub> = 2.1 × 10⁻¹¹. Intrinsic: the iodine molecule sets it, not a calibration.' },
        { n: 'Lab stabilized HeNe', u: 1e-8, d: 'Calibrated by counting its beat note against an iodine laser. Its stability between calibrations sets this level.' },
        { n: 'Wavelength in lab air', u: 1e-7, d: 'λ<sub>air</sub> = λ<sub>vac</sub> / n. Good air temperature, pressure and humidity sensors plus the Edlén or Ciddor equation give about 0.1 ppm.' },
        { n: 'Master block, interferometry', u: 6e-7, d: 'Fringe fraction, wringing film, phase correction and above all the block\'s temperature: about 15 nm on 25.4 mm. Temperature is the dominant term from here down.' },
        { n: 'Working block, comparator', u: 1.5e-6, d: 'Mechanical comparison to the master adds comparator and probe-deformation terms: about 1.5 µin on one inch.' },
        { n: 'Micrometer on the flightline', u: 5e-5, d: 'Calibrated against working blocks. The micrometer\'s own resolution and repeatability set this level, about 50 µin, not the blocks.' }
      ]
    },
    mile: {
      name: 'One mile', cls: 'blue',
      st: [
        { n: 'Cesium fountain clock', u: 2e-16, d: 'Primary frequency standards at national labs realize the SI second to parts in 10¹⁶.' },
        { n: 'Cesium standard or GPS link', u: 1e-13, d: 'A commercial cesium beam standard or a GPS common-view link brings the second to the service lab near 10⁻¹³.' },
        { n: 'GPS-disciplined rubidium', u: 1e-11, d: 'The working timebase. Rubidium is atomic, but its buffer gas shifts the line, so it must be disciplined or calibrated.' },
        { n: 'Time-interval counter', u: 5e-6, d: 'Tens of picoseconds of single-shot resolution against a 10.7 µs delay: about 5 ppm. Note the jump: the clock is no longer the limit.' },
        { n: 'Range simulator delay', u: 1.2e-5, d: 'The programmed delay as calibrated by the counter, plus generator jitter and the zero-offset calibration: about 100 ps.' },
        { n: 'Rangefinder trigger timing', u: 2e-4, d: 'Range walk and threshold timing in the unit under test: 1 to 3 ns, which is 15 to 45 cm. This is the dominant term, a billion times larger than the clock.' }
      ]
    }
  };
  let sel = { c: 'inch', i: 0 };
  const ladder = $('#ladder');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ladder.appendChild(svg);
  let firstDraw = true;
  const starPath = (cx, cy, rx, ry, n) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2, k = i % 2 ? 0.7 : 1;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * k).toFixed(1) + ',' + (cy + Math.sin(a) * ry * k).toFixed(1);
    }
    return d + 'Z';
  };
  const halo = 'paint-order:stroke;stroke:var(--pan);stroke-width:5px;stroke-linejoin:round';
  const drawLadder = () => {
    const W = ladder.clientWidth, H = ladder.clientHeight;
    if (!W) return;
    const l0 = -17, l1 = -2, ml = 26, mr = 36;
    const X = (u) => ml + ((Math.log10(u) - l0) / (l1 - l0)) * (W - ml - mr);
    const rows = { inch: H * 0.31, mile: H * 0.67 };
    const axY = H - 42;
    let s = '';
    for (let e = l0; e <= l1; e++) {
      const x = X(10 ** e).toFixed(1);
      s += '<line x1="' + x + '" x2="' + x + '" y1="10" y2="' + axY + '" style="stroke:var(--rule);stroke-dasharray:2 4"/>';
      s += '<text x="' + x + '" y="' + (axY + 21) + '" text-anchor="middle" style="font:700 13px var(--body);fill:var(--mut)">10<tspan dy="-7" font-size="10">' + String(e).replace('-', '−') + '</tspan></text>';
    }
    s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + axY + '" y2="' + axY + '" style="stroke:var(--ink);stroke-width:3"/>';
    s += '<text x="' + ml + '" y="' + (H - 3) + '" style="font:700 13px var(--body);fill:var(--mut)">← Better</text>';
    s += '<text x="' + (ml + W - mr) / 2 + '" y="' + (H - 3) + '" text-anchor="middle" style="font:700 13px var(--body);fill:var(--mut)">Relative standard uncertainty after each link</text>';
    s += '<text x="' + (W - mr) + '" y="' + (H - 3) + '" text-anchor="end" style="font:700 13px var(--body);fill:var(--mut)">Worse →</text>';
    Object.entries(chains).forEach(([key, ch]) => {
      const y = rows[key];
      const col = 'var(--' + ch.cls + ')';
      const xs = ch.st.map((p) => X(p.u));
      const last = ch.st.length - 1;
      const len = (xs[last] - xs[0]).toFixed(0);
      const anim = firstDraw ? ' class="beam"' : '';
      s += '<line x1="' + X(10 ** l0) + '" x2="' + xs[0] + '" y1="' + y + '" y2="' + y + '" style="stroke:' + col + ';stroke-width:3;stroke-dasharray:1 8;stroke-linecap:round"/>';
      s += '<text x="' + (X(10 ** l0) + 2) + '" y="' + (y - 44) + '" style="font:28px var(--display);letter-spacing:.04em;fill:' + col + ';' + halo + '">' + ch.name + '<tspan dx="12" style="font:700 13px var(--body);fill:var(--mut)">from SI: c and Δν</tspan><tspan style="font:700 10px var(--body);fill:var(--mut)" dy="3">Cs</tspan><tspan style="font:700 13px var(--body);fill:var(--mut)" dy="-3">, both exact</tspan></text>';
      s += '<line' + anim + ' x1="' + xs[0] + '" x2="' + xs[last] + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--shadow);stroke-width:13;stroke-linecap:round;--len:' + len + 'px;stroke-dasharray:' + len + 'px"/>';
      s += '<line' + anim + ' x1="' + xs[0] + '" x2="' + xs[last] + '" y1="' + y + '" y2="' + y + '" style="stroke:' + col + ';stroke-width:7;stroke-linecap:round;--len:' + len + 'px;stroke-dasharray:' + len + 'px"/>';
      const dec = Math.log10(ch.st[last].u / ch.st[0].u);
      const by = y + 32;
      s += '<path d="M' + xs[0] + ',' + (by - 7) + 'V' + by + 'H' + xs[last] + 'V' + (by - 7) + '" style="fill:none;stroke:var(--ink);stroke-width:2"/>';
      s += '<text x="' + ((xs[0] + xs[last]) / 2) + '" y="' + (by + 18) + '" text-anchor="middle" style="font:700 14px var(--body);fill:var(--ink);' + halo + '">' + Math.round(dec) + ' decades between the standard and the answer</text>';
      s += '<text x="' + xs[0] + '" y="' + (y - 22) + '" text-anchor="middle" style="font:700 13px var(--body);fill:var(--ink);' + halo + '">the standard</text>';
      const bx = xs[last] - 70, bY = y - 43;
      s += '<path d="' + starPath(bx, bY, 62, 25, 11) + '" style="fill:var(--yellow);stroke:#111014;stroke-width:3;stroke-linejoin:round"/>';
      s += '<text x="' + bx + '" y="' + (bY + 6) + '" text-anchor="middle" style="font:19px var(--display);letter-spacing:.05em;fill:#e8112d">Dominant!</text>';
      ch.st.forEach((p, i) => {
        const on = sel.c === key && sel.i === i;
        s += '<g class="stn' + (on ? ' sel' : '') + '" data-c="' + key + '" data-i="' + i + '" tabindex="0" role="button" aria-label="' + esc(p.n) + '"><circle cx="' + xs[i].toFixed(1) + '" cy="' + y + '" r="14" style="fill:' + col + '"/><text x="' + xs[i].toFixed(1) + '" y="' + (y + 6) + '" text-anchor="middle">' + (i + 1) + '</text></g>';
      });
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = s;
    firstDraw = false;
  };
  const renderStations = () => {
    ['inch', 'mile'].forEach((key) => {
      const ch = chains[key];
      $('#st-' + key).innerHTML = ch.st.map((p, i) =>
        '<li><button data-c="' + key + '" data-i="' + i + '" class="' + (sel.c === key && sel.i === i ? 'sel' : '') + '"><span class="n" style="background:var(--' + ch.cls + ')">' + (i + 1) + '</span><span>' + p.n + '</span><span class="u">' + sci(p.u, 2) + '</span></button></li>').join('');
    });
    const p = chains[sel.c].st[sel.i];
    $('#st-detail').innerHTML = '<h4>' + chains[sel.c].name + ', link ' + (sel.i + 1) + ': ' + p.n + '</h4><div class="mono" style="font-size:14px;margin-bottom:6px">≈ ' + sci(p.u, 1) + ' combined</div>' + p.d;
  };
  const pick = (c, i, at) => {
    const words = ['BLIP!', 'ZIP!', 'BOOP!', 'PING!'];
    if (at) EO.hit(+i === chains[c].st.length - 1 ? 'GOTCHA!' : words[+i % words.length], at, 'tick', { size: 24, c: c === 'inch' ? 'red' : 'blue' });
    sel = { c, i: +i };
    renderStations();
    drawLadder();
  };
  ladder.addEventListener('click', (e) => { const g = e.target.closest('.stn'); if (g) pick(g.dataset.c, g.dataset.i, g.querySelector('circle')); });
  ladder.addEventListener('keydown', (e) => { const g = e.target.closest('.stn'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.c, g.dataset.i, g.querySelector('circle')); } });
  $('.stations').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) pick(b.dataset.c, b.dataset.i, b.querySelector('.n')); });
  const roLadder = new ResizeObserver(drawLadder);
  roLadder.observe(ladder);
  renderStations();

  // ---------------- pyramid ----------------
  const tiers = [
    { n: 'SI definitions', u: 'exact', bg: '#0b2f5f', who: 'BIPM and the CGPM', what: 'Seven exact constants define every unit. There is nothing physical to calibrate at this level, only to realize.', eo: 'c fixes the metre, Δν<sub>Cs</sub> the second, h and e the volt and ohm (so the watt), K<sub>cd</sub> the candela.' },
    { n: 'National metrology institute', u: '10⁻¹⁶ to 10⁻⁴', bg: '#0e3d7e', who: 'NIST in the US, with peers such as PTB and NPL', what: 'Realizes the units with primary standards and proves them in international key comparisons.', eo: 'Cryogenic radiometers (POWR), iodine-stabilized lasers, cesium fountains, fixed-point blackbodies, Josephson and quantum Hall systems.' },
    { n: 'Service primary lab', u: '~10⁻⁵ to 10⁻³', bg: '#0f4a96', who: 'AFMETCAL and the contractor-operated Air Force Primary Standards Laboratory', what: 'AFMETCAL manages Air Force metrology and keeps engineering authority for all calibrations done in PMELs. The primary standards lab holds the service\'s top-level references, traceable to NIST or to intrinsic standards.', eo: 'The optical power, radiometric and photometric references that base-lab working standards trace back to.' },
    { n: 'Base PMEL', u: '~10⁻³', bg: '#1757ac', who: 'Precision Measurement Equipment Laboratories worldwide', what: 'Calibrates the wing\'s test equipment against working standards, following technical orders, with TUR and false-accept checks.', eo: 'Laser power and energy meters, NVG test sets, thermal imager ΔT sources, rangefinder test sets.' },
    { n: 'TMDE', u: '~10⁻²', bg: '#1b64be', who: 'Test, measurement and diagnostic equipment', what: 'Checks the weapon system against its technical order limits on the flightline or in the shop.', eo: 'Boresight collimators, rangefinder test sets, NVG test sets, optical power meters.' },
    { n: 'Weapon system', u: 'pass / fail', bg: '#2370cd', who: 'Targeting pods, designators, NVGs, sensors', what: 'Is accepted or rejected from TMDE readings. The whole chain exists for this decision.', eo: 'Designator energy and pulse code, boresight, rangefinder accuracy, goggle resolution and gain.' }
  ];
  let ps = 2;
  const pyr = $('#pyr');
  const renderPyr = () => {
    pyr.innerHTML = tiers.map((t, i) => '<button data-i="' + i + '" class="' + (i === ps ? 'sel' : '') + '" style="width:' + (46 + i * 10.8) + '%;background:' + t.bg + '"><span>' + t.n + '</span><span class="uu">' + t.u + '</span></button>').join('');
    const t = tiers[ps];
    $('#pyr-detail').innerHTML = '<h4>' + t.n + '</h4><div class="small mut" style="margin-bottom:6px">' + t.who + '</div><p style="margin:0 0 6px">' + t.what + '</p><p style="margin:0"><b>In EO:</b> ' + t.eo + '</p>';
  };
  pyr.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { ps = +b.dataset.i; renderPyr(); } });
  renderPyr();

  // ---------------- constants ----------------
  const consts = [
    ['Δν<sub>Cs</sub>', '9 192 631 770 Hz', 'The second. Every counter, rangefinder delay and pulse code.'],
    ['c', '299 792 458 m/s', 'The metre. Wavelength, interferometry, and range from time.'],
    ['h', '6.626 070 15 × 10⁻³⁴ J s', 'With e, the Josephson and quantum Hall constants, so the volt, ohm and watt.'],
    ['e', '1.602 176 634 × 10⁻¹⁹ C', 'The ampere, and the ideal photodetector R = eλ/hc.'],
    ['k', '1.380 649 × 10⁻²³ J/K', 'The kelvin. Planck radiance and IR temperature.'],
    ['N<sub>A</sub>', '6.022 140 76 × 10²³ mol⁻¹', 'The mole. Rarely seen in EO work.'],
    ['K<sub>cd</sub>', '683 lm/W at 540 THz', 'The candela. Photometers, NVIS and display luminance.'],
    ['K<sub>J</sub> = 2e/h', '483 597.848 4… GHz/V', 'Derived, exact: Josephson voltage per unit frequency.'],
    ['R<sub>K</sub> = h/e²', '25 812.807 45… Ω', 'Derived, exact: the von Klitzing resistance.']
  ];
  $('#consts').innerHTML = consts.map((c) => '<div class="const"><div class="sym">' + c[0] + '</div><div class="val">' + c[1] + '</div><div class="use">' + c[2] + '</div></div>').join('');

  // ---------------- toolbox ----------------
  const tools = [
    { q: 'Length and wavelength', a: 'c (exact), atomic and molecular lines', r: 'Iodine-stabilized HeNe; Ne, Hg and Ar lamp lines; acetylene and HCN gas cells near 1.5 µm', t: 'Interferometers, wavemeters, optical spectrum analyzers, spectroradiometers', c: 'red' },
    { q: 'Time and frequency', a: 'Cs-133 hyperfine, 9 192 631 770 Hz', r: 'Cesium beam standard, GPS-disciplined rubidium', t: 'Rangefinder range, designator pulse codes, pulse width', c: 'blue' },
    { q: 'Optical power and energy', a: 'The electrical watt: Josephson volt × quantum Hall ohm', r: 'Cryogenic electrical-substitution radiometer; electrically calibrated calorimeters', t: 'Power meters, laser energy meters', c: 'red' },
    { q: 'Detector responsivity', a: 'e, h, c', r: 'Ideal quantum detector, R = eλ/hc (PQED); trap detectors as transfer standards', t: 'Trap detectors, transfer standards', c: 'red' },
    { q: 'Infrared radiance temperature', a: 'Metal freezing points (ITS-90) plus Planck\'s law', r: 'Fixed-point blackbodies: Zn, Al, Ag, Au, Cu', t: 'Thermal imager ΔT sources, radiation thermometers', c: 'ochre' },
    { q: 'Light as the eye sees it', a: 'K<sub>cd</sub> = 683 lm/W at 540 THz', r: 'Filtered detectors traced to the radiometer', t: 'Night-vision goggle test sets, NVIS cockpit lighting, photometers', c: 'ink' },
    { q: 'Angle', a: 'A full circle is exactly 360°', r: 'Polygon plus autocollimator closure', t: 'Boresights, collimators', c: 'blue' }
  ];
  $('#tools').innerHTML = tools.map((t) => '<article class="tool"><div class="sw" style="background:var(--' + t.c + ')"></div><h4>' + t.q + '</h4><div class="anch">' + t.a + '</div><dl><dt>Realized by</dt><dd>' + t.r + '</dd><dt>Shows up in</dt><dd>' + t.t + '</dd></dl></article>').join('');

  // ---------------- sorter ----------------
  const items = [
    { n: 'Josephson voltage array', b: 'I', x: 'Voltage steps at n·f/K<sub>J</sub>, set by 2e/h and a frequency. The VIM itself lists the Josephson effect as an intrinsic standard.' },
    { n: 'Quantum Hall resistance standard', b: 'I', x: 'Plateaus at h/(i·e²). Another of the VIM\'s own examples.' },
    { n: 'Cesium-beam frequency standard', b: 'I', x: 'The Cs-133 hyperfine transition defines the second. A well-built cesium standard needs no calibration against another clock to be right to parts in 10¹³.' },
    { n: 'Iodine-stabilized HeNe laser', b: 'I', x: 'Locked to an iodine absorption line whose frequency the CIPM lists: 2.1 × 10⁻¹¹.' },
    { n: 'Triple-point-of-water cell', b: 'I', x: 'Water, ice and vapour coexist at one temperature. A classic VIM example.' },
    { n: 'Zinc freezing-point blackbody', b: 'I', x: 'Zinc freezes at 692.677 K on ITS-90. The metal sets the temperature; Planck\'s law gives the radiance.' },
    { n: 'Acetylene-stabilized laser near 1.54 µm', b: 'I', x: 'Locked to a molecular absorption line on the CIPM list of recommended radiations. The telecom-band cousin of the iodine laser.' },
    { n: 'Neon lamp spectral lines', b: 'I', x: 'Atomic emission lines sit at fixed wavelengths, which makes them free wavelength checks for spectrometers.' },
    { n: 'Unstabilized red HeNe laser', b: 'I', x: 'Surprise: the neon gain curve pins it to 632.9908 nm at 1.5 × 10⁻⁶, a value the CIPM lists. Intrinsic, at a modest level.' },
    { n: 'Cryogenic electrical-substitution radiometer', b: 'P', x: 'A primary standard: it realizes the optical watt from electrical power. It is built and characterized (absorptance, heater, scatter), and it leans on the intrinsic electrical standards.' },
    { n: 'Predictable quantum efficient detector', b: 'P', x: 'Its responsivity is calculated from eλ/hc and small modeled losses. Primary and calculable, but you still characterize the device.' },
    { n: 'Electrically calibrated laser calorimeter', b: 'P', x: 'Its response is set by electrical heating, traced to volts and ohms. You characterize how equivalently light and the heater warm it.' },
    { n: 'Closure-calibrated angle polygon', b: 'P', x: 'The polygon is an artifact, but closure calibrates it with no better polygon: the circle sums to 360°. A primary method applied to an artifact.' },
    { n: 'Steel gauge block set', b: 'A', x: 'A length artifact. It drifts and wears, so it goes back for calibration on a schedule.' },
    { n: 'FEL quartz-halogen standard lamp', b: 'A', x: 'A spectral irradiance artifact. Its output changes with burn hours, alignment and current.' },
    { n: 'Silicon trap detector', b: 'A', x: 'An excellent transfer standard, but its responsivity comes from calibration against a radiometer.' },
    { n: 'GPS-disciplined rubidium oscillator', b: 'A', x: 'The trap. Rubidium is atomic, but buffer gas and light shifts move its frequency, so it must be steered by GPS or calibrated. Atomic is not the same as intrinsic.' },
    { n: 'Zener voltage reference', b: 'A', x: 'A solid-state artifact that drifts at parts per million per year. It is calibrated against a Josephson system.' }
  ];
  const names = { I: 'Intrinsic', P: 'Primary, built', A: 'Artifact' };
  let order = [], k = 0, right = 0, answered = false;
  const shuffle = () => {
    const r = EO.rng(Date.now() % 100000 + 7);
    order = items.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  };
  const showCard = () => {
    const fb = $('#sorter-fb');
    fb.hidden = true;
    $('#sorter-next').hidden = true;
    $$('#bins .btn').forEach((b) => (b.disabled = false));
    const card = $('#sorter-card');
    if (k >= order.length) {
      card.dataset.drag = 'off';
      card.innerHTML = '<div class="nm">Done: ' + right + ' of ' + order.length + '</div><p>' + (right >= 14 ? 'Strong. You can tell physics from artifacts, and you caught the traps.' : 'Read the explanations in the lists on the right, then try again.') + '</p>';
      $$('#bins .btn').forEach((b) => (b.disabled = true));
      if (right >= 14) EO.done('sorter');
    } else {
      const it = items[order[k]];
      card.dataset.drag = 'on';
      card.innerHTML = '<div class="small mut">Standard ' + (k + 1) + ' of ' + order.length + '</div><div class="nm">' + it.n + '</div><div class="grab">Drag this card onto a bin, or tap a bin.</div>';
    }
    $('#sorter-score').textContent = k ? right + ' right of ' + k : '';
  };
  const answer = (b, at) => {
    if (!b || answered || k >= order.length) return;
    answered = true;
    $('#sorter-card').dataset.drag = 'off';
    const it = items[order[k]];
    const ok = b.dataset.bin === it.b;
    if (ok) right++;
    if (ok) EO.hit(['BAM!', 'YES!', 'NAILED IT!'][k % 3], at || b, 'ding', { c: 'green' });
    else EO.hit('BONK!', at || b, 'bonk', { c: 'red' });
    const fb = $('#sorter-fb');
    fb.hidden = false;
    fb.className = 'fb ' + (ok ? 'ok' : 'no');
    fb.innerHTML = '<b>' + (ok ? 'Right: ' : 'Not quite. It is ' + names[it.b].toLowerCase() + '. ') + '</b>' + it.x;
    $$('#bins .btn').forEach((x) => (x.disabled = true));
    const li = document.createElement('li');
    if (!ok) li.className = 'x';
    li.innerHTML = '<span>' + (ok ? '✓' : '✗') + '</span><span>' + it.n + '</span>';
    li.title = it.x.replace(/<[^>]+>/g, '');
    $('#sorted ul[data-col="' + it.b + '"]').appendChild(li);
    k++;
    $('#sorter-score').textContent = right + ' right of ' + k;
    $('#sorter-next').hidden = false;
    $('#sorter-next').textContent = k >= order.length ? 'See result' : 'Next standard';
    $('#sorter-next').focus({ preventScroll: true });
  };
  $('#bins').addEventListener('click', (e) => answer(e.target.closest('.btn'), e));
  EO.drag($('#sorter-card'), { targets: () => $$('#bins .btn'), onDrop: (bin) => answer(bin, bin) });
  $('#sorter-next').addEventListener('click', () => { answered = false; showCard(); });
  $('#sorter-reset').addEventListener('click', () => { shuffle(); k = 0; right = 0; answered = false; $$('#sorted ul').forEach((u) => (u.innerHTML = '')); showCard(); });
  shuffle();
  showCard();

  EO.renderProgress();
}
