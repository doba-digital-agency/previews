(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && window.Lenis) window.lenis = new Lenis({ autoRaf: true, lerp: 0.07, anchors: true });

  const ticks = document.getElementById('ticks');
  for (let h = 0; h < 24; h++) {
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    Object.entries({ x1: 200, y1: 78, x2: 200, y2: h % 6 ? 86 : 94, transform: `rotate(${h * 15} 200 200)` })
      .forEach(([k, v]) => l.setAttribute(k, v));
    ticks.append(l);
  }

  const hand = document.getElementById('hand');
  const tick = () => {
    const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .format(new Date()).split(':').map(Number);
    const open = h >= 12 || h < 2;
    document.getElementById('state').textContent = open ? 'Відчинено' : 'Зачинено';
    document.getElementById('until').textContent = open ? 'до 02:00' : 'відчинимо о 12:00';
    hand.setAttribute('transform', `rotate(${(h + m / 60) * 15} 200 200)`);
    hand.removeAttribute('hidden');
  };
  tick();
  setInterval(tick, 60000);

  const form = document.getElementById('book');
  const time = document.getElementById('time');
  for (let t = 12 * 60; t <= 25 * 60; t += 30) {
    const v = `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    time.add(new Option(v, v, v === '19:00', v === '19:00'));
  }
  form.addEventListener('change', () => {
    document.getElementById('phrase').textContent =
      `«Доброго дня! Хочу забронювати стіл для ${form.elements.guests.value} на ${time.value}».`;
  });
  form.addEventListener('submit', (e) => e.preventDefault());

  document.getElementById('showMap').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.title = 'Карта: вулиця Лесі Українки, 15, Львів';
    f.src = 'https://www.google.com/maps?q=' + encodeURIComponent('вулиця Лесі Українки, 15, Львів') + '&output=embed';
    document.getElementById('map').replaceChildren(f);
  });

  // The dock only shows once the first screen's button is gone, and leaves at the contacts.
  const dock = document.getElementById('dock');
  dock.hidden = true;
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target.id, e));
    const call = seen.get('heroCall');
    const passed = call && !call.isIntersecting && call.boundingClientRect.top < 0;
    dock.hidden = !passed || Boolean(seen.get('contacts')?.isIntersecting);
  });
  io.observe(document.getElementById('heroCall'));
  io.observe(document.getElementById('contacts'));

  if (!reduce) {
    document.documentElement.classList.add('js');
    const rv = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.night h2, .night__cols, .table > div, .way__text').forEach((el) => {
      el.classList.add('rv'); rv.observe(el);
    });
  }
})();
