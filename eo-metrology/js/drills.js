/* Reflex trainer, trace-it game, VIM cards and quiz, study checklist */
{
  const { $, $$, esc } = EO;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nice = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v.toPrecision(2));

  // ================= reflex trainer =================
  const gens = [
    () => { const t = pick([0.5, 1, 2, 3, 5, 10]); return { q: 'The rangefinder\'s trigger fires ' + t + ' ns late. Range error?', a: 14.99 * t, u: 'cm', x: '1 ns × c/2 = 15 cm, so ' + t + ' ns ≈ ' + nice(14.99 * t) + ' cm.' }; },
    () => { const d = pick([0.1, 0.2, 0.5, 1, 2]), l = pick([1, 2, 4]); return { q: 'A ' + l + ' in steel block is measured at ' + (20 + d).toFixed(1) + ' °C and not corrected. Error?', a: 11.5 * d * l, u: 'µin', x: '11.5 ppm/°C × ' + d + ' °C × ' + l + ' in, and 1 ppm on 1 in is 1 µin.' }; },
    () => { const d = pick([0.5, 1, 2, 5]); return { q: 'Your air thermometer reads ' + d + ' °C high. Error in λ<sub>air</sub>?', a: 0.93 * d, u: 'ppm', x: 'The air index moves about 0.93 ppm per °C.' }; },
    () => { const d = pick([1, 2, 5, 10]); return { q: 'Your barometer reads ' + d + ' hPa low. Error in λ<sub>air</sub>?', a: 0.27 * d, u: 'ppm', x: 'About 0.27 ppm per hPa.' }; },
    () => { const p = pick([0.1, 1, 10, 50]); return { q: 'The rangefinder timebase is off by ' + p + ' ppm. Error at one mile?', a: 1.609 * p, u: 'mm', x: '1 ppm of 1609 m is 1.6 mm.' }; },
    () => { const P = pick([1, 2, 5, 10]), l = pick([532, 633, 850, 905]); return { q: P + ' mW at ' + l + ' nm on an ideal quantum detector. Photocurrent?', a: (P * l) / 1239.84, u: 'mA', x: 'R = λ / 1239.84 nm A/W = ' + (l / 1239.84).toFixed(3) + ' A/W.' }; },
    () => { const a = pick([0.1, 0.5, 1, 2, 5]); return { q: 'A rectangular limit of ±' + a + ' µm. Standard uncertainty?', a: a / Math.sqrt(3), u: 'µm', x: 'Divide by √3.' }; },
    () => { const t = pick([1, 2, 5, 10]), U = pick([0.25, 0.5, 1]); return { q: 'Tolerance ±' + t + ' units, calibration U (k = 2) = ' + U + ' units. TUR?', a: t / U, u: ': 1', x: 'TUR = tolerance half-span / U.' }; },
    () => { const f = pick([10, 20, 70, 75]); return { q: 'One Josephson junction at ' + f + ' GHz, first step. Voltage?', a: f * 2.0678, u: 'µV', x: 'V = f / K<sub>J</sub>, and 1 GHz gives 2.068 µV.' }; },
    () => { const d = pick([1, 2, 5]); return { q: 'You range a target ' + d + ' mile' + (d > 1 ? 's' : '') + ' away and ignore the air. Error?', a: 0.437 * d, u: 'm', x: 'n<sub>g</sub> − 1 ≈ 2.7 × 10⁻⁴, about 0.43 m per mile.' }; },
    () => { const l = pick([1, 2, 4, 10]), k = pick([0.5, 1, 2]); return { q: 'A ' + k + ' ppm error on a ' + l + ' in block. In microinches?', a: k * l, u: 'µin', x: '1 ppm of 1 in is exactly 1 µin.' }; },
    () => { const l = pick([633, 1064, 1550]); return { q: 'Ideal quantum detector responsivity at ' + l + ' nm?', a: l / 1239.84, u: 'A/W', x: 'λ in nm divided by 1239.84.' }; }
  ];
  const rx = $('#rx');
  let round = null, timer = null;
  const best = () => EO.get('rxBest', 0);
  const rxStart = () => {
    const qs = shuffle(gens).slice(0, 10).map((g) => g());
    round = { qs, i: 0, score: 0 };
    rxQ();
  };
  const rxIdle = () => {
    rx.innerHTML = '<p class="sans small mut">Best score in this browser: ' + best() + ' / 10</p><div class="row"><button class="btn pri" id="rx-go">Start a round</button></div>';
    $('#rx-go').addEventListener('click', rxStart);
  };
  const rxQ = () => {
    clearInterval(timer);
    const q = round.qs[round.i];
    const mult = shuffle([0.5, 2, 10, 0.1, 3, 1 / 3, 1.5]).filter((m) => Math.abs(m - 1) > 0.2);
    const vals = [q.a];
    for (const m of mult) { const v = q.a * m; if (vals.every((x) => Math.abs(nice(x) - nice(v)) > 1e-9) && vals.length < 4) vals.push(v); }
    const opts = shuffle(vals);
    rx.innerHTML = '<div class="sans small mut">Question ' + (round.i + 1) + ' of 10 · score ' + round.score + '</div><div class="timer"><i id="rx-t"></i></div><div class="quiz-q">' + q.q + '</div><div class="opts">' +
      opts.map((v) => '<button class="btn" data-v="' + v + '">' + nice(v) + ' ' + q.u + '</button>').join('') + '</div><p class="sans small" id="rx-fb" aria-live="polite"></p><div class="row" id="rx-nav"></div>';
    let left = 20;
    const bar = $('#rx-t');
    timer = setInterval(() => { left -= 0.1; bar.style.width = Math.max(0, (left / 20) * 100) + '%'; if (left <= 0) answer(null); }, 100);
    const answer = (btn) => {
      clearInterval(timer);
      $$('.opts .btn', rx).forEach((b) => { b.disabled = true; if (+b.dataset.v === q.a) b.classList.add('right'); });
      const ok = btn && +btn.dataset.v === q.a;
      if (btn && !ok) btn.classList.add('wrong');
      if (ok) round.score++;
      if (ok) EO.hit(['BAM!', 'POW!', 'ZING!'][round.i % 3], btn, 'ding', { c: 'green' });
      else if (btn) EO.hit('BONK!', btn, 'bonk', { c: 'red' });
      else EO.hit('TOO SLOW!', '#rx', 'womp', { c: 'red' });
      $('#rx-fb').innerHTML = (ok ? '<span class="pass">✓ Right.</span> ' : btn ? '<span class="fail">✗ Not that one.</span> ' : '<span class="fail">Time.</span> ') + q.x;
      const last = round.i === 9;
      $('#rx-nav').innerHTML = '<button class="btn pri" id="rx-next">' + (last ? 'See score' : 'Next question') + '</button>';
      $('#rx-next').addEventListener('click', () => { if (last) rxEnd(); else { round.i++; rxQ(); } });
      $('#rx-next').focus();
    };
    $('.opts', rx).addEventListener('click', (e) => { const b = e.target.closest('.btn'); if (b && !b.disabled) answer(b); });
  };
  const rxEnd = () => {
    const s = round.score;
    if (s > best()) EO.set('rxBest', s);
    if (s >= 8) EO.done('reflex');
    rx.innerHTML = '<div class="quiz-q">You scored ' + s + ' of 10.</div><p class="sans">' + (s >= 8 ? 'These are becoming reflexes.' : 'Run another round. The numbers change, the relationships do not.') + '</p><div class="row"><button class="btn pri" id="rx-go">Another round</button></div>';
    $('#rx-go').addEventListener('click', rxStart);
  };
  rxIdle();

  // ================= trace it =================
  const chains = [
    { n: 'Gauge block to micrometer', links: [['SI metre: c and the cesium second', 'exact'], ['Iodine-stabilized HeNe laser', '2.1 × 10⁻¹¹'], ['Lab HeNe calibrated by beat note', 'about 10⁻⁸'], ['Interferometer measures master blocks', 'about 15 nm on 1 in'], ['Comparator transfers to working blocks', 'adds comparator and probe terms'], ['Micrometer on the flightline', 'its own resolution dominates']], decoy: 'Cryogenic radiometer' },
    { n: 'Laser rangefinder', links: [['SI second: Δν(Cs)', 'exact'], ['Cesium fountain and UTC(NIST)', 'about 10⁻¹⁶'], ['GPS-disciplined rubidium timebase', 'about 10⁻¹¹'], ['Time-interval counter', 'tens of picoseconds'], ['Range simulator programmed delay', 'about 100 ps'], ['Rangefinder under test', '1 to 3 ns of walk dominates']], decoy: 'Steel gauge block set' },
    { n: 'Optical power meter', links: [['SI watt from h and e: Josephson volt × quantum Hall ohm', 'exact constants'], ['Cryogenic electrical-substitution radiometer', 'about 0.02 %'], ['Transfer detector: trap or PQED', 'about 0.1 %'], ['Electrically calibrated reference meter, primary lab', 'about 0.5 %'], ['PMEL working-standard power meter', 'about 1 %'], ['Field optical power meter', 'a few % of reading']], decoy: 'Zinc freezing-point cell' },
    { n: 'Thermal imager ΔT source', links: [['SI kelvin: k exact, realized through ITS-90', 'exact'], ['Fixed-point cells: Ga, In, Sn, Zn', 'millikelvin'], ['Standard platinum resistance thermometer', 'millikelvin'], ['Reference blackbody and transfer radiometer', 'tens of millikelvin'], ['Differential blackbody ΔT source', 'small ΔT steps, a few mK'], ['Thermal imager NETD and MRTD test', 'pass or fail']], decoy: 'Iodine-stabilized laser' },
    { n: 'Night-vision goggle test set', links: [['SI candela: K(cd) = 683 lm/W', 'exact'], ['Radiometer-based detector responsivity', 'about 0.1 %'], ['Filtered photometer, V(λ) or NVIS-weighted', 'about 1 %'], ['Reference luminance or radiance source', 'about 2 %'], ['NVG test set light source', 'a few %'], ['Goggle resolution and gain check', 'pass or fail']], decoy: 'Time-interval counter' }
  ];
  const tr = $('#tr');
  let ci = 0, got = [];
  const trDone = () => EO.get('trace', {});
  const trRender = () => {
    const c = chains[ci];
    const done = trDone();
    const pool = shuffle(c.links.map((l, i) => ({ t: l[0], i })).filter((l) => !got.includes(l.i)).concat(got.length < c.links.length ? [{ t: c.decoy, i: -1 }] : []));
    tr.innerHTML = '<div class="row"><div class="seg" id="tr-seg">' + chains.map((x, i) => '<button data-v="' + i + '" aria-pressed="' + (i === ci) + '">' + (done[i] ? '✓ ' : '') + (i + 1) + '</button>').join('') + '</div></div>' +
      '<h4 style="margin:6px 0 8px">' + c.n + '</h4>' +
      '<ol class="trace-chain">' + got.map((i) => '<li><span>' + c.links[i][0] + '<small>' + c.links[i][1] + '</small></span></li>').join('') + '</ol>' +
      (got.length < c.links.length ? '<p class="sans small mut" style="margin:10px 0 6px">' + (got.length ? 'Next link down the chain:' : 'Start at the top of the chain:') + '</p><div class="trace-pool">' + pool.map((p) => '<button class="btn" data-i="' + p.i + '">' + esc(p.t) + '</button>').join('') + '</div>' : '<p class="sans" style="margin-top:10px"><span class="pass">✓ Chain complete.</span> Uncertainty grows at every link; the last one is where the risk lives.</p>') +
      '<p class="sans small" id="tr-msg" aria-live="polite"></p><p class="note">Uncertainties are typical orders, not any one lab\'s figures.</p>';
    EO.seg($('#tr-seg'), (v) => { ci = +v; got = []; trRender(); });
  };
  tr.addEventListener('click', (e) => {
    const b = e.target.closest('.trace-pool .btn');
    if (!b) return;
    const c = chains[ci];
    const i = +b.dataset.i;
    if (i === got.length) {
      got.push(i);
      const full = got.length === c.links.length;
      EO.hit(full ? 'CHAIN COMPLETE!' : 'SNAP!', e, full ? 'ding' : 'snap', { c: 'green', size: full ? 32 : 26 });
      if (full) {
        const d = trDone(); d[ci] = 1; EO.set('trace', d);
        if (Object.keys(d).length >= chains.length) EO.done('trace');
      }
      trRender();
    } else {
      EO.hit('NOPE!', e, 'bonk', { c: 'red', size: 26 });
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      $('#tr-msg').innerHTML = i === -1 ? '<span class="fail">That one belongs to a different chain.</span>' : '<span class="fail">Not yet: that link comes further down.</span>';
    }
  });
  trRender();

  // ================= VIM cards =================
  const terms = [
    ['Calibration', 'Establishes the relation between values given by standards, with their uncertainties, and the instrument\'s indications, then uses it to obtain results. It does not include adjustment.'],
    ['Adjustment', 'Actions on a measuring system so that it gives prescribed indications. Turning the trim pot.'],
    ['Verification', 'Objective evidence that an item meets specified requirements, such as being within tolerance.'],
    ['Metrological traceability', 'A result related to a reference through a documented, unbroken chain of calibrations, each contributing to the uncertainty.'],
    ['Measurement uncertainty', 'A non-negative parameter that characterizes the dispersion of values attributed to the measurand. It is a number.'],
    ['Measurement accuracy', 'Closeness of a measured value to a true value. A qualitative idea: never given as a number.'],
    ['Measurement precision', 'Closeness of agreement between indications on replicate measurements under specified conditions.'],
    ['Repeatability', 'Precision under the same procedure, operator, system, location and a short time.'],
    ['Reproducibility', 'Precision under changed conditions: different locations, operators or systems.'],
    ['Intrinsic standard', 'Based on an inherent, reproducible property of a phenomenon or substance. Its value is assigned by consensus.'],
    ['Primary standard', 'Established by a primary reference measurement procedure, or an artifact chosen by convention.'],
    ['Working standard', 'Used routinely to calibrate or verify measuring instruments.'],
    ['Transfer standard', 'An intermediary used to compare standards that cannot be compared directly.'],
    ['Type A evaluation', 'Uncertainty evaluated by statistical analysis of measured values.'],
    ['Type B evaluation', 'Uncertainty evaluated by other means: certificates, specifications, experience.'],
    ['Coverage factor', 'The number k that multiplies the combined standard uncertainty to give the expanded uncertainty.'],
    ['Sensitivity coefficient', 'How much the output changes per unit change of an input: the partial derivative in the GUM.'],
    ['False accept', 'Declaring an out-of-tolerance unit in tolerance. The risk Z540.3 caps at 2 %.']
  ];
  $('#vim-cards').innerHTML = terms.map((t, i) => '<button class="card" aria-expanded="false" data-i="' + i + '"><span class="term">' + t[0] + '</span><span class="def">' + t[1] + '</span><span class="hint">Tap to reveal</span></button>').join('');
  $('#vim-cards').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (!c) return; const o = c.classList.toggle('open'); c.setAttribute('aria-expanded', o); });

  // ================= VIM quiz =================
  const qs = [
    ['The tech turns the trim pot until the meter reads 10.000 V.', 'Adjustment', ['Calibration', 'Verification', 'Repeatability']],
    ['The lab compares the meter to a standard and reports its error with an uncertainty, changing nothing.', 'Calibration', ['Adjustment', 'Verification', 'Reproducibility']],
    ['The PMEL confirms the power meter is inside its ±5 % tolerance and applies a label.', 'Verification', ['Calibration', 'Adjustment', 'Metrological traceability']],
    ['Five readings by one operator, on one setup, within ten minutes, agree to 0.01 %.', 'Repeatability', ['Reproducibility', 'Measurement accuracy', 'Measurement uncertainty']],
    ['Two labs in different states measure the same block and agree within 20 nm.', 'Reproducibility', ['Repeatability', 'Measurement precision', 'Calibration']],
    ['The standard deviation of the mean of 20 readings goes into your budget.', 'Type A evaluation', ['Type B evaluation', 'Coverage factor', 'Sensitivity coefficient']],
    ['You take ±0.5 µin (k = 2) from a certificate and divide by 2.', 'Type B evaluation', ['Type A evaluation', 'Adjustment', 'Repeatability']],
    ['A voltage fixed by 2e/h and a microwave frequency.', 'Intrinsic standard', ['Working standard', 'Transfer standard', 'Primary standard']],
    ['The unit is truly out of tolerance, but your reading says it is in.', 'False accept', ['Measurement uncertainty', 'Verification', 'Repeatability']],
    ['Every calibration back to NIST is documented, each with its uncertainty.', 'Metrological traceability', ['Verification', 'Calibration', 'Reproducibility']],
    ['The multiplier that turns u<sub>c</sub> into U.', 'Coverage factor', ['Sensitivity coefficient', 'Type A evaluation', 'Measurement precision']],
    ['11.5 ppm per °C, multiplied by your thermometer\'s uncertainty.', 'Sensitivity coefficient', ['Coverage factor', 'Type B evaluation', 'Measurement accuracy']],
    ['A trap detector carried between NIST and the primary lab to compare their scales.', 'Transfer standard', ['Working standard', 'Intrinsic standard', 'Primary standard']],
    ['"This meter is very accurate." Which idea is that, in VIM terms?', 'Measurement accuracy', ['Measurement uncertainty', 'Measurement precision', 'Verification']]
  ];
  const vq = $('#vq');
  let quiz = null;
  const vqStart = () => { quiz = { list: shuffle(qs).slice(0, 10), i: 0, s: 0 }; vqQ(); };
  const vqQ = () => {
    const q = quiz.list[quiz.i];
    const opts = shuffle([q[1]].concat(q[2]));
    vq.innerHTML = '<div class="sans small mut">Scenario ' + (quiz.i + 1) + ' of 10 · score ' + quiz.s + '</div><div class="quiz-q">' + q[0] + '</div><div class="opts">' + opts.map((o) => '<button class="btn" data-o="' + esc(o) + '">' + o + '</button>').join('') + '</div><p class="sans small" id="vq-fb"></p><div class="row" id="vq-nav"></div>';
    $('.opts', vq).addEventListener('click', (e) => {
      const b = e.target.closest('.btn');
      if (!b || b.disabled) return;
      const ok = b.dataset.o === q[1];
      if (ok) quiz.s++;
      EO.hit(ok ? 'CORRECT!' : 'WRONG WORD!', b, ok ? 'ding' : 'bonk', { c: ok ? 'green' : 'red', size: 28 });
      $$('.opts .btn', vq).forEach((x) => { x.disabled = true; if (x.dataset.o === q[1]) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      const def = terms.find((t) => t[0] === q[1]);
      $('#vq-fb').innerHTML = (ok ? '<span class="pass">✓ Right.</span> ' : '<span class="fail">✗ It is ' + q[1].toLowerCase() + '.</span> ') + (def ? def[1] : '');
      const last = quiz.i === 9;
      $('#vq-nav').innerHTML = '<button class="btn pri" id="vq-next">' + (last ? 'See score' : 'Next scenario') + '</button>';
      $('#vq-next').addEventListener('click', () => {
        if (!last) { quiz.i++; vqQ(); return; }
        if (quiz.s >= 8) EO.done('vim');
        vq.innerHTML = '<div class="quiz-q">You scored ' + quiz.s + ' of 10.</div><div class="row"><button class="btn pri" id="vq-go">Try again</button></div>';
        $('#vq-go').addEventListener('click', vqStart);
      });
      $('#vq-next').focus();
    });
  };
  vq.innerHTML = '<div class="row"><button class="btn pri" id="vq-go">Start the quiz</button></div>';
  $('#vq-go').addEventListener('click', vqStart);

  // ================= checklist =================
  const items = [
    ['Trace a night-vision goggle test set on paper', 'Quantity → SI definition → realization → each transfer → field equipment, with an uncertainty at every link.'],
    ['Trace a thermal imager ΔT source the same way', ''],
    ['Trace an optical power meter the same way', ''],
    ['Build three uncertainty budgets by hand, following the GUM', 'Until sensitivity coefficients are reflexes.'],
    ['Memorize the four reflexes', '1 ppm on an inch = 1 µin. 1 ns = 15 cm. Steel 11.5 ppm/°C. Air index about 1 ppm/°C.'],
    ['Speak VIM precisely', 'Calibration, adjustment and verification; accuracy and uncertainty.'],
    ['Compute false-accept risk for one real procedure', 'TUR against PFA, per ANSI/NCSL Z540.3.'],
    ['Master electrical substitution and the ideal quantum detector', 'Your bridge from electrical engineering to electro-optics.'],
    ['Read the VIM (JCGM 200) and the GUM (JCGM 100)', ''],
    ['Read NIST Monograph 180, The Gage Block Handbook', ''],
    ['Read NIST TN 1297', ''],
    ['Read ANSI/NCSL Z540.3 and its handbook', ''],
    ['Read ISO/IEC 17025', ''],
    ['Read the SI Brochure and its mises en pratique', ''],
    ['Read T.O. 00-20-14', ''],
    ['Spend time in the primary lab\'s optical rooms', ''],
    ['Shadow a PMEL running an EO calibration', 'Ask: what is in your uncertainty budget, and what dominates it?']
  ];
  const ck = EO.get('check', {});
  $('#check').innerHTML = items.map((it, i) => '<li><label><input type="checkbox" id="ck-' + i + '"' + (ck[i] ? ' checked' : '') + '><span>' + it[0] + (it[1] ? '<small>' + it[1] + '</small>' : '') + '</span></label></li>').join('');
  $('#check').addEventListener('change', (e) => { const c = e.target; if (!c.id.startsWith('ck-')) return; const d = EO.get('check', {}); d[c.id.slice(3)] = c.checked; EO.set('check', d); });

  EO.renderProgress();
}
