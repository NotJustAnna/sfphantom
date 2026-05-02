// Shared editor state: the working keymap, the factory baseline used for
// dirty/revert, and the small set of helpers that read/mutate them.
// All other modules import the `state` object directly and mutate fields —
// keeps the data flow obvious without a heavyweight observer setup.

import { FACTORY_DEFAULTS } from './keymap-defaults.js';

// localStorage key where we cache the last successfully-saved keymap. Used
// as the working baseline on reconnect (true flash readback is blocked: the
// keymap is in MOVC-only CODE space — see open-questions.md #2).
export const LAST_SAVED_KEY = 'phantom-editor:last-saved-v1';

// `ring2` is the firmware sub-state byte that selects which flash sector
// the SET_REPORT lands in (see protocol.js for the full mapping). The two
// other firmware sectors (ring2=2/3) ship empty and aren't surfaced.
export const LAYERS = [
  { id: 'base', name: 'Base', ring2: 0 },   // flash 0xBC00 — factory Base
  { id: 'fn',   name: 'Fn',   ring2: 1 },   // flash 0xC400 — factory Fn
];

export const state = {
  device: null,
  // Per-layer current actions: { base: 113-array of [b0,b1,b2,b3], fn: ... }
  current: { base: null, fn: null },
  // Per-layer factory baseline (for revert / dirty diff).
  factory: { base: null, fn: null },
  // Currently selected firmware idx (or null).
  selectedIdx: null,
  // Which layer the shared picker edits — 'base' or 'fn'. Stays sticky as
  // the user clicks between caps so they don't have to re-pick FN every time.
  activeLayer: 'base',
};

export function cloneLayer(arr) { return arr.map(a => [...a]); }

export function loadFactoryIntoState() {
  state.factory.base = cloneLayer(FACTORY_DEFAULTS.base);
  state.factory.fn   = cloneLayer(FACTORY_DEFAULTS.fn);
  state.current.base = cloneLayer(state.factory.base);
  state.current.fn   = cloneLayer(state.factory.fn);
}

export function isDirty() {
  return LAYERS.some(l => state.current[l.id].some((a, i) => {
    const f = state.factory[l.id][i];
    return a[0] !== f[0] || a[1] !== f[1] || a[2] !== f[2] || a[3] !== f[3];
  }));
}

export function isIdxDirty(idx) {
  return LAYERS.some(l => {
    const a = state.current[l.id][idx];
    const f = state.factory[l.id][idx];
    return a[0] !== f[0] || a[1] !== f[1] || a[2] !== f[2] || a[3] !== f[3];
  });
}
