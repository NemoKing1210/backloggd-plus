/**
 * Inline SVG icons for the docked settings rail. Stroke-based, 24×24 grid,
 * `currentColor`, decorative (`aria-hidden`) — labels carry the meaning.
 */

const PATHS = {
  general:
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="7" cy="17" r="2.2"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  profile:
    '<circle cx="12" cy="8" r="3.4"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  game:
    '<path d="M7.5 8h9a4.5 4.5 0 0 1 4.4 5.4l-.6 3.1a2.6 2.6 0 0 1-4.5 1.2L14.2 16H9.8l-1.6 1.7a2.6 2.6 0 0 1-4.5-1.2l-.6-3.1A4.5 4.5 0 0 1 7.5 8Z"/><path d="M7 11.5v3M5.5 13h3M16.5 12.2h.01M18.2 14h.01"/>',
  cards:
    '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  translate:
    '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.2 2.2 3.3 5 3.3 8S14.2 17.8 12 20c-2.2-2.2-3.3-5-3.3-8S9.8 6.2 12 4Z"/>',
  cache:
    '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  debug:
    '<rect x="8" y="8" width="8" height="10" rx="3"/><path d="M9.5 8V6a2.5 2.5 0 0 1 5 0v2M4.5 11H8M16 11h3.5M5 17h3M16 17h3M6 7l2 1.5M18 7l-2 1.5"/>',
  about:
    '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>',
  search:
    '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  reset:
    '<path d="M4 10a8 8 0 1 1 2.3 7.1"/><path d="M4 4v6h6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
};

/** Markup string for template literals. */
export function iconMarkup(name, size = 20) {
  const body = PATHS[name] || PATHS.general;
  return `<svg class="blp-settings-icon" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/** Detached SVG element for DOM APIs. */
export function iconNode(name, size = 20) {
  const wrap = document.createElement('span');
  wrap.innerHTML = iconMarkup(name, size);
  return wrap.firstElementChild;
}
