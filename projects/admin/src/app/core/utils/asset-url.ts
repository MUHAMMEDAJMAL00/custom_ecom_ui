import { environment } from '../../../environments/environment';

/** Uploaded files are stored as API-relative paths (/uploads/...). */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^(https?:|data:)/i.test(url)) return url;
  const host = environment.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
  return `${host}${url.startsWith('/') ? '' : '/'}${url}`;
}
