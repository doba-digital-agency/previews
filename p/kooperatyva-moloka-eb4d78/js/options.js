const BREAKPOINT = /^\s*(\d+(?:\.\d+)?)\s*(?:px)?\s*,\s*(min|max)\s*$/i;
export function parseBreakpoint(spec) {
  const match = BREAKPOINT.exec(String(spec ?? ''));
  if (!match) {
    throw new RangeError(`[pageui] breakpoint "${spec}" must be "<px>,<min|max>", for example "767,max" or "768,min"`);
  }
  const px = Number(match[1]);
  const type =  (match[2].toLowerCase());
  const query = type === 'min' ? `(width >= ${px}px)` : `(width < ${px + 1}px)`;
  return { px, type, query };
}
export const kebab = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
export const attributeName = (module, option) => `data-pageui-${module}${option ? `-${kebab(option)}` : ''}`;
export function readOptions(element, module, schema, warn = () => {}) {
  const options = {};
  for (const [name, spec] of Object.entries(schema)) {
    const attribute = attributeName(module, name);
    const raw = element.getAttribute(attribute);
    const fallback = spec.default ?? (spec.type === 'boolean' ? false : null);
    const invalid = (why) => {
      warn(`[pageui] ${attribute}="${raw}": ${why}; using ${JSON.stringify(fallback)}`);
      return fallback;
    };
    if (raw === null) {
      options[name] = spec.type === 'breakpoint' && fallback ? parseBreakpoint(String(fallback)) : fallback;
      continue;
    }
    const value = raw.trim();
    switch (spec.type) {
      case 'boolean':
        options[name] = value === '' || value === 'true' ? true : value === 'false' ? false : invalid('use no value, "true" or "false"');
        break;
      case 'number': {
        const number = Number(value.replace(',', '.'));
        options[name] =
          value !== '' && Number.isFinite(number) && number >= (spec.min ?? -Infinity) ? number : invalid('not a valid number');
        break;
      }
      case 'enum':
        options[name] = spec.values?.includes(value) ? value : invalid(`use one of ${spec.values?.join(', ')}`);
        break;
      case 'breakpoint':
        try {
          options[name] = parseBreakpoint(value);
        } catch (error) {
          const fallbackValue = invalid(error.message);
          options[name] = fallbackValue ? parseBreakpoint(String(fallbackValue)) : null;
        }
        break;
      default:
        options[name] = value;
    }
  }
  return options;
}
export function label(element, module, key, fallback) {
  const value = element.getAttribute(attributeName(module, `label-${key}`));
  return value && value.trim() ? value.trim() : fallback;
}
export function cssTime(value, fallback) {
  const match = /^\s*(\d*\.?\d+)\s*(ms|s)\s*$/i.exec(String(value ?? ''));
  if (!match) return fallback;
  return Number(match[1]) * (match[2].toLowerCase() === 's' ? 1000 : 1);
}
export function createMedia(win, spec) {
  const { query } = typeof spec === 'string' ? parseBreakpoint(spec) : spec;
  const list = win.matchMedia(query);
  const listeners = new Set();
  const notify = (event) => {
    for (const fn of listeners) fn(event.matches);
  };
  list.addEventListener('change', notify);
  return {
    query,
    get matches() {
      return list.matches;
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      listeners.clear();
      list.removeEventListener('change', notify);
    },
  };
}
