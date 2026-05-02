// Renders the right-hand editor pane: layer tabs (Base / Fn) and the
// shared search + picker list. Mutates state.current[layerId][idx] when
// the user picks an entry, then refreshes the keyboard.

import { KEYBOARD_KEYS } from './keyboard-layout.js';
import { pickerEntryFor, isLockedAction, searchEntries, isMaskedInternal } from './key-picker.js';
import { state, LAYERS } from './state.js';
import { $, escapeHtml } from './dom-utils.js';
import { renderKeyboard } from './render-keyboard.js';

export function renderEditor() {
  const root = $('#editor');
  if (state.selectedIdx === null) {
    if (state.current.base) {
      root.innerHTML = `<div class="placeholder">Escolha uma tecla para editar Base e Fn.</div>`;
    } else {
      // Pre-connect helper — also explains what the WebHID picker will show.
      // Linux gets the udev-rule recipe expanded by default; everything else
      // gets it collapsed (Win/macOS WebHID works without extra permissions).
      const isLinux = /linux/i.test(navigator.userAgent) && !/android/i.test(navigator.userAgent);
      root.innerHTML = `
        <div class="pre-connect">
          <h3>Como conectar</h3>
          <p>Clique em <strong>Conectar</strong> no topo. O navegador vai abrir uma
             janela listando os dispositivos USB disponíveis.</p>
          <p>Procure por <span class="device-tag">StarTec MKGP98 Keyboard</span> — esse é
             o nome interno do seu <strong>Teclado SuperFrame Phantom</strong>. É a opção
             correta para selecionar.</p>
          <p>Antes de conectar, garanta que a chave seletora do teclado está em
             <strong>WIN</strong> (não iOS) e em modo <strong>cabeado</strong>.</p>
          <details class="linux-help"${isLinux ? ' open' : ''}>
            <summary>Linux: o navegador não vê o teclado?</summary>
            <p>No Linux, o Chromium precisa de permissão de leitura/escrita no nó
               <code>hidraw</code> do teclado. Rode os comandos abaixo no terminal,
               desconecte e reconecte o teclado, e recarregue a página:</p>
            <pre><code>sudo tee /etc/udev/rules.d/70-superframe.rules &lt;&lt;'EOF'
SUBSYSTEM=="hidraw", ATTRS{idVendor}=="258a", ATTRS{idProduct}=="019d", MODE="0660", TAG+="uaccess"
EOF
sudo udevadm control --reload-rules
sudo udevadm trigger</code></pre>
          </details>
        </div>
      `;
    }
    return;
  }
  const idx = state.selectedIdx;
  const cap = KEYBOARD_KEYS.find(k => k.idx === idx);
  const legend = cap ? cap.label : `idx ${idx}`;

  // Two layer "tabs" share one search + picker list. Clicking a tab makes
  // that layer the editing target; the picker below operates on whichever
  // is active. Lets us avoid the doubled "search, list, search, list"
  // stack the per-layer renderer used to produce.
  const activeId = state.activeLayer;
  const activeLayer = LAYERS.find(l => l.id === activeId);
  const activeAction = state.current[activeId][idx];
  const activeFactory = state.factory[activeId][idx];
  const activeIsDirty = activeAction.some((b, i) => b !== activeFactory[i]);
  const activeIsLocked = isLockedAction(activeAction);

  root.innerHTML = `
    <div class="key-header">
      <div class="legend">${escapeHtml(legend)}</div>
      <div class="meta">#${idx}</div>
    </div>
    <div class="layer-tabs">
      ${LAYERS.map(l => renderLayerTab(l, idx)).join('')}
    </div>
    ${activeIsLocked ? `
      <div class="locked-note">
        Esta tecla executa uma ação de sistema
        (<strong>${escapeHtml(pickerEntryFor(activeAction)?.name || 'ação personalizada')}</strong>)
        na camada ${escapeHtml(activeLayer.name)}. Editá-la poderia quebrar a
        tecla Fn ou disparar um reset de fábrica, então está bloqueada aqui.
      </div>
    ` : `
      <div class="picker">
        <div class="picker-toolbar">
          <input type="search" class="picker-search" id="picker-search"
                 placeholder="Buscar (ex.: mudo, F5, alt)…" autocomplete="off">
          ${activeIsDirty ? `<button id="revert-active" class="ghost revert-btn" type="button">Reverter</button>` : ''}
        </div>
        <div class="picker-list" id="picker-list">${renderPickerList(activeId, idx, '')}</div>
      </div>
    `}
  `;

  // Wire layer-tab clicks (always, even when locked — user can flip away).
  root.querySelectorAll('.layer-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeLayer = btn.dataset.layer;
      renderEditor();
    });
  });

  if (!activeIsLocked) {
    const search = root.querySelector('#picker-search');
    const list   = root.querySelector('#picker-list');
    search.addEventListener('input', () => {
      list.innerHTML = renderPickerList(activeId, idx, search.value);
      wirePickerItems(list, activeId, idx);
    });
    wirePickerItems(list, activeId, idx);
    const revert = root.querySelector('#revert-active');
    if (revert) {
      revert.addEventListener('click', () => {
        state.current[activeId][idx] = [...state.factory[activeId][idx]];
        renderKeyboard();
        renderEditor();
      });
    }
    // Auto-focus search when switching tabs / keys, so the user can type
    // a HID name immediately without clicking the field first.
    search.focus();
  }
}

function renderLayerTab(layer, idx) {
  const action = state.current[layer.id][idx];
  const factory = state.factory[layer.id][idx];
  const dirty = action.some((b, i) => b !== factory[i]);
  const locked = isLockedAction(action);
  const entry = pickerEntryFor(action);
  const name  = entry ? entry.name  : 'Ação personalizada';
  const group = entry ? entry.group : 'Personalizado';
  const isActive = state.activeLayer === layer.id;
  const classes = ['layer-tab'];
  if (isActive) classes.push('active');
  if (dirty)    classes.push('dirty');
  if (locked)   classes.push('locked');
  return `
    <button type="button" class="${classes.join(' ')}" data-layer="${layer.id}">
      <div class="layer-tab-label">${escapeHtml(layer.name)}</div>
      <div class="layer-tab-name">${escapeHtml(name)}</div>
      <div class="layer-tab-group">${escapeHtml(group)}</div>
    </button>
  `;
}

function renderPickerList(layerId, idx, query) {
  const entries = searchEntries(query);
  const current = state.current[layerId][idx];
  const byGroup = {};
  for (const e of entries) {
    if (!byGroup[e.group]) byGroup[e.group] = [];
    byGroup[e.group].push(e);
  }
  const html = [];
  for (const [group, items] of Object.entries(byGroup)) {
    html.push(`<div class="picker-group">${escapeHtml(group)}</div>`);
    for (const e of items) {
      const isCurrent = e.bytes.every((b, i) => b === current[i]);
      const dataAction = e.bytes.join(',');
      html.push(`<button type="button" class="picker-item ${isCurrent ? 'current' : ''}"
                 data-action="${dataAction}">${escapeHtml(e.name)}</button>`);
    }
  }
  if (html.length === 0) html.push(`<div class="picker-group">Nenhum resultado</div>`);
  return html.join('');
}

function wirePickerItems(list, layerId, idx) {
  list.querySelectorAll('.picker-item').forEach(btn => {
    btn.addEventListener('click', () => {
      let bytes = btn.dataset.action.split(',').map(Number);
      // "Nenhum" picked on a key whose factory was a masked internal action
      // (W/G/C in the base layer, etc.) means "leave it alone" — UI hides
      // those bytes as Nenhum, so picking Nenhum is a no-op rather than a
      // zero-out. Preserves the documented internal behavior the OEM ships.
      const isUnboundPick = bytes[0] === 0 && bytes[1] === 0 && bytes[2] === 0 && bytes[3] === 0;
      if (isUnboundPick && isMaskedInternal(state.factory[layerId][idx])) {
        bytes = [...state.factory[layerId][idx]];
      }
      state.current[layerId][idx] = bytes;
      renderKeyboard();
      renderEditor();
    });
  });
}
