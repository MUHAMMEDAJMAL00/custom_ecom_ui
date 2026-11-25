// MySkin admin screens link to top-level paths (/dashboard, /customers, ...). In the
// platform they live under /t/:slug, so links and navigations go through shopUrl().

const TENANT_SLUG_KEY = 'tenant.active_slug';

/** '/customers' → '/t/<slug>/customers' for the tenant currently signed in. */
export function shopUrl(path: string): string {
  const slug = localStorage.getItem(TENANT_SLUG_KEY) || '';
  return `/t/${slug}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** The signed-in shop's primary domain, saved with its session (null when unknown). */
function sessionDomain(): string | null {
  try {
    const session = JSON.parse(localStorage.getItem('tenant.session') || 'null');
    return session?.tenant?.primary_domain || null;
  } catch {
    return null;
  }
}

/**
 * Storefront URL of the signed-in tenant. Production: the shop's real primary domain
 * (Domains screen), falling back to <slug>.<rootDomain>. Locally: ?tenant=<slug>.
 */
export function storefrontLink(base: string, path = '', production = false, rootDomain = ''): string {
  const slug = localStorage.getItem(TENANT_SLUG_KEY) || '';
  const clean = path.replace(/^\/+/, '');
  if (production || !base) return `https://${sessionDomain() || `${slug}.${rootDomain}`}/${clean}`;
  const [pathOnly, hash] = clean.split('#');
  return `${base}/${pathOnly}?tenant=${encodeURIComponent(slug)}${hash ? '#' + hash : ''}`;
}
