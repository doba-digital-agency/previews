import { createModuleRegistry } from './modules.js';
import panels from './panels.js';
const lenis = window.lenis ?? null;
const pageui = {
  motion: null,
  scroll: { to: (y, opts = {}) => (lenis ? lenis.scrollTo(y, opts) : window.scrollTo(0, y)) },
};
createModuleRegistry({ win: window, pageui, modules: [panels] }).init();
