const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');

if (!reduced && window.Lenis) {
  window.lenis = new window.Lenis({ autoRaf: true, lerp: 0.07, anchors: { offset: -84 } });
}

// shade picker
const name = document.getElementById('shade-name');
const shades = document.querySelectorAll('[data-shade]');
shades.forEach((button) => button.addEventListener('click', () => {
  document.documentElement.style.setProperty('--polish', button.dataset.shade);
  name.textContent = button.dataset.name;
  shades.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
}));

// reveals
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.rv').forEach((el) => io.observe(el));

// today and open / closed by Kyiv time
const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
}).formatToParts(new Date()).map((p) => [p.type, p.value]));
const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
const minutes = Number(parts.hour) * 60 + Number(parts.minute);
document.querySelector(`.week [data-d="${day}"]`)?.classList.add('today');
document.getElementById('status').textContent =
  day !== 0 && minutes >= 540 && minutes < 1200 ? 'Зараз за графіком відчинено.' : 'Зараз за графіком зачинено.';

// map only after a click
document.getElementById('show-map').addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.title = 'Карта: Русанівський бульвар, 7';
  frame.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Русанівський бульвар, 7, Київ') + '&output=embed';
  document.getElementById('map').replaceChildren(frame);
});
