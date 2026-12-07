/* site.js — 작업 상세 · 소개 페이지 공통: 폰 ☰ 메뉴 · 스크롤 등장 */
(function () {
  const t = document.querySelector('.gnb__toggle'), m = document.getElementById('gnb-menu');
  if (t && m) {
    t.addEventListener('click', () => {
      const open = t.getAttribute('aria-expanded') === 'true';
      t.setAttribute('aria-expanded', String(!open));
      t.setAttribute('aria-label', open ? '메뉴 열기' : '메뉴 닫기');
      m.classList.toggle('is-open', !open);
    });
  }
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    items.forEach(el => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    items.forEach(el => io.observe(el));
  }
})();
