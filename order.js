/* order.js — 학교 앱 첫 화면 만들기 (메인 작업 구역)
   흩어진 카드 여섯 장 중 네 장을 빈 폰의 1~4번 칸에 놓고, 남윤아가 만든 첫 화면과 비교.
   끌어서 놓기 · 누르기(다음 빈칸으로 / 다시 빼기) 둘 다 됨. 만지기 전까지 손 모양이 시범을 보임. */
(function () {
  const board = document.querySelector('.play');
  if (!board) return;
  const $ = s => board.querySelector(s), $$ = s => [...board.querySelectorAll(s)];
  const ANSWER = ['id', 'check', 'bus', 'class'];   // 최종 홈 화면(w01_heyyoung_home) 위에서부터 네 개
  const slots = $$('.play__mine .slot'), spots = $$('.play__spot'), cards = $$('.play__spot .pcard');
  const go = $('.play__go'), result = $('.play__result'), says = $('.play__say'), demo = $('.play__demo');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let drag = null, skipClick = false, touched = false, done = false;
  cards.forEach((c, i) => { c._home = spots[i]; });
  const inSlot = s => s.querySelector('.pcard');

  function update() {
    const n = slots.filter(inSlot).length, next = slots.find(s => !inSlot(s));
    slots.forEach(s => s.classList.toggle('is-next', s === next && !done));
    cards.forEach(c => {
      const i = slots.indexOf(c.parentElement);
      c.setAttribute('aria-label', i < 0 ? `${c.dataset.name} — 누르면 폰에 놓기` : `${c.dataset.name}, ${i + 1}번 칸 — 누르면 빼기`);
      c.disabled = done;
    });
    go.disabled = n < 4 && !done;
    go.textContent = done ? '다시 하기' : n < 4 ? `${n} / 4` : '비교하기';
    go.setAttribute('aria-label', done ? '다시 하기' : n < 4 ? `네 장 중 ${n}장 놓음` : '비교하기');
  }

  // 카드를 새 자리로 옮기고, 있던 곳에서 미끄러져 오게
  function move(card, to, from) {
    from = from || card.getBoundingClientRect();
    card.style.translate = '';
    to.appendChild(card);
    const r = card.getBoundingClientRect();
    if (!still.matches) card.animate([{ translate: `${from.left + from.width / 2 - r.left - r.width / 2}px ${from.top + from.height / 2 - r.top - r.height / 2}px` }, { translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
  function put(card, slot) {
    const old = inSlot(slot), from = card.parentElement, rect = card.getBoundingClientRect();
    if (old === card) return move(card, slot, rect);
    if (old) move(old, slots.includes(from) ? from : old._home);
    move(card, slot, rect);
  }
  function begin() { if (!touched) { touched = true; board.classList.add('is-touched'); stopDemo(); } }

  cards.forEach(c => {
    c.addEventListener('click', () => {
      if (skipClick) { skipClick = false; return; }
      if (done) return;
      begin();
      const next = slots.find(s => !inSlot(s));
      if (slots.includes(c.parentElement)) move(c, c._home); else if (next) put(c, next);
      update();
    });
    c.addEventListener('pointerdown', e => {
      skipClick = false;
      if (e.button || drag || done) return;
      begin();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY + scrollY, moved: false };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY + scrollY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      c.classList.add('is-held');
      c.style.translate = `${dx}px ${dy}px`;
      const t = target(c);
      slots.forEach(s => s.classList.toggle('is-over', s === t));
    });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved, t = moved && e.type === 'pointerup' ? target(c) : null;
      drag = null;
      c.classList.remove('is-held');
      slots.forEach(s => s.classList.remove('is-over'));
      if (!moved) return;
      skipClick = e.type === 'pointerup';
      setTimeout(() => { skipClick = false; }, 50);
      if (t) put(c, t); else move(c, e.type === 'pointerup' ? c._home : c.parentElement);
      update();
    };
    c.addEventListener('pointerup', drop);
    c.addEventListener('pointercancel', drop);
    c.addEventListener('lostpointercapture', drop);
  });

  // 카드 가운데가 폰 위에 있으면 가장 가까운 칸
  function target(c) {
    const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const p = $('.play__mine .phone').getBoundingClientRect();
    if (x < p.left - 20 || x > p.right + 20 || y < p.top - 20 || y > p.bottom + 20) return null;
    const far = s => { const b = s.getBoundingClientRect(); return Math.abs(b.top + b.height / 2 - y); };
    return slots.reduce((a, b) => far(b) < far(a) ? b : a);
  }

  go.addEventListener('click', () => {
    if (done) {
      done = false;
      board.classList.remove('is-done'); result.hidden = true;
      $$('.is-same').forEach(x => x.classList.remove('is-same'));
      cards.forEach(c => c._home.appendChild(c));
    } else {
      done = true;
      const mine = slots.map(s => inSlot(s).dataset.card);
      const same = mine.filter(k => ANSWER.includes(k)).length, spot = mine.filter((k, i) => k === ANSWER[i]).length;
      says.textContent = spot === 4 ? '네 장 모두 제 화면과 같은 자리에 놓았습니다.'
        : same === 4 ? (spot ? `네 장 모두 같고, 그중 ${spot}장은 자리도 같습니다.` : '네 장 모두 같고, 놓은 자리만 다릅니다.')
        : !same ? '네 장이 모두 다릅니다.'
        : spot === same ? `네 장 중 ${same}장이 같고, 자리도 같습니다.`
        : spot ? `네 장 중 ${same}장이 같고, 그중 ${spot}장은 자리도 같습니다.` : `네 장 중 ${same}장이 같고, 놓은 자리는 다릅니다.`;
      const hers = $$('.play__hers .pcard');
      mine.forEach((k, i) => { if (ANSWER.includes(k)) { inSlot(slots[i]).classList.add('is-same'); hers[ANSWER.indexOf(k)].classList.add('is-same'); } });
      board.classList.add('is-done'); result.hidden = false;
    }
    update();
  });

  // 시범 — 손이 첫 카드를 집어 1번 칸에 놓기를 되풀이. 만지면 멈춤
  let timer = 0, playing = null, seen = false;
  function stopDemo() { clearTimeout(timer); if (playing) playing.cancel(); playing = null; demo.hidden = true; cards[0].classList.remove('is-demo'); }
  function runDemo() {
    if (touched || !seen) return;
    const b = board.getBoundingClientRect(), a = cards[0].getBoundingClientRect(), t = slots[0].getBoundingClientRect();
    demo.hidden = false;
    demo.style.width = cards[0].offsetWidth + 'px';
    const at = r => `${r.left + r.width / 2 - b.left - cards[0].offsetWidth / 2}px ${r.top + r.height / 2 - b.top - cards[0].offsetHeight / 2}px`;
    cards[0].classList.add('is-demo');
    playing = demo.animate([
      { translate: at(a), scale: 1, opacity: 0 },
      { translate: at(a), scale: 1, opacity: 1, offset: .12 },
      { translate: at(a), scale: 1.05, opacity: 1, offset: .24, easing: 'cubic-bezier(.5,0,.2,1)' },
      { translate: at(t), scale: 1.05, opacity: 1, offset: .66 },
      { translate: at(t), scale: 1, opacity: 1, offset: .86 },
      { translate: at(t), scale: 1, opacity: 0 }
    ], { duration: 2800 });
    playing.onfinish = () => { demo.hidden = true; cards[0].classList.remove('is-demo'); timer = setTimeout(runDemo, 1100); };
  }
  if ('IntersectionObserver' in window && !still.matches) {
    new IntersectionObserver(es => es.forEach(e => {
      seen = e.isIntersecting;
      stopDemo();
      if (seen && !touched) timer = setTimeout(runDemo, 600);
    }), { threshold: 0.5 }).observe($('.play__mine .phone'));
  }
  update();
})();
