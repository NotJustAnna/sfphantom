// Renders the SVG keyboard inside #keyboard and wires per-cap clicks.
// Re-rendering is the single source of UI truth: every state change
// (cap click, picker pick, save, reset, disconnect) calls renderKeyboard()
// and lets it derive class names + dirty/locked/selected styling from
// the current `state`.

import { KEYBOARD_KEYS } from './keyboard-layout.js';
import { pickerEntryFor, isLockedAction } from './key-picker.js';
import { state, isDirty, isIdxDirty } from './state.js';
import { $, svgEl } from './dom-utils.js';
import { renderEditor } from './render-editor.js';

// Each cap is inset from its bounding box by this much on every side, so
// adjacent caps don't share borders — gives the keyboard the segmented
// keycap look. Tune to taste.
const CAP_INSET = 0.06;

export function renderKeyboard() {
  const root = $('#keyboard');
  while (root.firstChild) root.removeChild(root.firstChild);

  for (const cap of KEYBOARD_KEYS) {
    const isCosmetic = cap.cosmetic;
    const baseAction = (!isCosmetic && state.current.base) ? state.current.base[cap.idx] : [0,0,0,0];
    const locked = !isCosmetic && isLockedAction(baseAction);
    const selected = !isCosmetic && state.selectedIdx === cap.idx;
    const dirty = !isCosmetic && state.current.base && isIdxDirty(cap.idx);

    const classes = ['cap'];
    if (selected) classes.push('selected');
    if (locked)   classes.push('locked');
    if (dirty)    classes.push('dirty');
    if (isCosmetic) classes.push('cosmetic');
    if (cap.shape === 'path') classes.push('shape-path');

    const innerW = cap.w - 2 * CAP_INSET;
    const innerH = cap.h - 2 * CAP_INSET;

    const g = svgEl('g', {
      class: classes.join(' '),
      transform: `translate(${cap.x + CAP_INSET} ${cap.y + CAP_INSET})`,
    });
    if (!isCosmetic) g.setAttribute('data-idx', String(cap.idx));

    // Cap shape — rect / path / circle. Strokes are non-scaling so they
    // stay 1 CSS pixel regardless of how the SVG itself is scaled.
    let shape;
    if (cap.shape === 'path') {
      const sx = innerW / cap.w;
      const sy = innerH / cap.h;
      shape = svgEl('path', {
        d: cap.path,
        class: 'cap-shape',
        transform: `scale(${sx} ${sy})`,
        'vector-effect': 'non-scaling-stroke',
      });
    } else if (cap.shape === 'circle') {
      shape = svgEl('circle', {
        cx: innerW / 2,
        cy: innerH / 2,
        r: Math.min(innerW, innerH) / 2,
        class: 'cap-shape',
        'vector-effect': 'non-scaling-stroke',
      });
    } else {
      shape = svgEl('rect', {
        x: 0, y: 0,
        width: innerW,
        height: innerH,
        rx: 0.12, ry: 0.12,
        class: 'cap-shape',
        'vector-effect': 'non-scaling-stroke',
      });
    }
    g.appendChild(shape);

    // Legend (cap label). For the L-shaped Enter, anchor the label in the
    // upper wide portion since that's the visual centre of mass.
    const legendY = cap.shape === 'path' ? innerH * 0.26 :
      cap.shape === 'circle' ? innerH * 0.53 :
      innerH * 0.42;
    const legend = svgEl('text', {
      x: innerW / 2,
      y: legendY,
      class: 'cap-legend',
      'text-anchor': 'middle',
      'dominant-baseline': 'middle',
    });
    legend.textContent = cap.label;
    g.appendChild(legend);

    // Action label below the legend (only for editable caps once connected).
    if (!isCosmetic && state.current.base) {
      const actionY = cap.shape === 'path' ? innerH * 0.42 : innerH * 0.72;
      const entry = pickerEntryFor(baseAction);
      const text = entry ? entry.name : '';
      // The action label below the cap is only useful when it tells the user
      // something the printed legend doesn't already convey. Skip in three cases:
      //  - "Nenhum" — never useful to repeat the no-op label.
      //  - Same-as-legend (case-insensitive) — e.g. cap "A" bound to action "A"
      //    would render "A A". Catches letters, digits, punctuation that we
      //    deliberately gave matching cap-and-picker labels.
      //  - Same as factory — the user hasn't changed this key, so the printed
      //    legend already describes it well enough. Keeps mods (⇧/Ctrl/Win/Alt/Fn),
      //    arrows (↑↓←→), Del/Ins/Enter and the numpad from spamming "Shift
      //    esquerdo", "Seta acima", "Numérico 1", etc. underneath. As soon as
      //    the user remaps a cap, the new picker name appears below.
      const norm = s => String(s).trim().toLowerCase();
      const sameAsLegend = cap.label && norm(text) === norm(cap.label);
      const factoryAction = state.factory.base ? state.factory.base[cap.idx] : null;
      const sameAsFactory = factoryAction && baseAction.every((b, i) => b === factoryAction[i]);
      if (text && text !== 'Nenhum' && !sameAsLegend && !sameAsFactory) {
        const action = svgEl('text', {
          x: innerW / 2,
          y: actionY,
          class: 'cap-action',
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
        });
        action.textContent = text;
        g.appendChild(action);
      }
    }

    if (!isCosmetic) {
      g.addEventListener('click', () => {
        if (locked) return;
        state.selectedIdx = cap.idx;
        renderKeyboard();
        renderEditor();
      });
    }

    root.appendChild(g);
  }

  const dirty = state.current.base && isDirty();
  const saveBtn = $('#save-btn');
  saveBtn.disabled = !state.device || !dirty;
  saveBtn.classList.toggle('dirty-indicator', !!dirty);
  $('#reset-btn').disabled = !state.current.base || !dirty;
}
