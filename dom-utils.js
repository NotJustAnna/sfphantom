// Tiny DOM/SVG helpers shared by the render modules.

export const $ = sel => document.querySelector(sel);

// SVG element factory. SVG is rendered in keyboard-units (the <svg> has
// viewBox="0 0 19.5 6.5"), so all coords passed into here are in
// keyboard-units too.
export const SVG_NS = 'http://www.w3.org/2000/svg';
export const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null) el.setAttribute(k, v);
  }
  return el;
};

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

export function setStatus(text, stateName = 'info') {
  const el = $('#status');
  el.textContent = text;
  el.dataset.state = stateName;
}
