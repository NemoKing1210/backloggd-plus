/** Shared list of committed install artifacts produced by the build. */

/** Readable bundle published to Greasy Fork / ScriptCat and GitHub raw. */
export const READABLE_ARTIFACT = 'backloggd-plus.user.js';

/** Minified mirror for local installs; never published to Greasy Fork. */
export const MINIFIED_ARTIFACT = 'backloggd-plus.user.min.js';

/** Metadata-only mirror emitted once by the readable build. */
export const META_ARTIFACT = 'backloggd-plus.meta.js';

/** Both full userscripts (everything except the metadata mirror). */
export const INSTALL_ARTIFACTS = Object.freeze([
  READABLE_ARTIFACT,
  MINIFIED_ARTIFACT,
]);

export const ARTIFACT_FILES = Object.freeze([
  ...INSTALL_ARTIFACTS,
  META_ARTIFACT,
]);
