# Phantom Editor

Streamlined consumer-friendly keymap editor for the SuperFrame Phantom.
Two layers (Base / Fn), single-key edit panel, dirty tracking, save
writes both layers in one click.

## Run

```sh
# from this directory
python3 -m http.server 8080
# open http://localhost:8080/ in Chrome / Edge
```

Same WebHID requirements as `../webhid/`: Chromium-only, secure context
(localhost is fine), keyboard slide on **wired** position. On Linux you
need a udev rule for rw on the hidraw node — see `../webhid/README.md`
"Linux: NotAllowedError" for the recipe.

The keyboard's WIN/iOS slide must be on **WIN** for edits to surface.
The four protocol-writable flash sectors are the WIN keymap; iOS sectors
are factory-fixed and not addressable from any external host protocol.

## Flow

1. Page loads → tries to autoconnect to a previously-permitted device.
2. Click **Connect** if the picker is needed.
3. The two layers are pre-filled with factory defaults bundled into
   `../webhid/keymap-defaults.js`. (We don't have a real flash readback
   yet — see `../firmware-c/docs/open-questions.md` #2.)
4. Click any key → right panel shows that key's Base + Fn mappings with
   a searchable picker for each.
5. **Save** writes both layers (one SET_REPORT per dirty layer) and
   accepts the new state as the baseline.
6. **Reset to factory** discards the working state back to bundled
   factory defaults.

## What's hidden vs what's editable

- **Hidden:** raw 4-byte action editing, slot tabs, dry run, readback,
  permissions, transport mode. The cursed-Fn-key subset of firmware
  indices (system actions: Fn modifier, factory-reset triggers,
  unexposed internal sub-codes) is shown but not editable — those keys
  are dimmed with an explanation in the right panel.
- **Editable:** plain HID keys (letters, numbers, F-keys, navigation,
  numpad, arrows), modifiers (held-alone), media & system controls,
  RGB / brightness controls, a few safe device actions (Win-lock,
  battery-show, etc.).

## File layout

```
phantom-editor/
├── index.html            UI shell
├── app.js                main UI logic (entry point)
├── style.css             clean dark theme
├── app.js                entry point — DOM wiring + init
├── state.js              shared editor state + dirty tracking
├── render-keyboard.js    SVG keyboard render
├── render-editor.js      right-pane layer tabs + picker
├── device-io.js          WebHID connect / save / reset
├── dom-utils.js          $, svgEl, escapeHtml, setStatus
├── keyboard-layout.js    98-cap ABNT2 layout (firmware idx + label per cap)
├── key-picker.js         consumer-friendly picker entries + search (incl. encoders)
├── protocol.js           SET_REPORT 9 keymap-write protocol (incl. payload pack)
├── keymap-defaults.js    bundled factory keymap data
└── README.md             this file
```

The technical `../webhid/` editor is still around for when you need raw
4-byte editing, transport-mode tweaking, or live readback debugging.
