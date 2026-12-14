/**
 * Geometry of the docked settings rail. Pure and dependency-free so it can be
 * unit-tested without a DOM. The rail always docks: the page is pushed aside
 * by the rail width plus a gap and is never covered, except below DOCK_FULL,
 * where the rail takes the whole window because a phone has no page room.
 */

/** Narrowest usable rail. */
export const DOCK_MIN = 360;
/** Widest rail. */
export const DOCK_MAX = 760;
/** Width used before the user has dragged the rail. */
export const DOCK_DEFAULT = 720;
/** Below this width the tab labels drop and the rail shows icons only. */
export const DOCK_COMPACT = 460;
/** Free strip kept between the page and the rail. */
export const DOCK_GAP = 16;
/** Page width the rail must leave free on a desktop viewport. */
export const DOCK_PAGE_MIN = 760;
/** Below this window width the rail fills the window instead of docking. */
export const DOCK_FULL = 760;

/**
 * Keep the rail within its bounds, inside the window, and off the page.
 * A missing or invalid width falls back to DOCK_DEFAULT.
 */
export function clampDockWidth(width, viewport) {
  const windowWidth = Number(viewport) > 0 ? Number(viewport) : 1920;
  const max = Math.max(
    DOCK_MIN,
    Math.min(
      DOCK_MAX,
      Math.round(windowWidth * 0.6),
      Math.max(DOCK_MIN, windowWidth - DOCK_PAGE_MIN - DOCK_GAP)
    )
  );
  const value =
    width === null || width === undefined || width === '' ? NaN : Number(width);
  const wanted = Number.isFinite(value) ? value : DOCK_DEFAULT;
  return Math.round(Math.min(max, Math.max(DOCK_MIN, wanted)));
}

/**
 * How far the page is pushed: the rail width plus the gap, capped at the
 * viewport. A full-mode rail pushes nothing because it already owns the window.
 */
export function dockOffset(width, viewport) {
  const windowWidth = Number(viewport) > 0 ? Number(viewport) : 0;
  if (windowWidth > 0 && windowWidth < DOCK_FULL) return 0;
  const offset = (Number(width) || 0) + DOCK_GAP;
  return windowWidth > 0 ? Math.min(offset, windowWidth) : offset;
}

/** True when the window is too narrow to keep a page beside the rail. */
export function isFullDock(viewport) {
  return Number(viewport) > 0 && Number(viewport) < DOCK_FULL;
}
