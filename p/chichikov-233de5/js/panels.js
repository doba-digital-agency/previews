export function nextIndex(key, index, count) {
  if (!count) return -1;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return -1;
}
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';
const HOVER_INTENT = 90;
const KEEP_IN_PLACE = 700;
export default {
  name: 'panels',
  selector: '[data-pageui-panels]',
  init(root, ctx) {
    const items = [...root.children].filter((child) => child.tagName === 'LI');
    if (items.length < 2) {
      root.ownerDocument.defaultView.console.warn('[pageui] data-pageui-panels needs at least two <li> items');
      return { destroy() {} };
    }
    const options = ctx.options({ start: { type: 'number', min: 0, default: 0 } });
    root.style.setProperty('--pageui-panels-count', String(items.length));
    const targets = items.map((item) => {
      item.classList.add('pageui-panels__item');
      const own = item.querySelector(FOCUSABLE);
      if (own) return own;
      item.tabIndex = 0;
      item.dataset.pageuiPanelsTab = '';
      return item;
    });
    let active = -1;
    const open = (index, emit = true) => {
      if (index === active || index < 0 || index >= items.length) return;
      active = index;
      items.forEach((item, i) => item.classList.toggle('is-active', i === index));
      if (emit) ctx.emit('change', { index });
    };
    open(Math.min(Math.round(options.start), items.length - 1), false);
    const indexOf = (target) => items.findIndex((item) => item.contains(target));
    const win = root.ownerDocument.defaultView;
    let hoverTimer = 0;
    const onPointerEnter = (event) => {
      if (event.pointerType !== 'mouse') return;
      const index = indexOf(event.target);
      win.clearTimeout(hoverTimer);
      hoverTimer = win.setTimeout(() => {
        if (items[index]?.matches(':hover')) open(index);
      }, HOVER_INTENT);
    };
    const onPointerLeave = () => win.clearTimeout(hoverTimer);
    let anchorFrame = 0;
    const keepInPlace = (index) => {
      if (win.getComputedStyle(root).flexDirection !== 'column') return;
      win.cancelAnimationFrame(anchorFrame);
      const item = items[index];
      const top = item.getBoundingClientRect().top;
      const until = win.performance.now() + KEEP_IN_PLACE;
      const step = (now) => {
        const moved = item.getBoundingClientRect().top - top;
        if (Math.abs(moved) > 0.5) {
          const y = win.scrollY + moved;
          if (ctx.pageui?.scroll?.to) ctx.pageui.scroll.to(y, { immediate: true });
          else win.scrollTo(0, y);
        }
        anchorFrame = now < until ? win.requestAnimationFrame(step) : 0;
      };
      anchorFrame = win.requestAnimationFrame(step);
    };
    let pressed = { index: -1, wasOpen: true };
    const onPointerDown = (event) => {
      const index = indexOf(event.target);
      pressed = { index, wasOpen: index === active };
    };
    const onFocusIn = (event) => {
      const index = indexOf(event.target);
      if (index === pressed.index && index !== active) keepInPlace(index);
      open(index);
    };
    const onClick = (event) => {
      const index = indexOf(event.target);
      if (index === -1) return;
      const firstTap = event.detail > 0 && index === pressed.index && !pressed.wasOpen;
      pressed = { index: -1, wasOpen: true };
      if (!firstTap && index === active) return;
      event.preventDefault();
      if (index !== active) keepInPlace(index);
      open(index);
    };
    const onKeyDown = (event) => {
      const index = indexOf(event.target);
      if (index === -1 || event.altKey || event.ctrlKey || event.metaKey) return;
      const next = nextIndex(event.key, index, items.length);
      if (next === -1) return;
      event.preventDefault();
      targets[next].focus();
    };
    for (const item of items) {
      item.addEventListener('pointerenter', onPointerEnter);
      item.addEventListener('pointerleave', onPointerLeave);
    }
    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeyDown);
    return {
      get index() {
        return active;
      },
      open: (index) => open(index),
      destroy() {
        for (const item of items) {
          item.removeEventListener('pointerenter', onPointerEnter);
          item.removeEventListener('pointerleave', onPointerLeave);
          item.classList.remove('pageui-panels__item', 'is-active');
          if (item.dataset.pageuiPanelsTab !== undefined) {
            item.removeAttribute('tabindex');
            delete item.dataset.pageuiPanelsTab;
          }
        }
        win.clearTimeout(hoverTimer);
        win.cancelAnimationFrame(anchorFrame);
        root.removeEventListener('pointerdown', onPointerDown);
        root.removeEventListener('focusin', onFocusIn);
        root.removeEventListener('click', onClick);
        root.removeEventListener('keydown', onKeyDown);
        root.style.removeProperty('--pageui-panels-count');
      },
    };
  },
};
