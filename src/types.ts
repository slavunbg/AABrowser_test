export enum AppThemeMode {
  AUTO = 'auto',
  LIGHT = 'light',
  DARK = 'dark',
}

export enum QuickActionButtonPosition {
  BOTTOM_LEFT = 'bottom_left',
  BOTTOM_RIGHT = 'bottom_right',
  TOP_LEFT = 'top_left',
  TOP_RIGHT = 'top_right',
}

export enum UserAgentProfile {
  ANDROID_CHROME = 'android_chrome',
  SAFARI = 'safari',
  FIREFOX = 'firefox',
  EDGE = 'edge',
  SAMSUNG_INTERNET = 'samsung_internet',
  CUSTOM = 'custom',
}

export interface BookmarkEntry {
  url: string;
  title: string;
}

export interface TabSessionEntry {
  url: string | null;
  title: string | null;
}

export interface BrowserTab {
  id: string;
  url: string | null; // null represents the Start Page
  title: string;
  history: (string | null)[];
  historyIndex: number;
  isLoading: boolean;
  iframeKey: number;
}

export type ActiveSheet =
  | 'none'
  | 'menu'
  | 'bookmarks'
  | 'tabs'
  | 'qr'
  | 'settings';

export interface UserAgentOption {
  profile: UserAgentProfile;
  title: string;
  subtitle: string;
}

export const USER_AGENT_OPTIONS: UserAgentOption[] = [
  {
    profile: UserAgentProfile.ANDROID_CHROME,
    title: 'Chrome (default)',
    subtitle: 'Mobile: Android Chrome. Desktop mode uses Windows Chrome UA.',
  },
  {
    profile: UserAgentProfile.SAFARI,
    title: 'Safari (iOS/macOS)',
    subtitle: 'Use Safari-like identity for Apple-optimized pages.',
  },
  {
    profile: UserAgentProfile.FIREFOX,
    title: 'Firefox',
    subtitle: 'Mobile: Firefox Android. Desktop: Firefox Windows.',
  },
  {
    profile: UserAgentProfile.EDGE,
    title: 'Microsoft Edge',
    subtitle: 'Mobile/Desktop: Edge Chromium-based.',
  },
  {
    profile: UserAgentProfile.SAMSUNG_INTERNET,
    title: 'Samsung Internet',
    subtitle: 'Mobile: Samsung Internet. Desktop uses Windows Chrome UA.',
  },
  {
    profile: UserAgentProfile.CUSTOM,
    title: 'Custom',
    subtitle:
      'Enter your own user agent string. Desktop mode only changes the page layout.',
  },
];

export const DEFAULT_BOOKMARK_ENTRIES: BookmarkEntry[] = [
  { url: 'https://www.google.com', title: 'Google' },
  { url: 'https://youtube.com', title: 'YouTube' },
];
