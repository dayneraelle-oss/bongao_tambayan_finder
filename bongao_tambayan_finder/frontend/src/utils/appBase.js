// The SPA is hosted at the site root on static hosts (e.g. Vercel) and under
// /app when served by Flask. Detect which one at runtime so links and the
// router work in both deployments with a single build.
export function getAppBase() {
  if (typeof window === 'undefined') return '';
  const path = window.location.pathname;
  return path === '/app' || path.startsWith('/app/') ? '/app' : '';
}

export function appPath(path) {
  const base = getAppBase();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalized}`;
}
