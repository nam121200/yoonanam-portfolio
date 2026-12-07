/* orb.js — 표지의 파란 원을 잡고 끌기
   끄는 동안 원과 겹친 글자만 흰색, 플로우 라인은 직각을 지킨 채 출발점만 따라옴. 놓으면 튕기며 제자리로.
   원은 제자리보다 아래(소개 글 쪽)로 내려가지 않음.
   처음 한 번만 좌우로 아주 약하게 일렁여서 움직일 수 있다는 걸 보여 줌 (안내 글자 없음). 동작 줄이기면 움직임 없이 끌기만. */
(function () {
  const orb = document.querySelector('.cover__orb');
  if (!orb || !window.PointerEvent) return;
  const stage = orb.parentElement, cover = orb.closest('.cover');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const STIFF = 110, DAMP = 8.5, DAMP_Y = 21;   // 당기는 세기 · 좌우는 튕김 · 위아래는 튕김 없이
  const HINT_WAIT = 900, HINT_TIME = 3600, HINT_SIZE = 0.05;   // 처음 움직임: 기다림 · 길이(ms) · 크기(반지름의 5%)
  let x = 0, y = 0, vx = 0, vy = 0, mode = 'rest', grab = null, hintAt = 0, last = 0, raf = 0;

  function paint() {
    stage.style.setProperty('--dx', x.toFixed(2) + 'px');
    stage.style.setProperty('--dy', y.toFixed(2) + 'px');
    if (window.flowPull) window.flowPull(x, y);
  }
  function run(m) { mode = m; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

  function tick(now) {
    raf = 0;
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)); last = now;
    if (mode === 'hint') {
      const t = Math.max(0, Math.min(1, (now - hintAt) / HINT_TIME));
      x = orb.offsetWidth / 2 * HINT_SIZE * Math.sin(Math.PI * t) * Math.sin(Math.PI * 4 * t);   // 좌우로 두 번, 천천히 커졌다 잦아듦
      y = 0;
      if (t >= 1) { x = 0; mode = 'rest'; }
    } else if (mode === 'back') {
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        vx += (-STIFF * x - DAMP * vx) * h; vy += (-STIFF * y - DAMP_Y * vy) * h;
        x += vx * h; y += vy * h;
        if (y > 0) y = vy = 0;
      }
      if (Math.hypot(x, y) < 0.3 && Math.hypot(vx, vy) < 4) { x = y = vx = vy = 0; mode = 'rest'; }
    }
    paint();
    if (mode === 'hint' || mode === 'back') raf = requestAnimationFrame(tick);
  }

  // 표지 밖으로는 점점 무겁게
  const soft = (v, min, max) => v < min ? min + (v - min) * 0.2 : v > max ? max + (v - max) * 0.2 : v;

  orb.addEventListener('pointerdown', e => {
    if (e.button || grab) return;
    const o = orb.getBoundingClientRect(), c = cover.getBoundingClientRect(), r = o.width / 2;
    const hx = o.left + r - x - c.left, hy = o.top + r - y - c.top;   // 제자리일 때 원 중심
    grab = { id: e.pointerId, px: e.clientX - x, py: e.clientY - y, t: e.timeStamp,
      x0: r * 0.5 - hx, x1: Math.min(c.width - r * 0.5, window.flowMaxX || Infinity) - hx, y0: r * 0.5 - hy };
    vx = vy = 0;
    orb.setPointerCapture(e.pointerId);
    orb.classList.add('is-held');
    mode = 'drag';
  });
  orb.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return;
    const nx = soft(e.clientX - grab.px, grab.x0, grab.x1), ny = Math.min(0, soft(e.clientY - grab.py, grab.y0, 0));
    const dt = Math.max(8, e.timeStamp - grab.t) / 1000;
    vx = vx * 0.6 + (nx - x) / dt * 0.4; vy = vy * 0.6 + (ny - y) / dt * 0.4;
    x = nx; y = ny; grab.t = e.timeStamp;
    run('drag');
  });
  function drop(e) {
    if (!grab || e.pointerId !== grab.id) return;
    if (e.timeStamp - grab.t > 80) vx = vy = 0;   // 멈췄다 놓으면 던지지 않음
    const v = Math.hypot(vx, vy), cap = 1600; if (v > cap) { vx *= cap / v; vy *= cap / v; }
    grab = null;
    orb.classList.remove('is-held');
    if (still.matches) { x = y = vx = vy = 0; mode = 'rest'; paint(); } else run('back');
  }
  orb.addEventListener('pointerup', drop);
  orb.addEventListener('pointercancel', drop);
  orb.addEventListener('lostpointercapture', drop);

  // 처음 한 번 — 표지를 보고 있을 때만
  addEventListener('load', () => setTimeout(() => {
    if (still.matches || mode !== 'rest' || scrollY > innerHeight * 0.3) return;
    hintAt = performance.now(); run('hint');
  }, HINT_WAIT));
})();
