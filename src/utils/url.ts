import { DEFAULT_URL, SEARCH_TEMPLATE } from '../constants';

export function isHttpOrHttps(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://');
}

export function toSearchUrl(query: string): string {
  return `${SEARCH_TEMPLATE}${encodeURIComponent(query)}`;
}

export function formatNavigableUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (isHttpOrHttps(trimmed)) return trimmed;
  if (trimmed.includes(' ') || !trimmed.includes('.')) {
    return toSearchUrl(trimmed);
  }
  const candidate = `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.hostname && parsed.hostname.includes('.')) {
      return candidate;
    }
    return toSearchUrl(trimmed);
  } catch {
    return toSearchUrl(trimmed);
  }
}

export function defaultUrl(): string {
  return DEFAULT_URL;
}

export function extractHost(url: string | null): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function displayTitleForUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (!host) return url;
    const base = host.split('.')[0] ?? host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return url;
  }
}

export function normalizeUrlForMatch(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

export function isSecureUrl(url: string | null): boolean {
  if (!url) return true;
  return url.trim().toLowerCase().startsWith('https://');
}

export function getSpecialScheme(raw: string): 'tel' | 'mailto' | 'intent' | null {
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith('tel:')) return 'tel';
  if (lower.startsWith('mailto:')) return 'mailto';
  if (lower.startsWith('intent:')) return 'intent';
  return null;
}

export function buildUserAgentString(
  profile: string,
  customUa: string,
  desktop: boolean
): string {
  const chromeVer = '154.0.0.0';
  const firefoxVer = '155.0';
  const samsungVer = '28.0';
  const samsungChromeVer = '130.0.0.0';

  const mobileChrome = `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Mobile Safari/537.36`;
  const winChrome = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36`;

  switch (profile) {
    case 'safari':
      return desktop
        ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
        : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    case 'firefox':
      return desktop
        ? `Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:${firefoxVer}) Gecko/20100101 Firefox/${firefoxVer}`
        : `Mozilla/5.0 (Android 10; Mobile; rv:${firefoxVer}) Gecko/${firefoxVer} Firefox/${firefoxVer}`;
    case 'edge':
      return desktop
        ? `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Safari/537.36 Edg/${chromeVer}`
        : `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVer} Mobile Safari/537.36 EdgA/${chromeVer}`;
    case 'samsung_internet':
      return desktop
        ? winChrome
        : `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/${samsungVer} Chrome/${samsungChromeVer} Mobile Safari/537.36`;
    case 'custom':
      return customUa.trim() || (desktop ? winChrome : mobileChrome);
    default:
      return desktop ? winChrome : mobileChrome;
  }
}
