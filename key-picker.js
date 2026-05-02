// Opções de mapeamento amigáveis para o usuário. Cada entrada representa
// uma ação possível para uma tecla. A UI agrupa por `group`, permite busca
// por nome/aliases e, ao selecionar, devolve a ação de 4 bytes.
//
// Os labels e aliases assumem o layout brasileiro ABNT2 (que é o vendido com
// o SuperFrame Phantom). Os HID usage codes em si são posicionais — o que
// muda é o caractere que o sistema operacional gera para cada scancode
// quando o layout PT-BR está ativo.

// Encoders — produce a 4-byte action tuple from UI inputs. See
// ../docs/action-bytes.md for the byte-level reference.
const Encoders = {
  unbound: () => [0, 0, 0, 0],
  hidKey: (code) => [0x00, 0x00, 0x00, code & 0xff],
  modOnly: (mask) => [0x01, mask & 0xff, 0x00, 0x00],
  consumer: (code) => [0x02, 0x00, 0x00, code & 0xff],
  macro: (id) => [0x02, 0x00, 0x02, id & 0xff],
  fn: () => [0x0D, 0x00, 0x00, 0x00],
  internal: (nn) => [0x07, 0x00, 0x00, nn & 0xff],
  lighting: (nn, mm = 0, pp = 0) => [0x08, nn & 0xff, mm & 0xff, pp & 0xff],
  keyModCombo: (mod, key) => [0x03, mod & 0xff, 0x00, key & 0xff],
};

// Helper: tecla HID comum.
const k = (code, name, aliases = []) => ({
  group: 'Teclado',
  name,
  aliases,
  bytes: Encoders.hidKey(code),
});

// Helper: HID consumer-control (multimídia / sistema).
const c = (code, name, aliases = []) => ({
  group: 'Mídia & sistema',
  name,
  aliases,
  bytes: Encoders.consumer(code),
});

// Modificador isolado (apenas o byte de modificador é emitido enquanto pressionado).
const mod = (mask, name, aliases = []) => ({
  group: 'Modificador',
  name,
  aliases,
  bytes: Encoders.modOnly(mask),
});

// Iluminação / RGB.
const light = (b1, b2, b3, name, aliases = []) => ({
  group: 'Iluminação',
  name,
  aliases,
  bytes: Encoders.lighting(b1, b2, b3),
});

// Ações internas do dispositivo.
const internal = (nn, name, aliases = []) => ({
  group: 'Dispositivo',
  name,
  aliases,
  bytes: Encoders.internal(nn),
});

export const PICKER_ENTRIES = [
  // Especial / topo da lista
  { group: 'Especial', name: 'Nenhum', aliases: ['nenhuma', 'none', 'unbound', 'desligado', 'off'], bytes: Encoders.unbound() },

  // Letras
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch, i) => k(0x04 + i, ch)),

  // Linha numérica
  k(0x1E, '1'), k(0x1F, '2'), k(0x20, '3'), k(0x21, '4'), k(0x22, '5'),
  k(0x23, '6'), k(0x24, '7'), k(0x25, '8'), k(0x26, '9'), k(0x27, '0'),

  // Digitação comum / espaços
  k(0x28, 'Enter', ['return']),
  k(0x29, 'Esc', ['escape']),
  k(0x2A, 'Backspace', ['bksp', 'apagar']),
  k(0x2B, 'Tab', ['tabulação']),
  k(0x2C, 'Espaço', ['space', 'spacebar', 'barra de espaço']),

  // Pontuação — labels do layout ABNT2 brasileiro. Os HID codes abaixo
  // são posicionais (numerados pelo standard US): o sistema operacional
  // decide qual caractere gerar com base no layout configurado. Para o
  // ABNT2 brasileiro com PT-BR ativo, cada code rende:
  k(0x2D, '- _', ['hífen', 'menos', 'underscore', 'sublinhado']),
  k(0x2E, '= +', ['igual', 'mais']),
  k(0x2F, '´ `', ['acento agudo', 'crase', 'deadkey']),
  k(0x30, '[ { ª', ['colchete esquerdo', 'chave', 'ordinal feminino']),
  k(0x31, '] } º', ['colchete direito', 'chave', 'ordinal masculino']),
  k(0x33, 'Ç', ['cedilha', 'cê cedilha', 'cecidilha', 'ccidilha', 'c cidilha']),
  k(0x34, '~ ^', ['til', 'circunflexo']),
  k(0x35, "' \"", ['apóstrofo', 'aspas']),
  k(0x36, ', <', ['vírgula', 'menor']),
  k(0x37, '. >', ['ponto', 'maior']),
  k(0x38, '; :', ['ponto e vírgula', 'dois pontos']),
  k(0x87, '/ ? °', ['barra ABNT2', 'intl1', 'abnt']),
  k(0x64, '\\ |', ['barra invertida', 'pipe', 'nonus', 'intl3']),

  // Travas
  k(0x39, 'Caps Lock', ['capslk', 'maiúsculas']),
  k(0x53, 'Num Lock', ['numlk']),
  k(0x47, 'Scroll Lock', ['scrlk']),

  // Teclas de função
  ...Array.from({ length: 12 }, (_, i) => k(0x3A + i, `F${i + 1}`)),
  ...Array.from({ length: 12 }, (_, i) => k(0x68 + i, `F${i + 13}`)),

  // Cluster de navegação
  k(0x49, 'Insert', ['ins', 'inserir']),
  k(0x4A, 'Home', ['início']),
  k(0x4B, 'Page Up', ['pgup', 'página acima']),
  k(0x4C, 'Delete', ['del', 'apagar']),
  k(0x4D, 'End', ['fim']),
  k(0x4E, 'Page Down', ['pgdn', 'página abaixo']),
  k(0x46, 'Print Screen', ['prtsc', 'imprimir tela']),
  k(0x48, 'Pause', ['pausa', 'break']),
  k(0x65, 'Menu', ['aplicação', 'context menu', 'menu de contexto']),

  // Setas
  k(0x52, 'Seta ↑', ['cima', 'up', '↑']),
  k(0x51, 'Seta ↓', ['baixo', 'down', '↓']),
  k(0x50, 'Seta ←', ['esquerda', 'left', '←']),
  k(0x4F, 'Seta →', ['direita', 'right', '→']),

  // Numérico
  ...[
    [0x54, 'Numérico /'], [0x55, 'Numérico *'], [0x56, 'Numérico -'], [0x57, 'Numérico +'],
    [0x58, 'Numérico Enter'], [0x63, 'Numérico .'], [0x62, 'Numérico 0'],
    [0x59, 'Numérico 1'], [0x5A, 'Numérico 2'], [0x5B, 'Numérico 3'],
    [0x5C, 'Numérico 4'], [0x5D, 'Numérico 5'], [0x5E, 'Numérico 6'],
    [0x5F, 'Numérico 7'], [0x60, 'Numérico 8'], [0x61, 'Numérico 9'],
  ].map(([code, name]) => k(code, name, ['numpad'])),

  // Modificadores (sozinhos — emitem só o byte de modificador enquanto pressionados)
  mod(0x01, 'Ctrl esq.', ['ctrl', 'lctrl']),
  mod(0x02, 'Shift esq.', ['shift', 'lshift']),
  mod(0x04, 'Alt esq.', ['alt', 'lalt']),
  mod(0x08, 'Win esq.', ['gui', 'win', 'cmd', 'super']),
  mod(0x10, 'Ctrl dir.', ['rctrl']),
  mod(0x20, 'Shift dir.', ['rshift']),
  mod(0x40, 'Alt dir. / AltGr', ['altgr', 'ralt']),
  mod(0x80, 'Win dir.', ['rgui', 'rwin']),

  // Mídia & sistema (HID Consumer page)
  c(0xCD, 'Play / Pause', ['play', 'pause', 'pausar']),
  c(0xB5, 'Próxima faixa', ['next', 'avançar']),
  c(0xB6, 'Faixa anterior', ['prev', 'voltar']),
  c(0xB7, 'Parar', ['stop']),
  c(0xE9, 'Volume +', ['volume up', 'aumentar volume']),
  c(0xEA, 'Volume -', ['volume down', 'diminuir volume']),
  c(0xE2, 'Mudo', ['mute', 'silenciar']),
  // Display brightness (HID Consumer page) — separate from RGB brightness.
  c(0x6F, 'Brilho da tela +', ['display brightness up', 'tela mais claro']),
  c(0x70, 'Brilho da tela −', ['display brightness down', 'tela mais escuro']),
  c(0x183, 'Reprodutor de mídia', ['media player']),
  c(0x18A, 'E-mail', ['email']),
  c(0x192, 'Calculadora', ['calc', 'calculator']),
  c(0x196, 'Computador / Arquivos', ['files', 'explorer', 'meu computador']),
  // Browser actions ship in the factory Fn layer as the firmware's macro
  // form (b0=0x02 b2=0x02), not the consumer-page form (b0=0x02 b2=0x00).
  // Empirically confirmed: macro #33 = Browser Search, macro #36 = Browser Back.
  // (The other two — Home/Forward — aren't in the factory image, leaving
  // them out until we can confirm their macro IDs against real hardware.)
  { group: 'Mídia & sistema', name: 'Buscar (navegador)', aliases: ['browser search', 'pesquisar'], bytes: Encoders.macro(0x21) },
  { group: 'Mídia & sistema', name: 'Voltar (navegador)', aliases: ['browser back', 'voltar'], bytes: Encoders.macro(0x24) },
  // Show Desktop / Win+D ships as OEM-class b0=0x00 b1=0x08 b3=0x07.
  { group: 'Mídia & sistema', name: 'Mostrar área de trabalho (Win + D)', aliases: ['show desktop', 'win d', 'win+d', 'mostrar desktop'], bytes: [0x00, 0x08, 0x00, 0x07] },

  // Iluminação / RGB (ações vendor-specific 0x08)
  light(0x00, 0x00, 0x00, 'Ciclar efeito RGB', ['rgb cycle', 'ciclar efeito']),
  light(0x02, 0x00, 0x00, 'Próximo efeito RGB', ['rgb next', 'efeito']),
  light(0x03, 0x01, 0x00, 'Aumentar brilho RGB', ['brightness up']),
  light(0x03, 0x02, 0x00, 'Diminuir brilho RGB', ['brightness down']),
  light(0x04, 0x01, 0x00, 'Acelerar efeito RGB', ['speed up']),
  light(0x04, 0x02, 0x00, 'Desacelerar efeito RGB', ['speed down']),

  // Ações internas do dispositivo (apenas as seguras — destrutivas omitidas de propósito)
  internal(0x01, 'Trava tecla Win', ['gaming mode', 'win lock', 'modo gamer']),
  internal(0x1B, 'Ativar/desativar RGB', ['rgb on off', "rgb toggle"]),
  internal(0x22, 'Mostrar bateria (segurar)', ['bateria']),
  internal(0x24, 'Trocar janela (Alt Tab)', ['alttab']),
  internal(0x29, 'Mostrar rádio ativo (segurar)', ['radio', 'wireless']),

  // Sistema — ações que existem na imagem de fábrica mas o usuário não pode
  // selecionar (`system: true` faz `searchEntries` escondê-las). Servem só
  // para nomear a tecla travada na UI: o layer-tab e a `locked-note` puxam
  // o `name` daqui em vez de inventar texto via algum decoder paralelo.
  // Ver `isLockedAction` — qualquer entry com `system: true` é travada.
  { group: 'Sistema', name: 'Modificador Fn', bytes: [0x0D, 0x00, 0x00, 0x00], system: true },
  { group: 'Sistema', name: 'Redefinir pra fábrica (segurar)', bytes: [0x08, 0x08, 0x00, 0x00], system: true },
  { group: 'Sistema', name: 'Redefinir pra fábrica (init)', bytes: [0x08, 0x07, 0x00, 0x00], system: true },
  { group: 'Sistema', name: 'Slot Bluetooth 1 (modo BT)', bytes: [0x07, 0x00, 0x00, 0x05], system: true },
  { group: 'Sistema', name: 'Slot Bluetooth 2 (modo BT)', bytes: [0x07, 0x00, 0x00, 0x06], system: true },
  { group: 'Sistema', name: 'Slot Bluetooth 3 (modo BT)', bytes: [0x07, 0x00, 0x00, 0x07], system: true },
  { group: 'Sistema', name: 'Re-pareamento 2.4 GHz (modo 2.4G)', bytes: [0x07, 0x00, 0x00, 0x08], system: true },
  { group: 'Sistema', name: 'Flag periódica (experimental)', bytes: [0x07, 0x00, 0x00, 0x10], system: true },
  { group: 'Sistema', name: 'Ação interna não documentada (idx 108)', bytes: [0x07, 0x00, 0x00, 0x28], system: true },
];

// Internal-action sub-codes (b0=0x07) that we deliberately mask as "Nenhum"
// in the UI:
//   0x00 = Reserved no-op
//   0x0A = Set bit 0x39 radio?
//   0x2A = Set XB(0x0BD7)=1
// Anna's call (2026-05-02): these have no useful user-facing behavior and
// the bytes look meaningless, so we hide their identity behind "Nenhum".
// If the user picks "Nenhum" on a key whose factory was one of these, the
// app preserves the original bytes (so it stays a no-op of the documented
// flavor); see the wirePickerItems handler in app.js.
export const MASKED_INTERNAL_NN = new Set([0x00, 0x0A, 0x2A]);
export function isMaskedInternal([b0, b1, b2, b3]) {
  return b0 === 0x07 && b1 === 0 && b2 === 0 && MASKED_INTERNAL_NN.has(b3);
}

/** Encontra a entrada do picker cujos bytes batem com a ação fornecida.
 *
 * Inclui dois fallbacks:
 *  - "legacy" mod-only: `[0x00, mask, 0x00, 0x00]` (factory uses this for
 *    Shift/Ctrl/Alt) is treated as the canonical `[0x01, mask, 0, 0]`.
 *  - reserved-internal mask: `[0x07, 0, 0, NN]` for NN in MASKED_INTERNAL_NN
 *    is shown as "Nenhum" to hide undocumented internal actions from users.
 */
export function pickerEntryFor([b0, b1, b2, b3]) {
  const exact = PICKER_ENTRIES.find(e =>
    e.bytes[0] === b0 && e.bytes[1] === b1 &&
    e.bytes[2] === b2 && e.bytes[3] === b3
  );
  if (exact) return exact;

  // Forma legacy mod-only: 00 MM 00 00 → canonical 01 MM 00 00.
  if (b0 === 0x00 && b2 === 0x00 && b3 === 0x00 && b1 !== 0x00) {
    return PICKER_ENTRIES.find(e =>
      e.bytes[0] === 0x01 && e.bytes[1] === b1 &&
      e.bytes[2] === 0x00 && e.bytes[3] === 0x00
    ) || null;
  }

  // Reserved-internal masked as "Nenhum".
  if (isMaskedInternal([b0, b1, b2, b3])) {
    return PICKER_ENTRIES.find(e => e.name === 'Nenhum') || null;
  }
  return null;
}

/** True se a ação não deve ser editável pelo usuário.
 *  Trava em duas camadas:
 *    1. Qualquer entry com `system: true` (Fn modifier, factory reset, slots BT,
 *       2.4G re-link, etc.) — nome bonito sai do próprio entry.
 *    2. Defesa em profundidade: qualquer `b0=0x07` que não casamos como entry
 *       conhecido nem como mask "Nenhum" — não sabemos o que é, então não
 *       deixamos editar. */
export function isLockedAction(action) {
  const entry = pickerEntryFor(action);
  if (entry?.system) return true;
  if (action[0] === 0x07 && !entry) return true;
  return false;
}

/** Filtra as entradas pela query. Retorna o array preservando a ordem original.
 *  Entradas marcadas `system: true` ficam sempre fora do picker do usuário. */
export function searchEntries(query) {
  const q = (query || '').trim().toLowerCase();
  const visible = PICKER_ENTRIES.filter(e => !e.system);
  if (!q) return visible;
  return visible.filter(e => {
    if (e.name.toLowerCase().includes(q)) return true;
    return (e.aliases || []).some(a => a.toLowerCase().includes(q));
  });
}
