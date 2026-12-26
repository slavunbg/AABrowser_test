import {
  DEFAULT_GLOBAL_SCALE_PERCENT,
  MAX_GLOBAL_SCALE_PERCENT,
  MAX_OPEN_TABS,
  MAX_START_PAGE_SITES,
  MIN_GLOBAL_SCALE_PERCENT,
} from '../constants';
import {
  AppThemeMode,
  BookmarkEntry,
  DEFAULT_BOOKMARK_ENTRIES,
  QuickActionButtonPosition,
  TabSessionEntry,
  UserAgentProfile,
} from '../types';
import { displayTitleForUrl, formatNavigableUrl, isHttpOrHttps } from '../utils/url';

const STORAGE_KEYS = {
  themeMode: 'aab_theme_mode',
  globalScalePercent: 'aab_global_scale_percent',
  homePageUrl: 'aab_home_page_url',
  restoreTabsOnLaunch: 'aab_restore_tabs_on_launch',
  resumeLastPageOnLaunch: 'aab_resume_last_page_on_launch',
  lastUrl: 'aab_last_url',
  tabSession: 'aab_tab_session',
  activeTabIndex: 'aab_active_tab_index',
  desktopMode: 'aab_desktop_mode',
  fullscreenMode: 'aab_fullscreen_mode',
  fabAlwaysVisible: 'aab_fab_always_visible',
  fabPosition: 'aab_fab_position',
  userAgentProfile: 'aab_user_agent_profile',
  customUserAgent: 'aab_custom_user_agent',
  drmL3Enforcer: 'aab_drm_l3_enforcer',
  bookmarks: 'aab_bookmarks',
  startPageSlots: 'aab_start_page_slots',
  startPageBg: 'aab_start_page_bg',
  allowedCleartextHosts: 'aab_allowed_cleartext_hosts',
  allowedLocationHosts: 'aab_allowed_location_hosts',
  allowedMicrophoneHosts: 'aab_allowed_microphone_hosts',
  defaultsV2Migrated: 'aab_defaults_v2_migrated',
} as const;

const REMOVED_DEFAULT_HOSTS = new Set([
  'duckduckgo.com',
  'keepandroidopen.org',
  'kododake.com',
]);

function isRemovedDefaultUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'kododake.com') {
      return parsed.pathname.toLowerCase().startsWith('/game');
    }
    return REMOVED_DEFAULT_HOSTS.has(host);
  } catch {
    return false;
  }
}

export interface PreferencesState {
  themeMode: AppThemeMode;
  globalScalePercent: number;
  homePageUrl: string | null;
  restoreTabsOnLaunch: boolean;
  resumeLastPageOnLaunch: boolean;
  lastUrl: string | null;
  desktopMode: boolean;
  fullscreenMode: boolean;
  fabAlwaysVisible: boolean;
  fabPosition: QuickActionButtonPosition;
  userAgentProfile: UserAgentProfile;
  customUserAgent: string;
  drmL3Enforcer: boolean;
  bookmarks: BookmarkEntry[];
  startPageSlots: (string | null)[];
  startPageBg: string | null;
  allowedCleartextHosts: string[];
  allowedLocationHosts: string[];
  allowedMicrophoneHosts: string[];
}

function readString(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeString(key: string, value: string | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function readBoolean(key: string, fallback: boolean): boolean {
  const raw = readString(key);
  if (raw === null) return fallback;
  return raw === 'true';
}

function readJson<T>(key: string, fallback: T): T {
  const raw = readString(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function sanitizeScalePercent(percent: number): number {
  return Math.max(
    MIN_GLOBAL_SCALE_PERCENT,
    Math.min(MAX_GLOBAL_SCALE_PERCENT, Math.round(percent))
  );
}

function defaultStartPageSlots(): (string | null)[] {
  return Array.from({ length: MAX_START_PAGE_SITES }, (_, idx) => {
    const entry = DEFAULT_BOOKMARK_ENTRIES[idx];
    return entry ? entry.url : null;
  });
}

export function loadPreferences(): PreferencesState {
  const rawTheme = readString(STORAGE_KEYS.themeMode);
  const themeMode = Object.values(AppThemeMode).includes(rawTheme as AppThemeMode)
    ? (rawTheme as AppThemeMode)
    : AppThemeMode.AUTO;

  const rawScale = parseInt(readString(STORAGE_KEYS.globalScalePercent) ?? '', 10);
  const globalScalePercent = Number.isNaN(rawScale)
    ? DEFAULT_GLOBAL_SCALE_PERCENT
    : sanitizeScalePercent(rawScale);

  const rawHome = readString(STORAGE_KEYS.homePageUrl)?.trim() ?? '';
  const homePageUrl = rawHome && isHttpOrHttps(rawHome) ? rawHome : null;

  const rawLastUrl = readString(STORAGE_KEYS.lastUrl)?.trim() ?? '';
  const lastUrl = rawLastUrl && isHttpOrHttps(rawLastUrl) ? rawLastUrl : null;

  const rawFabPos = readString(STORAGE_KEYS.fabPosition);
  const fabPosition = Object.values(QuickActionButtonPosition).includes(
    rawFabPos as QuickActionButtonPosition
  )
    ? (rawFabPos as QuickActionButtonPosition)
    : QuickActionButtonPosition.BOTTOM_LEFT;

  const rawUa = readString(STORAGE_KEYS.userAgentProfile);
  const userAgentProfile = Object.values(UserAgentProfile).includes(rawUa as UserAgentProfile)
    ? (rawUa as UserAgentProfile)
    : UserAgentProfile.ANDROID_CHROME;

  const storedBookmarks = readJson<BookmarkEntry[] | null>(STORAGE_KEYS.bookmarks, null);
  let bookmarks =
    storedBookmarks && Array.isArray(storedBookmarks) && storedBookmarks.length > 0
      ? storedBookmarks
          .filter((b) => b && typeof b.url === 'string' && b.url.trim().length > 0)
          .map((b) => ({
            url: b.url.trim(),
            title: b.title?.trim() || displayTitleForUrl(b.url),
          }))
      : [...DEFAULT_BOOKMARK_ENTRIES];

  const storedSlots = readJson<(string | null)[] | null>(STORAGE_KEYS.startPageSlots, null);
  let startPageSlots = Array.from({ length: MAX_START_PAGE_SITES }, (_, idx) => {
    if (!storedSlots || !Array.isArray(storedSlots)) {
      return defaultStartPageSlots()[idx] ?? null;
    }
    const val = storedSlots[idx];
    if (typeof val === 'string' && val.trim() && isHttpOrHttps(val)) {
      return val.trim();
    }
    return null;
  });

  if (readString(STORAGE_KEYS.defaultsV2Migrated) !== 'true') {
    bookmarks = bookmarks.filter((b) => !isRemovedDefaultUrl(b.url));
    startPageSlots = startPageSlots.map((slot) =>
      slot && isRemovedDefaultUrl(slot) ? null : slot
    );
    writeString(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    writeString(STORAGE_KEYS.startPageSlots, JSON.stringify(startPageSlots));
    writeString(STORAGE_KEYS.defaultsV2Migrated, 'true');
  }

  return {
    themeMode,
    globalScalePercent,
    homePageUrl,
    restoreTabsOnLaunch: readBoolean(STORAGE_KEYS.restoreTabsOnLaunch, true),
    resumeLastPageOnLaunch: readBoolean(STORAGE_KEYS.resumeLastPageOnLaunch, false),
    lastUrl,
    desktopMode: readBoolean(STORAGE_KEYS.desktopMode, false),
    fullscreenMode: readBoolean(STORAGE_KEYS.fullscreenMode, false),
    fabAlwaysVisible: readBoolean(STORAGE_KEYS.fabAlwaysVisible, true),
    fabPosition,
    userAgentProfile,
    customUserAgent: readString(STORAGE_KEYS.customUserAgent) ?? '',
    drmL3Enforcer: readBoolean(STORAGE_KEYS.drmL3Enforcer, true),
    bookmarks,
    startPageSlots,
    startPageBg: readString(STORAGE_KEYS.startPageBg),
    allowedCleartextHosts: readJson<string[]>(STORAGE_KEYS.allowedCleartextHosts, []),
    allowedLocationHosts: readJson<string[]>(STORAGE_KEYS.allowedLocationHosts, []),
    allowedMicrophoneHosts: readJson<string[]>(STORAGE_KEYS.allowedMicrophoneHosts, []),
  };
}

export function savePreference<K extends keyof PreferencesState>(
  key: K,
  value: PreferencesState[K]
): void {
  switch (key) {
    case 'themeMode':
      writeString(STORAGE_KEYS.themeMode, value as string);
      break;
    case 'globalScalePercent':
      writeString(STORAGE_KEYS.globalScalePercent, String(sanitizeScalePercent(value as number)));
      break;
    case 'homePageUrl': {
      const raw = (value as string | null)?.trim() ?? '';
      const formatted = raw ? formatNavigableUrl(raw) : '';
      writeString(
        STORAGE_KEYS.homePageUrl,
        formatted && isHttpOrHttps(formatted) ? formatted : null
      );
      break;
    }
    case 'restoreTabsOnLaunch':
      writeString(STORAGE_KEYS.restoreTabsOnLaunch, String(value));
      break;
    case 'resumeLastPageOnLaunch':
      writeString(STORAGE_KEYS.resumeLastPageOnLaunch, String(value));
      break;
    case 'lastUrl':
      writeString(STORAGE_KEYS.lastUrl, value as string | null);
      break;
    case 'desktopMode':
      writeString(STORAGE_KEYS.desktopMode, String(value));
      break;
    case 'fullscreenMode':
      writeString(STORAGE_KEYS.fullscreenMode, String(value));
      break;
    case 'fabAlwaysVisible':
      writeString(STORAGE_KEYS.fabAlwaysVisible, String(value));
      break;
    case 'fabPosition':
      writeString(STORAGE_KEYS.fabPosition, value as string);
      break;
    case 'userAgentProfile':
      writeString(STORAGE_KEYS.userAgentProfile, value as string);
      break;
    case 'customUserAgent':
      writeString(STORAGE_KEYS.customUserAgent, value as string);
      break;
    case 'drmL3Enforcer':
      writeString(STORAGE_KEYS.drmL3Enforcer, String(value));
      break;
    case 'bookmarks':
      writeString(STORAGE_KEYS.bookmarks, JSON.stringify(value));
      break;
    case 'startPageSlots':
      writeString(STORAGE_KEYS.startPageSlots, JSON.stringify(value));
      break;
    case 'startPageBg':
      writeString(STORAGE_KEYS.startPageBg, value as string | null);
      break;
    case 'allowedCleartextHosts':
      writeString(STORAGE_KEYS.allowedCleartextHosts, JSON.stringify(value));
      break;
    case 'allowedLocationHosts':
      writeString(STORAGE_KEYS.allowedLocationHosts, JSON.stringify(value));
      break;
    case 'allowedMicrophoneHosts':
      writeString(STORAGE_KEYS.allowedMicrophoneHosts, JSON.stringify(value));
      break;
  }
}

export function loadSavedTabSession(): { tabs: TabSessionEntry[]; activeIndex: number } {
  const tabs = readJson<TabSessionEntry[]>(STORAGE_KEYS.tabSession, []);
  const valid = Array.isArray(tabs)
    ? tabs
        .slice(0, MAX_OPEN_TABS)
        .filter((t) => t && (t.url === null || t.url === '' || isHttpOrHttps(t.url)))
        .map((t) => ({
          url: t.url && t.url.trim() ? t.url.trim() : null,
          title: t.title && t.title.trim() ? t.title.trim() : null,
        }))
    : [];
  const rawIndex = parseInt(readString(STORAGE_KEYS.activeTabIndex) ?? '0', 10);
  const activeIndex =
    valid.length === 0 ? 0 : Math.max(0, Math.min(valid.length - 1, Number.isNaN(rawIndex) ? 0 : rawIndex));
  return { tabs: valid, activeIndex };
}

export function persistTabSession(tabs: TabSessionEntry[], activeIndex: number): void {
  const normalized = tabs.slice(0, MAX_OPEN_TABS).map((t) => ({
    url: t.url && isHttpOrHttps(t.url) ? t.url.trim() : null,
    title: t.title?.trim() || null,
  }));
  const clampedIndex =
    normalized.length === 0 ? 0 : Math.max(0, Math.min(normalized.length - 1, activeIndex));
  writeString(STORAGE_KEYS.tabSession, JSON.stringify(normalized));
  writeString(STORAGE_KEYS.activeTabIndex, String(clampedIndex));
}

export function clearSiteDataStorage(): void {
  writeString(STORAGE_KEYS.tabSession, null);
  writeString(STORAGE_KEYS.activeTabIndex, null);
  writeString(STORAGE_KEYS.lastUrl, null);
}
