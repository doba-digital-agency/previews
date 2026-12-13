(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && window.Lenis) {
    window.lenis = new window.Lenis({ autoRaf: true, lerp: 0.07, anchors: { offset: -84 } });
  }

  const burger = document.querySelector('.burger');
  const sheet = document.getElementById('sheet');
  const setSheet = (open) => {
    sheet.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.textContent = open ? 'Закрити' : 'Розділи';
  };
  burger.addEventListener('click', () => setSheet(sheet.hidden));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setSheet(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { setSheet(false); burger.focus(); } });
  matchMedia('(min-width: 1101px)').addEventListener('change', () => setSheet(false));

  // the oyster plate: the chosen variety turns onto it
  const pics = [...document.querySelectorAll('[data-pic]')];
  const buttons = [...document.querySelectorAll('[data-oyster]')];
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    pics.forEach((p, n) => p.classList.toggle('is-on', n === i));
    buttons.forEach((o, n) => {
      o.setAttribute('aria-pressed', String(n === i));
      o.closest('li').classList.toggle('is-on', n === i);
    });
    window.lenis?.resize();
  }));

  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    window.lenis?.resize();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
    });
  });
  select(tabs[0]);

  const gallery = document.querySelector('.show .roama-panels');
  ['pointerover', 'pointerdown', 'focusin'].forEach((n) => gallery.addEventListener(n, () => gallery.classList.add('live'), { capture: true, once: true }));

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.plate, .show h2, .deliv__plate, .visit__photos figure').forEach((el) => {
    if (!el.classList.contains('plate')) el.classList.add('rv');
    io.observe(el);
  });
})();
