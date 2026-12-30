const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!calm && window.Lenis) {
  window.lenis = new window.Lenis({ autoRaf: true, lerp: 0.07, anchors: true });
}

if (!calm && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      seen.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach((el) => seen.observe(el));
}

// The map is loaded only after a click.
document.getElementById('map-btn').addEventListener('click', () => {
  const box = document.getElementById('map');
  const frame = document.createElement('iframe');
  frame.src = 'https://www.google.com/maps?q=' + encodeURIComponent('вулиця Воскресенська, 22, Дніпро') + '&hl=uk&output=embed';
  frame.title = 'Карта: вулиця Воскресенська, 22, Дніпро';
  box.classList.add('on');
  box.replaceChildren(frame);
  frame.focus();
});
