export type ActiveRole = 'Customer' | 'Merchant' | 'Driver' | 'Admin';
export type PortalTone = 'customer' | 'merchant' | 'driver' | 'admin';
export type PortalSubdomain = 'app' | 'store' | 'fleet' | 'admin';

export interface RoleMeta {
  label: string;
  portalLabel: string;
  tone: PortalTone;
  subdomain: PortalSubdomain;
}

export const ROLE_META: Record<ActiveRole, RoleMeta> = {
  Customer: {
    label: 'ลูกค้า',
    portalLabel: 'Customer Portal',
    tone: 'customer',
    subdomain: 'app',
  },
  Merchant: {
    label: 'ร้านค้า',
    portalLabel: 'Store Portal',
    tone: 'merchant',
    subdomain: 'store',
  },
  Driver: {
    label: 'คนขับ',
    portalLabel: 'Fleet Portal',
    tone: 'driver',
    subdomain: 'fleet',
  },
  Admin: {
    label: 'ผู้ดูแลระบบ',
    portalLabel: 'Admin Control Center',
    tone: 'admin',
    subdomain: 'admin',
  },
};

export const SUBDOMAIN_PORTAL_LABEL: Record<string, string> = {
  app: 'Customer Portal (ลูกค้า)',
  store: 'Store Portal (ร้านค้า)',
  fleet: 'Fleet Portal (คนขับ)',
  admin: 'Admin Control Center (ผู้ดูแลระบบ)',
};

export function parseActiveRole(raw: string | null | undefined): ActiveRole | null {
  if (raw === 'Customer' || raw === 'Merchant' || raw === 'Driver' || raw === 'Admin') {
    return raw;
  }
  return null;
}

export function getInitialBaseDomain(): string {
  return process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost:3000';
}

export function deriveBaseDomain(): string {
  if (typeof window === 'undefined') {
    return getInitialBaseDomain();
  }
  const host = window.location.host;
  if (host.includes('localhost')) {
    return host.replace(/^(app|store|fleet|admin)\./, '');
  }
  if (window.location.hostname.endsWith('.vercel.app')) {
    return getInitialBaseDomain();
  }
  const parts = window.location.hostname.split('.');
  if (parts.length >= 2) {
    const derived = parts.slice(-2).join('.');
    const port = window.location.port ? `:${window.location.port}` : '';
    return `${derived}${port}`;
  }
  return getInitialBaseDomain();
}

export function getRoleDashboardHref(role: ActiveRole, baseDomain: string): string {
  if (role === 'Merchant') return `//store.${baseDomain}/`;
  if (role === 'Driver') return `//fleet.${baseDomain}/`;
  if (role === 'Admin') return `//${baseDomain}/admin`;
  return `//app.${baseDomain}/`;
}

export function getPortalUrl(
  subdomain: 'app' | 'store' | 'fleet',
  path: string,
  baseDomain: string,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `//${subdomain}.${baseDomain}${normalizedPath}`;
}

export function getAbsolutePortalUrl(
  subdomain: 'app' | 'store' | 'fleet',
  path: string,
  baseDomain: string,
): string {
  const proto = baseDomain.includes('localhost') ? 'http' : 'https';
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${proto}://${subdomain}.${baseDomain}${normalizedPath}`;
}
