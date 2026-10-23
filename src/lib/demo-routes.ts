/**
 * [INPUT]: Router pathname, including supported legacy Demo links.
 * [OUTPUT]: isDemoPath, shared by provider isolation and unsaved-content guards.
 * [POS]: Demo/account mode classification; the pre-React bootstrap mirrors this boundary.
 * [PROTOCOL]: Update the lib map and index.html if this route boundary changes.
 */
export function isDemoPath(path: string) {
  return path === '/demo' || path.startsWith('/demo/') || path === '/record/demo' || path === '/analytics/demo'
}
