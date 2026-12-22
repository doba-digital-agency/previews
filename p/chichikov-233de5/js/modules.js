import { createMedia, label, readOptions } from './options.js';
const INIT_CLASS = 'is-init';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
export function isModule(value) {
  return Boolean(value && typeof value.name === 'string' && typeof value.selector === 'string' && typeof value.init === 'function');
}
export function createModuleRegistry({ win, pageui, modules }) {
  const doc = win.document;
  const reducedQuery = win.matchMedia(REDUCED_MOTION);
  const list = modules.filter((module) => {
    if (isModule(module)) return true;
    win.console.error('[pageui] a module must export { name, selector, init(root, ctx) }', module);
    return false;
  });
  const running = new Map();
  const report = (error) =>
    win.setTimeout(() => {
      throw error;
    });
  const context = (module, root, cleanups) => ({
    pageui,
    reducedMotion: () => reducedQuery.matches,
    media(spec) {
      const media = createMedia(win, spec);
      cleanups.push(() => media.destroy());
      return media;
    },
    options: (schema) => readOptions(root, module.name, schema, (message) => win.console.warn(message)),
    label: (key, fallback) => label(root, module.name, key, fallback),
    emit(type, detail = {}, target = root) {
      target.dispatchEvent(new win.CustomEvent(`pageui:${module.name}:${type}`, { bubbles: true, detail }));
    },
  });
  const rootsIn = (container, selector) => {
    const roots = [...container.querySelectorAll(selector)];
    if (container.matches?.(selector)) roots.unshift(container);
    return roots;
  };
  const startOne = (module, root) => {
    const byName = running.get(root) ?? new Map();
    if (byName.has(module.name)) return false;
    const cleanups = [];
    let instance;
    try {
      instance = module.init(root, context(module, root, cleanups)) ?? {};
    } catch (error) {
      for (const cleanup of cleanups) cleanup();
      report(error);
      return false;
    }
    byName.set(module.name, {
      destroy() {
        try {
          instance.destroy?.();
        } finally {
          for (const cleanup of cleanups.splice(0)) cleanup();
        }
      },
    });
    running.set(root, byName);
    root.classList.add(INIT_CLASS);
    return true;
  };
  const registry = {
    names: list.map((module) => module.name),
    init(container = doc) {
      let started = 0;
      for (const module of list) {
        for (const root of rootsIn(container, module.selector)) if (startOne(module, root)) started += 1;
      }
      return started;
    },
    destroy(container = doc) {
      let stopped = 0;
      for (const [root, byName] of [...running]) {
        if (root !== container && !container.contains(root)) continue;
        for (const instance of byName.values()) {
          try {
            instance.destroy();
          } catch (error) {
            report(error);
          }
          stopped += 1;
        }
        running.delete(root);
        root.classList.remove(INIT_CLASS);
      }
      return stopped;
    },
    has(root, name) {
      return Boolean(running.get(root)?.has(name));
    },
  };
  return registry;
}
