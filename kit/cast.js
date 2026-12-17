/* Comic strips: a cast of characters with faces, and whodunit strips that end with "name the culprit".
   EO.strips([{ key, el, panels: [{ cap, who, mood, say, fx }], q, opts: [[label, wrongText]], right, win }], goalId) */
{
  const INK = '#111014';
  let uid = 0;
  const eyes = (x, y, s, look, mood) => {
    const lid = mood === 'smug' ? '<path d="M-16,-6 h14 M2,-6 h14" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' : '';
    const brow = mood === 'worry' ? '<path d="M-15,-13 l11,4 M15,-13 l-11,4" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' :
      mood === 'shock' ? '<path d="M-15,-15 q6,-5 11,-1 M15,-15 q-6,-5 -11,-1" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' :
      mood === 'angry' ? '<path d="M-16,-14 l12,5 M16,-14 l-12,5" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' : '';
    const r = mood === 'shock' ? 2.2 : 3.4;
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><ellipse cx="-9" cy="0" rx="7" ry="8.5" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/><ellipse cx="9" cy="0" rx="7" ry="8.5" fill="#fff" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<circle cx="' + (-9 + look) + '" cy="1.5" r="' + r + '" fill="' + INK + '"/><circle cx="' + (9 + look) + '" cy="1.5" r="' + r + '" fill="' + INK + '"/>' + lid + brow + '</g>';
  };
  const mouth = (x, y, s, mood) => {
    if (mood === 'shock') return '<ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="' + 6 * s + '" ry="' + 8 * s + '" fill="' + INK + '"/>';
    const d = { smug: 'M-10,0 q12,8 20,-5', worry: 'M-11,4 q5,-6 11,0 t11,0', happy: 'M-11,-2 q11,13 22,0', angry: 'M-10,4 q10,-8 20,0' }[mood] || 'M-9,0 q9,7 18,0';
    return '<path transform="translate(' + x + ',' + y + ') scale(' + s + ')" d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>';
  };
  const metal = (id) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset=".55" stop-color="#b9c2cc"/><stop offset="1" stop-color="#7e8894"/></linearGradient>';
  const S = 'stroke="' + INK + '" stroke-width="3.2"';
  const bolt = (x, y, s) => '<path transform="translate(' + x + ',' + y + ') scale(' + s + ')" d="M10,0 l-10,18 h9 l-7,16 l18,-22 h-9 l8,-12z" fill="#ffd400" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/>';

  const cast = {
    laser: (m) => { const g = 'm' + uid++; return '<defs>' + metal(g) + '</defs><line x1="120" y1="86" x2="160" y2="86" stroke="#ff3b4e" stroke-width="4" stroke-linecap="round"/><rect x="22" y="116" width="12" height="20" fill="' + INK + '"/><rect x="86" y="116" width="12" height="20" fill="' + INK + '"/><rect x="6" y="62" width="104" height="54" rx="12" fill="url(#' + g + ')" ' + S + '/><rect x="104" y="72" width="18" height="30" rx="4" fill="#3a3f47" stroke="' + INK + '" stroke-width="3"/><circle cx="114" cy="87" r="6" fill="#ff3b4e"/>' + eyes(56, 80, 1, 3, m) + mouth(58, 100, 1, m); },
    block: (m) => { const g = 'm' + uid++; return '<defs>' + metal(g) + '</defs><path d="M44,40 q6,-10 0,-20 M66,36 q6,-10 0,-20 M88,40 q6,-10 0,-20" fill="none" stroke="#e8112d" stroke-width="3.5" stroke-linecap="round"/><polygon points="18,70 104,70 124,54 38,54" fill="#f6f8fa" stroke="' + INK + '" stroke-width="3"/><rect x="18" y="70" width="86" height="58" fill="url(#' + g + ')" ' + S + '/><polygon points="104,70 124,54 124,112 104,128" fill="#9aa4ae" stroke="' + INK + '" stroke-width="3"/>' + eyes(60, 92, 1, -2, m) + mouth(61, 114, 1, m); },
    thermo: (m) => '<rect x="58" y="8" width="30" height="112" rx="15" fill="#fff" ' + S + '/><rect x="67" y="58" width="12" height="70" fill="#e8112d"/><circle cx="73" cy="128" r="18" fill="#e8112d" ' + S + '/><path d="M58,70 q-22,-6 -30,-26" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/>' + eyes(73, 30, 0.7, 2, m) + mouth(73, 45, 0.62, m),
    clock: (m) => '<circle cx="69" cy="80" r="54" fill="#fff" stroke="' + INK + '" stroke-width="3.5"/><path d="M69,84 L69,60 M69,84 L88,96" stroke="#1662d9" stroke-width="4" stroke-linecap="round"/><text x="58" y="122" style="font:18px Bangers,Impact,sans-serif;fill:' + INK + '">Cs</text>' + eyes(69, 66, 0.9, 0, m) + mouth(69, 102, 0.9, m),
    trigger: (m) => '<path d="M20,40 L20,134 L120,87 Z" fill="#8fd8ff" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>' + eyes(58, 80, 0.9, 3, m) + mouth(60, 100, 0.85, m),
    resistor: (m) => '<path d="M4,86 h22 M118,86 h28" stroke="#9aa4ae" stroke-width="6" stroke-linecap="round"/><rect x="24" y="58" width="96" height="56" rx="26" fill="#e9c98f" ' + S + '/><rect x="40" y="58" width="9" height="56" fill="#8a4b1f"/><rect x="58" y="58" width="9" height="56" fill="#111014"/><rect x="98" y="58" width="9" height="56" fill="#d4a017"/>' + eyes(78, 78, 0.85, 2, m) + mouth(78, 98, 0.8, m),
    meter: (m, disp) => '<path d="M30,138 q-20,6 -26,-4 M110,138 q20,6 26,-4" fill="none" stroke="#e8112d" stroke-width="4" stroke-linecap="round"/><rect x="16" y="8" width="108" height="132" rx="14" fill="#ffd400" ' + S + '/><rect x="28" y="20" width="84" height="34" rx="4" fill="#c9e3b3" stroke="' + INK + '" stroke-width="2.6"/><text x="70" y="44" text-anchor="middle" style="font:500 17px IBM Plex Mono,monospace;fill:' + INK + '">' + (disp || '1.100 Ω') + '</text>' + eyes(70, 82, 0.95, 0, m) + mouth(70, 108, 0.95, m),
    zener: (m) => '<rect x="34" y="10" width="72" height="16" rx="4" fill="#7e8894" ' + S + '/><rect x="22" y="22" width="96" height="114" rx="12" fill="#1f86f0" ' + S + '/><text x="70" y="128" text-anchor="middle" style="font:22px Bangers,Impact,sans-serif;fill:#fff">10 V</text>' + eyes(70, 62, 1, 2, m) + mouth(70, 88, 1, m),
    gremlin: (m) => '<path d="M38,52 l-12,-30 l26,20z M102,52 l12,-30 l-26,20z" fill="#ff6a3d" stroke="' + INK + '" stroke-width="3"/><ellipse cx="70" cy="90" rx="50" ry="46" fill="#ff6a3d" ' + S + '/>' + bolt(104, 92, 1.1) + '<text x="22" y="146" style="font:18px Bangers,Impact,sans-serif;fill:' + INK + '">+3 µV</text>' + eyes(68, 78, 1, 4, m) + mouth(68, 104, 1, m),
    coil: (m) => '<ellipse cx="70" cy="22" rx="40" ry="14" fill="#c9ced6" ' + S + '/><rect x="48" y="34" width="44" height="98" fill="#b97a3c" ' + S + '/><path d="M48,46 h44 M48,58 h44 M48,70 h44 M48,82 h44 M48,94 h44 M48,106 h44 M48,118 h44" stroke="#7a4a1d" stroke-width="2"/><path d="M110,20 l14,-6 l-6,12 l16,-4" fill="none" stroke="#7cf3ff" stroke-width="3" stroke-linecap="round"/><path d="M30,20 l-14,-8 l6,12 l-16,-2" fill="none" stroke="#7cf3ff" stroke-width="3" stroke-linecap="round"/><rect x="34" y="132" width="72" height="10" fill="' + INK + '"/>' + eyes(70, 68, 0.75, 0, m) + mouth(70, 88, 0.7, m),
    dish: (m) => '<path d="M70,108 v26 M46,140 h48" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><path d="M14,30 q56,110 112,0z" fill="#e8eef5" ' + S + '/><line x1="70" y1="78" x2="70" y2="26" stroke="' + INK + '" stroke-width="3"/><circle cx="70" cy="22" r="6" fill="#ff3b4e" stroke="' + INK + '" stroke-width="2.4"/>' + eyes(70, 56, 0.85, 2, m) + mouth(70, 72, 0.7, m),
    probe: (m) => '<path d="M70,40 v-28 M58,10 h24" stroke="' + INK + '" stroke-width="3"/><circle cx="70" cy="70" r="32" fill="#fff" ' + S + '/><rect x="56" y="100" width="28" height="30" fill="#d4a017" ' + S + '/><path d="M84,112 h50 M6,112 h50" stroke="' + INK + '" stroke-width="3"/><rect x="124" y="104" width="14" height="16" fill="#8fd8ff" stroke="' + INK + '" stroke-width="2.4"/>' + eyes(70, 66, 0.85, -2, m) + mouth(70, 82, 0.7, m),
    cable: (m) => '<path d="M10,128 C10,64 62,64 62,104 C62,142 112,142 112,94 C112,66 94,58 98,46" fill="none" stroke="' + INK + '" stroke-width="13" stroke-linecap="round"/><path d="M10,128 C10,64 62,64 62,104 C62,142 112,142 112,94 C112,66 94,58 98,46" fill="none" stroke="#5a6472" stroke-width="7" stroke-linecap="round"/><polygon points="100,8 124,16 128,40 108,52 86,44 82,20" fill="#d4a017" ' + S + '/>' + eyes(105, 26, 0.62, 0, m) + mouth(105, 40, 0.5, m),
    sensor: (m) => '<rect x="10" y="74" width="26" height="26" rx="3" fill="#c9ced6" ' + S + '/><rect x="34" y="52" width="96" height="70" rx="10" fill="#2a2d34" ' + S + '/><path d="M130,88 q16,0 18,24" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><text x="82" y="114" text-anchor="middle" style="font:16px Bangers,Impact,sans-serif;fill:#7cf3ff">1.000 mW</text>' + eyes(82, 76, 0.85, 0, m) + mouth(82, 94, 0.7, m)
  };
  EO.cast = cast;
  const art = (who, mood, disp) => '<svg class="art" viewBox="0 0 160 150" role="img" aria-label="' + who + '">' + (cast[who] || cast.resistor)(mood, disp) + '</svg>';
  const fxSound = { trigger: 'snap', block: 'sizzle', clock: 'tick', gremlin: 'sizzle', coil: 'zap', dish: 'ping', probe: 'ping', sensor: 'beep', meter: 'beep', zener: 'buzz', resistor: 'pop', cable: 'whoosh' };

  EO.strips = (cases, goalId) => {
    const solved = () => EO.get('case', {});
    cases.forEach((c) => {
      const host = document.querySelector(c.el);
      if (!host) return;
      const done = solved()[c.key];
      host.innerHTML = c.panels.map((p, i) =>
        '<figure class="cell" data-i="' + i + '" style="margin:0"><div class="cap">' + p.cap + '</div>' + art(p.who, p.mood, p.disp) +
        '<div class="bubble">' + p.say + '</div><div class="fxw" aria-hidden="true">' + p.fx + '</div></figure>').join('') +
        '<div class="cell ask"><div class="cap">' + c.q + '</div>' +
        c.opts.map((o, i) => '<button class="btn" data-i="' + i + '">' + o[0] + '</button>').join('') +
        '<p class="verdict" aria-live="polite">' + (done ? c.win : 'Pick a suspect.') + '</p></div>';
      host.addEventListener('click', (e) => {
        const svg = e.target.closest('svg.art');
        if (svg) {
          const p = c.panels[+svg.closest('.cell').dataset.i];
          EO.hit(p.fx, e, fxSound[p.who] || 'pop', {});
          if (svg.animate && !EO.reduced()) svg.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px) rotate(-3deg)' }, { transform: 'translateY(0)' }], { duration: 380, easing: 'cubic-bezier(.2,1.6,.4,1)' });
          return;
        }
        const b = e.target.closest('.ask .btn');
        if (!b) return;
        const i = +b.dataset.i, v = host.querySelector('.verdict');
        if (i === c.right) {
          b.classList.add('right');
          v.textContent = c.win;
          EO.hit('BUSTED!', e, 'fanfare', { size: 46, c: 'red' });
          const s = solved();
          s[c.key] = 1;
          EO.set('case', s);
          if (cases.every((x) => s[x.key])) EO.done(goalId);
        } else {
          b.classList.add('wrong');
          v.textContent = c.opts[i][1];
          EO.hit(c.opts[i][1].split('!')[0] + '!', e, 'bonk', { c: 'red', size: 30 });
          if (!EO.reduced()) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
        }
      });
    });
  };
}
