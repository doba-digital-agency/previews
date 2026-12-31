const SCROLLED = 'is-scrolled';
const HIDDEN = 'is-hidden';
const MENU_OPEN = 'is-menu-open';
const CTA = 'is-cta';
export const DIRECTION_TOLERANCE = 6;
export function nextHeaderState(state, { y, offset, hide, height, pinned }) {
  const scrolled = y >= offset;
  if (!hide || pinned || y <= Math.max(offset, height)) return { scrolled, hidden: false, anchorY: y };
  let { hidden, anchorY } = state;
  const delta = y - anchorY;
  if (!hidden && delta > DIRECTION_TOLERANCE) hidden = true;
  else if (hidden && delta < -DIRECTION_TOLERANCE) hidden = false;
  if ((hidden && y > anchorY) || (!hidden && y < anchorY) || hidden !== state.hidden) anchorY = y;
  return { scrolled, hidden, anchorY };
}
export const CTA_DOWN_TOLERANCE = 12;
export const CTA_UP_TOLERANCE = 12;
export function nextCtaState(state, { y, threshold, pinned }) {
  if (pinned || !(y >= threshold)) return { cta: false, anchorY: y };
  let { cta, anchorY } = state;
  const delta = y - anchorY;
  if (!cta && delta > CTA_DOWN_TOLERANCE) cta = true;
  else if (cta && delta < -CTA_UP_TOLERANCE) cta = false;
  if ((cta && y > anchorY) || (!cta && y < anchorY) || cta !== state.cta) anchorY = y;
  return { cta, anchorY };
}
function cloneCta(source) {
  const clone =  (source.cloneNode(true));
  const doc = source.ownerDocument;
  for (const el of [clone, ...clone.querySelectorAll('*')]) {
    const labelledby = el.getAttribute('aria-labelledby');
    if (labelledby && !el.hasAttribute('aria-label')) {
      const text = labelledby.split(/\s+/).map((id) => doc.getElementById(id)?.textContent.trim() ?? '').filter(Boolean).join(' ');
      if (text) el.setAttribute('aria-label', text);
    }
    for (const name of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-details', 'for']) el.removeAttribute(name);
    el.removeAttribute('id');
    for (const name of el.getAttributeNames()) if (name.startsWith('data-pageui-')) el.removeAttribute(name);
  }
  const plainLink = source.matches('a[href]') && ![...source.attributes].some((a) => a.name.startsWith('data-pageui-') && a.name !== 'data-pageui-header-cta');
  if (!plainLink) {
    clone.addEventListener('click', (event) => {
      event.preventDefault();
      source.click();
    });
  }
  return clone;
}
export default {
  name: 'header',
  selector: '[data-pageui-header]',
  init(root, ctx) {
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    const html = doc.documentElement;
    const options = ctx.options({
      offset: { type: 'number', min: 0, default: 1 },
      hide: { type: 'boolean' },
      ctaAfter: { type: 'string', default: '2' },
    });
    const swap = root.getAttribute('data-pageui-header') === 'cta-swap';
    if (swap) options.hide = false;
    let state = { scrolled: false, hidden: false, anchorY: 0 };
    let height = 0;
    let frame = 0;
    const scrollY = () => {
      const { lenis } = ctx.pageui.scroll;
      return Math.max(0, lenis ? lenis.scroll : win.scrollY);
    };
    const pinned = () =>
      root.contains(doc.activeElement) || html.classList.contains(MENU_OPEN) || ctx.pageui.scroll.locked;
    const burger = swap ? root.querySelector('[data-pageui-burger], [data-pageui-header-burger]') : null;
    const own = [];
    let slot = null;
    let source = null;
    let nav = null;
    let moved = null;
    let cta = { cta: false, anchorY: 0 };
    let compact = false;
    let forced = false;
    let targetEl = null;
    let thresholdY = Infinity;
    let lastY = 0;
    if (swap) {
      source = root.querySelector('[data-pageui-header-cta]') ?? doc.querySelector('[data-pageui-header-cta]');
      nav = root.querySelector('[data-pageui-header-nav]') ?? root.querySelector('nav');
      if (nav && !nav.hasAttribute('data-pageui-header-nav')) {
        nav.setAttribute('data-pageui-header-nav', '');
        own.push(() => nav.removeAttribute('data-pageui-header-nav'));
      }
      if (source) {
        slot = doc.createElement('div');
        slot.className = 'pageui-header-cta';
        slot.setAttribute('data-pageui-header-cta-slot', '');
        if (root.contains(source)) {
          moved = { parent: source.parentNode, next: source.nextSibling };
          slot.append(source);
        } else {
          slot.append(cloneCta(source));
        }
        const before = burger ?? nav;
        if (before?.parentNode && root.contains(before)) before.parentNode.insertBefore(slot, before);
        else root.append(slot);
        slot.setAttribute('inert', '');
        root.classList.add('has-cta');
      }
    }
    const findTarget = () => {
      const spec = options.ctaAfter.trim();
      if (/^\d+$/.test(spec)) {
        const sections = [...doc.querySelectorAll('section')].filter((s) => !s.parentElement?.closest('section') && !root.contains(s));
        return sections[Number(spec) - 1] ?? null;
      }
      try {
        return doc.querySelector(spec);
      } catch {
        return null;
      }
    };
    const measureThreshold = () => {
      if (!targetEl?.isConnected) targetEl = findTarget();
      thresholdY = targetEl ? targetEl.getBoundingClientRect().top + scrollY() - height : Infinity;
    };
    const ctaPinned = () => forced || html.classList.contains(MENU_OPEN) || burger?.getAttribute('aria-expanded') === 'true' || ctx.pageui.scroll.locked;
    const measure = () => {
      height = root.getBoundingClientRect().height;
      html.style.setProperty('--pageui-header-height', `${Math.round(height)}px`);
      if (swap) {
        compact = Boolean(burger) && win.getComputedStyle(burger).display !== 'none';
        root.classList.toggle('is-compact', compact);
        if (slot) measureThreshold();
      }
    };
    const update = () => {
      frame = 0;
      const next = nextHeaderState(state, { y: scrollY(), offset: options.offset, hide: options.hide, height, pinned: pinned() });
      let changed = next.scrolled !== state.scrolled || next.hidden !== state.hidden;
      state = next;
      if (slot) {
        const maxY = Math.max(0, html.scrollHeight - win.innerHeight);
        lastY = win.scrollY;
        const nextCta = nextCtaState(cta, { y: Math.min(scrollY(), maxY), threshold: thresholdY, pinned: ctaPinned() });
        if (nextCta.cta !== cta.cta) changed = true;
        cta = nextCta;
        root.classList.toggle(CTA, cta.cta);
        const focusInSlot = slot.contains(doc.activeElement);
        slot.toggleAttribute('inert', !cta.cta);
        slot.setAttribute('aria-hidden', String(!cta.cta));
        nav?.toggleAttribute('inert', cta.cta && !compact);
        if (forced && !cta.cta && focusInSlot) {
          const stop = [...root.querySelectorAll('a[href], button')].find((el) => !slot.contains(el) && !nav?.contains(el)) ?? nav?.querySelector('a[href], button');
          stop?.focus();
        }
      }
      if (!changed) return;
      root.classList.toggle(SCROLLED, state.scrolled);
      root.classList.toggle(HIDDEN, state.hidden);
      ctx.emit('change', swap ? { scrolled: state.scrolled, hidden: state.hidden, cta: cta.cta } : { scrolled: state.scrolled, hidden: state.hidden });
    };
    const schedule = () => {
      if (!frame) frame = win.requestAnimationFrame(update);
    };
    win.addEventListener('scroll', schedule, { passive: true });
    const onFocusIn = () => {
      if (slot) {
        const keep = lastY;
        win.requestAnimationFrame(() => {
          if (Math.abs(win.scrollY - keep) <= 1) return;
          const { lenis } = ctx.pageui.scroll;
          if (lenis) lenis.scrollTo(keep, { immediate: true, force: true });
          else win.scrollTo(0, keep);
        });
      }
      update();
    };
    root.addEventListener('focusin', onFocusIn);
    const onFocusOut = (event) => {
      if (forced && !root.contains( (event.relatedTarget))) forced = false;
      schedule();
    };
    root.addEventListener('focusout', onFocusOut);
    const onKeyDown = (event) => {
      if (!slot || !cta.cta) return;
      if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey && slot.contains(doc.activeElement))) {
        forced = true;
        schedule();
      }
    };
    root.addEventListener('keydown', onKeyDown);
    doc.addEventListener('pageui:scroll-lock', schedule);
    doc.addEventListener('pageui:burger:open', onFocusIn);
    const observer = typeof win.ResizeObserver === 'function' ? new win.ResizeObserver(measure) : null;
    if (observer) observer.observe(root);
    else win.addEventListener('resize', measure);
    const onResize = () => {
      measure();
      schedule();
    };
    if (swap) win.addEventListener('resize', onResize);
    const menuWatch = burger && typeof win.MutationObserver === 'function' ? new win.MutationObserver(() => update()) : null;
    menuWatch?.observe(burger, { attributes: true, attributeFilter: ['aria-expanded'] });
    const bodyObserver =
      swap && slot && typeof win.ResizeObserver === 'function'
        ? new win.ResizeObserver(() => {
            measureThreshold();
            schedule();
          })
        : null;
    bodyObserver?.observe(doc.body);
    measure();
    state.anchorY = scrollY();
    cta.anchorY = state.anchorY;
    update();
    return {
      get state() {
        return swap ? { scrolled: state.scrolled, hidden: state.hidden, cta: cta.cta } : { scrolled: state.scrolled, hidden: state.hidden };
      },
      destroy() {
        if (frame) win.cancelAnimationFrame(frame);
        win.removeEventListener('scroll', schedule);
        root.removeEventListener('focusin', onFocusIn);
        root.removeEventListener('focusout', onFocusOut);
        root.removeEventListener('keydown', onKeyDown);
        doc.removeEventListener('pageui:scroll-lock', schedule);
        doc.removeEventListener('pageui:burger:open', onFocusIn);
        observer?.disconnect();
        menuWatch?.disconnect();
        bodyObserver?.disconnect();
        win.removeEventListener('resize', measure);
        win.removeEventListener('resize', onResize);
        nav?.removeAttribute('inert');
        root.classList.remove(SCROLLED, HIDDEN, CTA, 'has-cta', 'is-compact');
        if (moved && source) moved.parent.insertBefore(source, moved.next);
        slot?.remove();
        for (const undo of own) undo();
      },
    };
  },
};
