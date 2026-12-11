/* The case of the dominant term: two comic strips with characters and a culprit to name */
{
  const { $ } = EO;
  const INK = '#111014';
  let uid = 0;

  // ---------- character parts ----------
  const eyes = (x, y, s, look, mood) => {
    const lid = mood === 'smug' ? '<path d="M-16,-6 h14 M2,-6 h14" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' : '';
    const brow = mood === 'worry' ? '<path d="M-15,-13 l11,4 M15,-13 l-11,4" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' :
      mood === 'shock' ? '<path d="M-15,-15 q6,-5 11,-1 M15,-15 q-6,-5 -11,-1" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' : '';
    const r = mood === 'shock' ? 2.2 : 3.4;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><ellipse cx="-9" cy="0" rx="7" ry="8.5" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="9" cy="0" rx="7" ry="8.5" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="' + (-9 + look) + '" cy="1.5" r="' + r + '" fill="' + INK + '"/><circle cx="' + (9 + look) + '" cy="1.5" r="' + r + '" fill="' + INK + '"/>' + lid + brow + '</g>';
  };
  const mouth = (x, y, s, mood) => {
    const d = { smug: 'M-10,0 q12,8 20,-5', worry: 'M-11,4 q5,-6 11,0 t11,0', shock: '', happy: 'M-11,-2 q11,13 22,0' }[mood] || 'M-9,0 q9,7 18,0';
    if (mood === 'shock') return '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + 6 * s + '" ry="' + 8 * s + '" fill="' + INK + '"/>';
    return '<path transform="translate(' + x + ',' + y + ') scale(' + s + ')" d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>';
  };
  const metal = (id) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset=".55" stop-color="#b9c2cc"/><stop offset="1" stop-color="#7e8894"/></linearGradient>';

  const cast = {
    laser: (mood) => {
      const g = 'm' + uid++;
      return '<defs>' + metal(g) + '</defs>' +
        '<line x1="120" y1="86" x2="160" y2="86" stroke="#e8112d" stroke-width="7" stroke-linecap="round" opacity=".35"/><line x1="120" y1="86" x2="160" y2="86" stroke="#ff3b4e" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="22" y="116" width="12" height="20" fill="' + INK + '"/><rect x="86" y="116" width="12" height="20" fill="' + INK + '"/>' +
        '<rect x="6" y="62" width="104" height="54" rx="12" fill="url(#' + g + ')" stroke="' + INK + '" stroke-width="3.2"/>' +
        '<rect x="104" y="72" width="18" height="30" rx="4" fill="#3a3f47" stroke="' + INK + '" stroke-width="3"/><circle cx="114" cy="87" r="6" fill="#ff3b4e" stroke="' + INK + '" stroke-width="2"/>' +
        '<text x="22" y="108" style="font:15px Bangers,Impact,sans-serif;fill:' + INK + '">I₂</text>' + eyes(56, 80, 1, 3, mood) + mouth(58, 100, 1, mood);
    },
    block: (mood) => {
      const g = 'm' + uid++;
      return '<defs>' + metal(g) + '</defs>' +
        '<path d="M44,40 q6,-10 0,-20 M66,36 q6,-10 0,-20 M88,40 q6,-10 0,-20" fill="none" stroke="#e8112d" stroke-width="3.5" stroke-linecap="round"/>' +
        '<polygon points="18,70 104,70 124,54 38,54" fill="#f6f8fa" stroke="' + INK + '" stroke-width="3"/>' +
        '<rect x="18" y="70" width="86" height="58" fill="url(#' + g + ')" stroke="' + INK + '" stroke-width="3.2"/>' +
        '<polygon points="104,70 124,54 124,112 104,128" fill="#9aa4ae" stroke="' + INK + '" stroke-width="3"/>' +
        '<path d="M14,78 q-6,10 0,14 q6,-4 0,-14z M112,62 q-5,9 0,12 q5,-3 0,-12z" fill="#5aa2ff" stroke="' + INK + '" stroke-width="2"/>' +
        '<rect x="12" y="128" width="120" height="10" fill="#c9c2b0" stroke="' + INK + '" stroke-width="3"/>' + eyes(60, 92, 1, -2, mood) + mouth(61, 114, 1, mood);
    },
    thermo: (mood) =>
      '<rect x="58" y="8" width="30" height="112" rx="15" fill="#fff" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<rect x="67" y="58" width="12" height="70" fill="#e8112d"/>' +
      '<path d="M88,30 h7 M88,46 h7 M88,62 h7 M88,78 h7 M88,94 h7" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<circle cx="73" cy="128" r="18" fill="#e8112d" stroke="' + INK + '" stroke-width="3.2"/>' +
      '<path d="M58,70 q-22,-6 -30,-26 M88,72 q18,4 26,-14" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="27" cy="42" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>' +
      eyes(73, 30, 0.7, 2, mood) + mouth(73, 45, 0.62, mood),
    clock: (mood) =>
      '<circle cx="34" cy="26" r="9" fill="#ffd400" stroke="' + INK + '" stroke-width="3"/><circle cx="104" cy="26" r="9" fill="#ffd400" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="69" cy="80" r="54" fill="#fff" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M69,32 v8 M69,120 v8 M21,80 h8 M109,80 h8" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M69,84 L69,60 M69,84 L88,96" stroke="#1662d9" stroke-width="4" stroke-linecap="round"/>' +
      '<text x="58" y="122" style="font:18px Bangers,Impact,sans-serif;fill:' + INK + '">Cs</text>' + eyes(69, 66, 0.9, 0, mood) + mouth(69, 102, 0.9, mood),
    trigger: (mood) =>
      '<path d="M100,20 l-12,24 h12 l-14,26" fill="none" stroke="#ffd400" stroke-width="5" stroke-linejoin="round"/><path d="M100,20 l-12,24 h12 l-14,26" fill="none" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<path d="M4,62 h16 M4,112 h16 M120,87 h18" stroke="' + INK + '" stroke-width="3.5"/>' +
      '<path d="M20,40 L20,134 L120,87 Z" fill="#8fd8ff" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<text x="26" y="70" style="font:20px Bangers,Impact,sans-serif;fill:' + INK + '">+</text><text x="27" y="119" style="font:22px Bangers,Impact,sans-serif;fill:' + INK + '">−</text>' +
      eyes(58, 80, 0.9, 3, mood) + mouth(60, 100, 0.85, mood)
  };
  const art = (who, mood) => '<svg class="art" viewBox="0 0 160 150" role="img" aria-label="' + who + '">' + cast[who](mood) + '</svg>';

  // ---------- the two cases ----------
  const cases = {
    inch: {
      el: '#strip-inch',
      panels: [
        { cap: 'Inside the lab. 20.000 °C.', who: 'laser', mood: 'smug', say: 'Two parts in 10¹¹. Nobody measures this block better than me.', fx: 'GLEAM!' },
        { cap: 'Meanwhile, on the platen…', who: 'block', mood: 'worry', say: 'A tech held me for a minute. I\'m 0.3 °C warm!', fx: 'SIZZLE!' },
        { cap: 'The thermometer clears its throat.', who: 'thermo', mood: 'smug', say: '0.3 °C on steel is 3.5 µin. Your laser is worth 0.00002 µin.', fx: 'AHEM!' }
      ],
      q: 'Who dominates the inch?',
      opts: [
        ['The iodine laser', 'NOPE! Two parts in 10¹¹ of 25.4 mm is half a picometre.'],
        ['The barometer', 'NOPE! A 0.3 hPa error is about 0.08 ppm: 2 nm on an inch.'],
        ['The block thermometer', ''],
        ['The wringing film', 'CLOSE! The film is around 10 nm. That 0.3 °C is 88 nm.']
      ],
      right: 2,
      win: 'BUSTED! Temperature, and the thermometer that reads it, sets a gauge-block result. The laser sits five decades below it.'
    },
    mile: {
      el: '#strip-mile',
      panels: [
        { cap: 'At the rangefinder test set.', who: 'clock', mood: 'smug', say: 'I keep the second to parts in 10¹³. At a mile that\'s 0.16 nanometres.', fx: 'TICK!' },
        { cap: 'A strong return arrives…', who: 'trigger', mood: 'shock', say: 'Big pulse! I fired 2 ns early!', fx: 'KRAK!' },
        { cap: 'Somebody does the math.', who: 'clock', mood: 'shock', say: '2 ns is 30 cm. That\'s two billion times my error!', fx: 'GULP!' }
      ],
      q: 'With the air corrected, who dominates the mile?',
      opts: [
        ['The cesium clock', 'NOPE! It contributes 0.16 nm at a mile.'],
        ['The air', 'NOT ONCE CORRECTED! A 1 °C air error is only 1.5 mm.'],
        ['The trigger timing', ''],
        ['The speed of light', 'NOPE! c is exact. It is the one term with zero uncertainty.']
      ],
      right: 2,
      win: 'BUSTED! Range walk and trigger timing in the rangefinder set the answer. The clock sits nine decades below them.'
    }
  };
  const solved = () => EO.get('case', {});
  Object.entries(cases).forEach(([key, c]) => {
    const host = $(c.el);
    const done = solved()[key];
    host.innerHTML = c.panels.map((p, i) =>
      '<figure class="cell" data-i="' + i + '" style="margin:0"><div class="cap">' + p.cap + '</div>' + art(p.who, p.mood) +
      '<div class="bubble">' + p.say + '</div><div class="fxw" aria-hidden="true">' + p.fx + '</div></figure>').join('') +
      '<div class="cell ask"><div class="cap">' + c.q + '</div>' +
      c.opts.map((o, i) => '<button class="btn" data-k="' + key + '" data-i="' + i + '">' + o[0] + '</button>').join('') +
      '<p class="verdict" aria-live="polite">' + (done ? c.win : 'Pick a suspect.') + '</p></div>';
    host.addEventListener('click', (e) => {
      const svg = e.target.closest('svg.art');
      if (svg) {
        const p = c.panels[+svg.closest('.cell').dataset.i];
        EO.hit(p.fx, e, p.who === 'trigger' ? 'snap' : p.who === 'block' ? 'sizzle' : p.who === 'clock' ? 'tick' : 'ping', { c: p.who === 'clock' || p.who === 'trigger' ? 'blue' : undefined });
        if (svg.animate && !EO.reduced()) svg.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px) rotate(-3deg)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.2,1.6,.4,1)' });
        return;
      }
      const b = e.target.closest('.ask .btn');
      if (!b) return;
      const i = +b.dataset.i;
      const v = host.querySelector('.verdict');
      if (i === c.right) {
        b.classList.add('right');
        v.textContent = c.win;
        EO.hit('BUSTED!', e, 'fanfare', { size: 46, c: 'red' });
        const s = solved();
        s[key] = 1;
        EO.set('case', s);
        if (s.inch && s.mile) EO.done('case');
      } else {
        b.classList.add('wrong');
        v.textContent = c.opts[i][1];
        EO.hit(c.opts[i][1].split('!')[0] + '!', e, 'bonk', { c: 'red', size: 30 });
        if (!EO.reduced()) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
      }
    });
  });
}
