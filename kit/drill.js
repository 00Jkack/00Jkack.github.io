/* Reflex trainer: ten timed multiple-choice questions from generator functions.
   EO.reflex(host, gens, { goal, bestKey, seconds }) where each gen returns { q, a, u, x } */
{
  const { $$ } = EO;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const nice = (v) => { const a = Math.abs(v); return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toPrecision(2); };
  EO.pick = pick;
  EO.shuffle = shuffle;
  EO.reflex = (host, gens, opt = {}) => {
    const secs = opt.seconds || 20, key = opt.bestKey || 'rxBest';
    let round = null, timer = null;
    const idle = () => {
      host.innerHTML = '<p class="small mut">Best score in this browser: ' + EO.get(key, 0) + ' / 10</p><div class="row"><button class="btn big pri" data-go>Start a round</button></div>';
    };
    const ask = () => {
      clearInterval(timer);
      const q = round.qs[round.i];
      const vals = [q.a];
      for (const m of shuffle([0.5, 2, 10, 0.1, 3, 1 / 3, 1.5])) { const v = q.a * m; if (vals.length < 4 && vals.every((x) => nice(x) !== nice(v))) vals.push(v); }
      host.innerHTML = '<div class="small mut">Question ' + (round.i + 1) + ' of 10 · score ' + round.score + '</div><div class="timer"><i></i></div><div class="quiz-q">' + q.q + '</div><div class="opts">' +
        shuffle(vals).map((v) => '<button class="btn" data-v="' + v + '">' + nice(v) + ' ' + q.u + '</button>').join('') + '</div><p class="small" data-fb aria-live="polite"></p><div class="row" data-nav></div>';
      let left = secs;
      const bar = host.querySelector('.timer i');
      timer = setInterval(() => { left -= 0.1; bar.style.width = Math.max(0, (left / secs) * 100) + '%'; if (left <= 0) answer(null); }, 100);
      const answer = (btn) => {
        clearInterval(timer);
        $$('.opts .btn', host).forEach((b) => { b.disabled = true; if (+b.dataset.v === q.a) b.classList.add('right'); });
        const ok = btn && +btn.dataset.v === q.a;
        if (btn && !ok) btn.classList.add('wrong');
        if (ok) { round.score++; EO.hit(['BAM!', 'POW!', 'ZING!'][round.i % 3], btn, 'ding', { c: 'green' }); }
        else if (btn) EO.hit('BONK!', btn, 'bonk', { c: 'red' });
        else EO.hit('TOO SLOW!', host, 'womp', { c: 'red' });
        host.querySelector('[data-fb]').innerHTML = (ok ? '<span class="pass">✓ Right.</span> ' : btn ? '<span class="fail">✗ Not that one.</span> ' : '<span class="fail">Time.</span> ') + q.x;
        const last = round.i === 9;
        host.querySelector('[data-nav]').innerHTML = '<button class="btn pri" data-next>' + (last ? 'See score' : 'Next question') + '</button>';
        host.querySelector('[data-next]').focus({ preventScroll: true });
      };
      host.querySelector('.opts').addEventListener('click', (e) => { const b = e.target.closest('.btn'); if (b && !b.disabled) answer(b); });
    };
    const finish = () => {
      const s = round.score;
      if (s > EO.get(key, 0)) EO.set(key, s);
      if (s >= 8 && opt.goal) EO.done(opt.goal);
      host.innerHTML = '<div class="quiz-q">You scored ' + s + ' of 10.</div><p>' + (s >= 8 ? 'These are becoming reflexes.' : 'Run another round. The numbers change; the relationships do not.') + '</p><div class="row"><button class="btn big pri" data-go>Another round</button></div>';
    };
    host.addEventListener('click', (e) => {
      if (e.target.closest('[data-go]')) { round = { qs: shuffle(gens).slice(0, 10).map((g) => g()), i: 0, score: 0 }; while (round.qs.length < 10) round.qs.push(pick(gens)()); EO.hit('GO!', e, 'pop', { c: 'green' }); ask(); }
      else if (e.target.closest('[data-next]')) { if (round.i === 9) finish(); else { round.i++; ask(); } }
    });
    idle();
  };
}
