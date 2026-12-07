/* flow.js — 사이트 전체를 지나는 플로우 라인
   표지 원([data-flow-start])에서 출발 → 양쪽 가장자리를 번갈아 내려가며, 구역 위 여백에서 가로로 건너 정류장([data-flow])을 지남
   → 마지막 정류장([data-flow-end])에서 끝. 스크롤한 만큼 파란 선이 그려지고, 지나간 정류장은 파랗게 켜짐. */
(function () {
  const main = document.querySelector('.has-flow');
  if (!main) return;
  const svg = main.querySelector('.flow'), base = svg.querySelector('.flow__base'), line = svg.querySelector('.flow__line');
  const layer = main.querySelector('.flow__nodes');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let pts = [], segLen = [], polyTotal = 0, realTotal = 0, nodes = [];
  let rope = null, pull = { x: 0, y: 0 }, radius = 24;   // 원과 이어진 출발점 (orb.js가 옮김)

  // main 기준 위치 (transform 영향 없이 offset으로)
  function pos(el) {
    let x = 0, y = 0;
    while (el && el !== main) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  }

  // 꺾이는 곳을 둥글게 (반지름 = 토큰 --radius)
  function pathD(p, R) {
    let d = `M${p[0].x},${p[0].y}`;
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i - 1], b = p[i], c = p[i + 1];
      const l1 = Math.hypot(b.x - a.x, b.y - a.y) || 0.01, l2 = Math.hypot(c.x - b.x, c.y - b.y) || 0.01;
      const r = Math.min(R, l1 / 2, l2 / 2);
      const s = { x: b.x - (b.x - a.x) / l1 * r, y: b.y - (b.y - a.y) / l1 * r };
      const e = { x: b.x + (c.x - b.x) / l2 * r, y: b.y + (c.y - b.y) / l2 * r };
      d += ` L${s.x},${s.y} Q${b.x},${b.y} ${e.x},${e.y}`;
    }
    const z = p[p.length - 1];
    return d + ` L${z.x},${z.y}`;
  }

  function makeNode(x, y, num, text, cls) {
    const n = document.createElement('div');
    n.className = 'node' + (cls ? ' ' + cls : '');
    n.style.left = x + 'px'; n.style.top = y + 'px';
    n.innerHTML = '<span class="node__dot"></span>' +
      (text ? `<span class="node__tag">${num ? `<b class="node__num">${num}</b>` : ''}${text}</span>` : '');
    layer.appendChild(n);
    return { el: n, y };
  }

  function build() {
    const W = main.clientWidth;
    const H = main.scrollHeight;
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    layer.innerHTML = ''; nodes = [];

    const anyWrap = main.querySelector('.wrap');
    const padL = parseFloat(getComputedStyle(anyWrap).paddingLeft);
    const wrapLeft = (W - Math.min(W, anyWrap.offsetWidth)) / 2;
    const contentL = wrapLeft + padL, contentR = W - contentL;
    const L = Math.max(10, contentL - Math.min(18, padL / 2)), Rx = W - L;
    const nodeX = Math.max(contentL, L + 44);
    radius = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--radius')) || 24;

    pts = []; rope = null;
    const startEl = main.querySelector('[data-flow-start]');
    let side = 'R';
    if (startEl) {
      const p = pos(startEl);
      const cx = p.x + startEl.offsetWidth / 2, cy = p.y + startEl.offsetHeight * 0.8;   // 원 아래쪽(글자 밑)에서 출발
      const stage = startEl.parentElement, sp = pos(stage);
      const y0 = sp.y + stage.offsetHeight - 22;
      pts.push({ x: cx, y: cy }, { x: cx, y: y0 }, { x: Rx, y: y0 });
      const n = makeNode(cx, cy, '', '', 'node--start is-on');
      nodes.push(n);
      rope = { node: n, x: cx, y: cy };
      window.flowMaxX = Rx - radius * 2;   // 원이 오른쪽 세로줄을 넘지 않게
    } else {
      pts.push({ x: Rx, y: 0 });
    }

    main.querySelectorAll('[data-flow]').forEach(el => {
      const sec = el.closest('section');
      const sy = pos(sec).y;
      const yk = sy + 56;
      const last = el.hasAttribute('data-flow-end');
      const fromX = side === 'R' ? Rx : L;
      pts.push({ x: fromX, y: yk });
      if (last) {
        const cx = W / 2;
        const endY = sy + parseFloat(getComputedStyle(sec).paddingTop) - 28;
        pts.push({ x: cx, y: yk }, { x: cx, y: endY });
        nodes.push(makeNode(cx, endY, el.dataset.flow, el.dataset.flowText));
      } else {
        const toX = side === 'R' ? L : Rx;
        pts.push({ x: toX, y: yk });
        nodes.push(makeNode(nodeX, yk, el.dataset.flow, el.dataset.flowText));
        side = side === 'R' ? 'L' : 'R';
      }
    });

    shape();
    draw();
  }

  // 길 모양 — 원이 움직이면 출발점만 따라가고, 꺾이는 곳은 늘 직각
  function shape() {
    if (rope) {
      const x = rope.x + pull.x, y = rope.y + pull.y;
      pts[0] = { x, y }; pts[1] = { x, y: pts[1].y };
      rope.node.el.style.left = x + 'px'; rope.node.el.style.top = y + 'px';
    }
    const d = pathD(pts, radius);
    base.setAttribute('d', d); line.setAttribute('d', d);
    segLen = []; polyTotal = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      segLen.push(l); polyTotal += l;
    }
    realTotal = line.getTotalLength();
    line.style.strokeDasharray = realTotal;
  }
  window.flowPull = (x, y) => { pull = { x, y }; if (pts.length) { shape(); draw(); } };

  // 화면 아래쪽 65% 지점까지 선이 와 있게
  function draw() {
    if (!pts.length) return;
    if (still.matches) { line.style.strokeDashoffset = 0; nodes.forEach(n => n.el.classList.add('is-on')); return; }
    const top = main.getBoundingClientRect().top;
    const target = -top + innerHeight * 0.65;
    let done = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = segLen[i - 1];
      let part;
      if (Math.abs(b.y - a.y) < 1) part = Math.max(0, Math.min(1, (target - a.y) / 160)) * l;   // 가로: 160px 스크롤 동안
      else part = Math.max(0, Math.min(l, target - a.y));
      done += part;
      if (part < l) break;
    }
    line.style.strokeDashoffset = realTotal - done * (realTotal / polyTotal);
    nodes.forEach(n => n.el.classList.toggle('is-on', n.el.classList.contains('node--start') || target >= n.y + 40));
  }

  let raf = 0;
  const later = fn => () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fn); };
  addEventListener('scroll', later(draw), { passive: true });
  addEventListener('resize', later(build));
  addEventListener('load', build);
  if (document.fonts) document.fonts.ready.then(build);
  if ('ResizeObserver' in window) new ResizeObserver(later(build)).observe(main);
  build();
})();
