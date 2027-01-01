import { isIP } from 'node:net';

export function siteUrl(value) {
  if (!value?.trim()) return undefined;
  const url = URL.parse(value.trim());
  if (!url || url.protocol !== 'https:' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash || url.port ||
      !url.hostname.includes('.') || isIP(url.hostname) || /\.(?:local|localhost)?$/.test(url.hostname)) {
    throw new Error('SITE_URL must be the final public HTTPS origin: a domain name without a trailing dot, port, path, query or fragment.');
  }
  return url.href;
}
