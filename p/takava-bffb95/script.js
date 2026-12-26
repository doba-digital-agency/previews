(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && window.Lenis) {
    const offset = () => (window.innerWidth < 900 ? -56 : 0);
    window.lenis = new window.Lenis({ autoRaf: true, lerp: 0.07, anchors: { offset: offset() } });
  }

  // Київський час: сьогоднішній стовпчик і статус «відчинено»
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Kyiv', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  const now = Number(parts.hour) + Number(parts.minute) / 60;
  const openAt = d => (d === 0 || d === 6 ? 9 : 8);
  const today = document.querySelector(`[data-day="${day}"]`);
  if (today) { today.classList.add('is-today'); today.setAttribute('aria-current', 'date'); }
  const status = document.querySelector('[data-status]');
  if (day >= 0 && status) {
    const next = now < openAt(day) ? openAt(day) : openAt((day + 1) % 7);
    status.textContent = now >= openAt(day) && now < 23
      ? 'За графіком зараз відчинено'
      : `Зараз зачинено, відчинять о 0${next}:00`;
    status.hidden = false;
  }

  const copyBtn = document.querySelector('[data-copy]');
  const copied = document.querySelector('[data-copied]');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      copied.textContent = 'Адресу скопійовано';
    } catch {
      copied.textContent = `Не вдалося скопіювати. Адреса: ${copyBtn.dataset.copy}`;
    }
  });

  // Карта Google тільки після натискання
  const load = document.querySelector('[data-map-load]');
  load.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = 'Takava на карті Google';
    frame.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Takava, Велика Васильківська 43/16, Київ') + '&z=17&output=embed';
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    load.replaceWith(frame);
    frame.focus();
  });
})();
