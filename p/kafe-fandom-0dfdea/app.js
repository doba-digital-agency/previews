document.documentElement.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;
if (window.Lenis && !reduce) {
  lenis = new Lenis({ autoRaf: true, anchors: { offset: -80 } });
  window.lenis = lenis;
}

// Kyiv time: status and today
const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
const get = (t) => parts.find((p) => p.type === t).value;
const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get('weekday')];
const mins = (+get('hour') % 24) * 60 + +get('minute');
const open = mins >= 540 && mins < 1320;
const st = document.getElementById('status');
st.textContent = open ? 'Відчинено · до 22:00' : 'Зачинено · відкриємось о 09:00';
st.classList.toggle('is-open', open);
document.querySelector(`#days li[data-d="${wd}"]`)?.classList.add('today');

// menu tabs
const tabs = [...document.querySelectorAll('.tab')];
function select(t) {
  tabs.forEach((x) => {
    const on = x === t;
    x.setAttribute('aria-selected', on);
    x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
  });
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t));
  t.addEventListener('keydown', (e) => {
    const n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!n) return;
    e.preventDefault();
    const nt = tabs[(i + n + tabs.length) % tabs.length];
    nt.focus();
    select(nt);
  });
});

// mobile sheet
const burger = document.getElementById('burger');
const sheet = document.getElementById('sheet');
function toggle(open) {
  sheet.hidden = !open;
  burger.setAttribute('aria-expanded', open);
  burger.textContent = open ? 'Закрити' : 'Меню сайту';
  if (lenis) open ? lenis.stop() : lenis.start();
}
burger.addEventListener('click', () => toggle(sheet.hidden));
sheet.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { toggle(false); burger.focus(); } });
matchMedia('(min-width:1081px)').addEventListener('change', (m) => { if (m.matches && !sheet.hidden) toggle(false); });

// map after click
document.getElementById('mapbtn').addEventListener('click', () => {
  const m = document.getElementById('map');
  m.innerHTML = '<iframe title="Мапа: Володимирська, 49а, Київ" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=%D0%92%D0%BE%D0%BB%D0%BE%D0%B4%D0%B8%D0%BC%D0%B8%D1%80%D1%81%D1%8C%D0%BA%D0%B0%2049%D0%B0%20%D0%9A%D0%B8%D1%97%D0%B2&output=embed"></iframe>';
});

// reveals
if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll('.pro .ph, .visit__l, .visit__r, .clist li').forEach((el) => { el.classList.add('rv'); io.observe(el); });
}
