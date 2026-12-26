import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Home,
  Lock,
  LockOpen,
  Menu,
  RotateCw,
} from 'lucide-react';
import {
  MAX_OPEN_TABS,
  MAX_START_PAGE_SITES,
  MENU_BUTTON_AUTO_HIDE_DELAY_MS,
} from './constants';
import { BookmarkManagerSheet } from './components/BookmarkManagerSheet';
import { BrowserMenuSheet } from './components/BrowserMenuSheet';
import {
  CleartextWarningDialog,
  StartPageSlotPickerDialog,
} from './components/Dialogs';
import { QrCodeShareSheet } from './components/QrCodeShareSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { StartPage } from './components/StartPage';
import { TabManagerSheet } from './components/TabManagerSheet';
import {
  ActiveSheet,
  AppThemeMode,
  BookmarkEntry,
  BrowserTab,
  QuickActionButtonPosition,
} from './types';
import {
  clearSiteDataStorage,
  loadPreferences,
  loadSavedTabSession,
  persistTabSession,
  PreferencesState,
  savePreference,
} from './utils/preferences';
import {
  displayTitleForUrl,
  extractHost,
  formatNavigableUrl,
  getSpecialScheme,
  isHttpOrHttps,
  isSecureUrl,
  normalizeUrlForMatch,
} from './utils/url';

let tabCounter = 1;
function createTab(url: string | null = null, title?: string | null): BrowserTab {
  return {
    id: `tab_${Date.now()}_${tabCounter++}`,
    url,
    title: url ? title?.trim() || displayTitleForUrl(url) : 'Start Page',
    history: [url],
    historyIndex: 0,
    isLoading: Boolean(url),
    iframeKey: 0,
  };
}

function initializeTabs(prefs: PreferencesState): { tabs: BrowserTab[]; activeTabId: string } {
  if (prefs.homePageUrl) {
    const home = createTab(prefs.homePageUrl);
    return { tabs: [home], activeTabId: home.id };
  }

  if (prefs.restoreTabsOnLaunch) {
    const saved = loadSavedTabSession();
    if (saved.tabs.length > 0) {
      const restored = saved.tabs.map((t) => createTab(t.url, t.title));
      const active = restored[saved.activeIndex] ?? restored[0];
      return { tabs: restored, activeTabId: active.id };
    }
  }

  if (prefs.resumeLastPageOnLaunch && prefs.lastUrl) {
    const last = createTab(prefs.lastUrl);
    return { tabs: [last], activeTabId: last.id };
  }

  const start = createTab(null);
  return { tabs: [start], activeTabId: start.id };
}

export function App() {
  const [prefs, setPrefs] = useState<PreferencesState>(() => loadPreferences());
  const [tabsState, setTabsState] = useState<{ tabs: BrowserTab[]; activeTabId: string }>(() =>
    initializeTabs(loadPreferences())
  );
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>('none');
  const [photoOnly, setPhotoOnly] = useState(false);
  const [fabVisible, setFabVisible] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingCleartextUrl, setPendingCleartextUrl] = useState<string | null>(null);
  const [slotPickerState, setSlotPickerState] = useState<{
    isOpen: boolean;
    bookmarkUrl: string | null;
    slotIndex: number | null;
  }>({ isOpen: false, bookmarkUrl: null, slotIndex: null });

  const hideFabTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const preserveSavedSessionRef = useRef<boolean>(Boolean(prefs.homePageUrl));
  const initialTabsRef = useRef<BrowserTab[]>(tabsState.tabs);

  const tabs = tabsState.tabs;
  const activeTabId = tabsState.activeTabId;
  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const updatePref = useCallback(
    <K extends keyof PreferencesState>(key: K, value: PreferencesState[K]) => {
      savePreference(key, value);
      setPrefs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Sync theme mode to <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        prefs.themeMode === AppThemeMode.DARK ||
        (prefs.themeMode === AppThemeMode.AUTO && systemDark);
      root.classList.toggle('dark', shouldBeDark);
    };
    apply();
    if (prefs.themeMode === AppThemeMode.AUTO) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [prefs.themeMode]);

  // Persist tab session whenever tabs or active tab changes (unless a home-page launch override is preserving the previous session)
  useEffect(() => {
    if (preserveSavedSessionRef.current && tabs === initialTabsRef.current) {
      return;
    }
    preserveSavedSessionRef.current = false;
    const idx = tabs.findIndex((t) => t.id === activeTabId);
    persistTabSession(
      tabs.map((t) => ({ url: t.url, title: t.url ? t.title : null })),
      idx >= 0 ? idx : 0
    );
  }, [tabs, activeTabId]);

  // Sync fullscreen mode with document fullscreen API when toggled
  const handleFullscreenToggle = useCallback(
    (enabled: boolean) => {
      updatePref('fullscreenMode', enabled);
      if (enabled) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    },
    [updatePref]
  );

  // Auto-hide FAB behavior
  const scheduleFabAutoHide = useCallback(() => {
    if (hideFabTimerRef.current) window.clearTimeout(hideFabTimerRef.current);
    setFabVisible(true);
    if (!prefs.fabAlwaysVisible && activeSheet === 'none') {
      hideFabTimerRef.current = window.setTimeout(() => {
        setFabVisible(false);
      }, MENU_BUTTON_AUTO_HIDE_DELAY_MS);
    }
  }, [prefs.fabAlwaysVisible, activeSheet]);

  useEffect(() => {
    if (prefs.fabAlwaysVisible || activeSheet !== 'none') {
      if (hideFabTimerRef.current) window.clearTimeout(hideFabTimerRef.current);
      setFabVisible(true);
    } else {
      scheduleFabAutoHide();
    }
  }, [prefs.fabAlwaysVisible, activeSheet, scheduleFabAutoHide]);

  const openExternalUrl = useCallback(
    (url: string) => {
      try {
        const a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch {
        showToast('Unable to open the link externally.');
      }
    },
    [showToast]
  );

  const commitNavigation = useCallback(
    (targetUrl: string | null) => {
      setPhotoOnly(false);
      setActiveSheet('none');

      if (targetUrl && isHttpOrHttps(targetUrl)) {
        updatePref('lastUrl', targetUrl);
      }

      setTabsState((prev) => ({
        ...prev,
        tabs: prev.tabs.map((tab) => {
          if (tab.id !== prev.activeTabId) return tab;
          const sliced = tab.history.slice(0, tab.historyIndex + 1);
          const nextHistory = [...sliced, targetUrl];
          return {
            ...tab,
            url: targetUrl,
            title: targetUrl ? displayTitleForUrl(targetUrl) : 'Start Page',
            history: nextHistory,
            historyIndex: nextHistory.length - 1,
            isLoading: Boolean(targetUrl),
            iframeKey: tab.iframeKey + 1,
          };
        }),
      }));
    },
    [updatePref]
  );

  const navigateTo = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) {
        commitNavigation(null);
        return;
      }

      const special = getSpecialScheme(trimmed);
      if (special === 'intent') {
        showToast('Intent links are not supported in the web version.');
        return;
      }
      if (special === 'tel' || special === 'mailto') {
        openExternalUrl(trimmed);
        showToast(special === 'tel' ? 'Opening phone link...' : 'Opening email link...');
        return;
      }

      const formatted = formatNavigableUrl(trimmed);
      if (!formatted) return;

      // Warn on cleartext http:// unless host is explicitly allowed
      if (formatted.toLowerCase().startsWith('http://')) {
        const host = extractHost(formatted).toLowerCase();
        const allowed = prefs.allowedCleartextHosts.some((h) => h.toLowerCase() === host);
        if (!allowed) {
          setPendingCleartextUrl(formatted);
          return;
        }
      }

      commitNavigation(formatted);
    },
    [commitNavigation, openExternalUrl, prefs.allowedCleartextHosts, showToast]
  );

  const goBack = useCallback(() => {
    setTabsState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.id !== prev.activeTabId || tab.historyIndex <= 0) return tab;
        const nextIdx = tab.historyIndex - 1;
        const nextUrl = tab.history[nextIdx] ?? null;
        return {
          ...tab,
          url: nextUrl,
          title: nextUrl ? displayTitleForUrl(nextUrl) : 'Start Page',
          historyIndex: nextIdx,
          isLoading: Boolean(nextUrl),
          iframeKey: tab.iframeKey + 1,
        };
      }),
    }));
    setActiveSheet('none');
  }, []);

  const goForward = useCallback(() => {
    setTabsState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) => {
        if (tab.id !== prev.activeTabId || tab.historyIndex >= tab.history.length - 1) return tab;
        const nextIdx = tab.historyIndex + 1;
        const nextUrl = tab.history[nextIdx] ?? null;
        return {
          ...tab,
          url: nextUrl,
          title: nextUrl ? displayTitleForUrl(nextUrl) : 'Start Page',
          historyIndex: nextIdx,
          isLoading: Boolean(nextUrl),
          iframeKey: tab.iframeKey + 1,
        };
      }),
    }));
    setActiveSheet('none');
  }, []);

  const reloadActiveTab = useCallback(() => {
    setTabsState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((tab) =>
        tab.id === prev.activeTabId && tab.url
          ? { ...tab, isLoading: true, iframeKey: tab.iframeKey + 1 }
          : tab
      ),
    }));
    setActiveSheet('none');
  }, []);

  const handleNewTab = useCallback(() => {
    setTabsState((prev) => {
      if (prev.tabs.length >= MAX_OPEN_TABS) {
        showToast(`You can keep up to ${MAX_OPEN_TABS} tabs open.`);
        return prev;
      }
      const fresh = createTab(null);
      return { tabs: [...prev.tabs, fresh], activeTabId: fresh.id };
    });
    setPhotoOnly(false);
    setActiveSheet('none');
  }, [showToast]);

  const handleCloseTab = useCallback((id: string) => {
    setTabsState((prev) => {
      const remaining = prev.tabs.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createTab(null);
        return { tabs: [fresh], activeTabId: fresh.id };
      }
      const nextActive =
        prev.activeTabId === id ? remaining[Math.max(0, remaining.length - 1)].id : prev.activeTabId;
      return { tabs: remaining, activeTabId: nextActive };
    });
  }, []);

  const handleReorderTabs = useCallback((from: number, to: number) => {
    setTabsState((prev) => {
      const next = [...prev.tabs];
      const [moved] = next.splice(from, 1);
      if (!moved) return prev;
      next.splice(to, 0, moved);
      return { ...prev, tabs: next };
    });
  }, []);

  // Bookmarks CRUD
  const handleAddCurrentBookmark = useCallback(() => {
    const url = activeTab?.url;
    if (!url || !isHttpOrHttps(url)) return;
    const exists = prefs.bookmarks.some(
      (b) => normalizeUrlForMatch(b.url) === normalizeUrlForMatch(url)
    );
    if (exists) {
      showToast('Already in bookmarks');
      return;
    }
    const entry: BookmarkEntry = {
      url,
      title: activeTab.title || displayTitleForUrl(url),
    };
    updatePref('bookmarks', [entry, ...prefs.bookmarks]);
    showToast('Saved to bookmarks');
  }, [activeTab, prefs.bookmarks, showToast, updatePref]);

  const handleDeleteBookmark = useCallback(
    (url: string) => {
      const target = normalizeUrlForMatch(url);
      updatePref(
        'bookmarks',
        prefs.bookmarks.filter((b) => normalizeUrlForMatch(b.url) !== target)
      );
      const nextSlots = prefs.startPageSlots.map((s) =>
        s && normalizeUrlForMatch(s) === target ? null : s
      );
      updatePref('startPageSlots', nextSlots);
      showToast('Bookmark removed');
    },
    [prefs.bookmarks, prefs.startPageSlots, showToast, updatePref]
  );

  const handleReorderBookmarks = useCallback(
    (from: number, to: number) => {
      const next = [...prefs.bookmarks];
      const [moved] = next.splice(from, 1);
      if (!moved) return;
      next.splice(to, 0, moved);
      updatePref('bookmarks', next);
    },
    [prefs.bookmarks, updatePref]
  );

  // Start page slots
  const handleAssignStartPageSlot = useCallback(
    (slotIndex: number, url: string | null) => {
      if (slotIndex < 0 || slotIndex >= MAX_START_PAGE_SITES) return;
      const next = [...prefs.startPageSlots];
      if (!url) {
        next[slotIndex] = null;
        updatePref('startPageSlots', next);
        showToast('Removed from the start page');
        return;
      }
      const normalized = normalizeUrlForMatch(url);
      for (let i = 0; i < next.length; i++) {
        if (next[i] && normalizeUrlForMatch(next[i] as string) === normalized) {
          next[i] = null;
        }
      }
      next[slotIndex] = url;
      updatePref('startPageSlots', next);
      showToast(`Saved to Slot ${slotIndex + 1}`);
    },
    [prefs.startPageSlots, showToast, updatePref]
  );

  const handleMoveSlot = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      const next = [...prefs.startPageSlots];
      const temp = next[from];
      next[from] = next[to];
      next[to] = temp;
      updatePref('startPageSlots', next);
    },
    [prefs.startPageSlots, updatePref]
  );

  const handleCopyUrl = useCallback(async () => {
    if (!activeTab?.url) return;
    try {
      await navigator.clipboard.writeText(activeTab.url);
      showToast('URL copied');
    } catch {
      showToast('Unable to copy URL');
    }
  }, [activeTab?.url, showToast]);

  const fabPositionClass = useMemo(() => {
    switch (prefs.fabPosition) {
      case QuickActionButtonPosition.BOTTOM_RIGHT:
        return 'bottom-5 right-5';
      case QuickActionButtonPosition.TOP_LEFT:
        return 'top-5 left-5';
      case QuickActionButtonPosition.TOP_RIGHT:
        return 'top-5 right-5';
      case QuickActionButtonPosition.BOTTOM_LEFT:
      default:
        return 'bottom-5 left-5';
    }
  }, [prefs.fabPosition]);

  const canGoBack = Boolean(activeTab && activeTab.historyIndex > 0);
  const canGoForward = Boolean(
    activeTab && activeTab.historyIndex < activeTab.history.length - 1
  );
  const canReload = Boolean(activeTab?.url);
  const scaleFactor = prefs.globalScalePercent / 100;

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[var(--m3-surface)] text-[var(--m3-on-surface)]"
      onPointerDown={() => {
        if (!prefs.fabAlwaysVisible) scheduleFabAutoHide();
      }}
      style={
        scaleFactor !== 1
          ? ({ zoom: scaleFactor } as React.CSSProperties)
          : undefined
      }
    >
      {/* Main Viewport: Start Page OR Active Website */}
      {!activeTab?.url ? (
        <StartPage
          slots={prefs.startPageSlots}
          bookmarks={prefs.bookmarks}
          hasResumePage={Boolean(prefs.lastUrl)}
          customBackgroundUrl={prefs.startPageBg}
          photoOnly={photoOnly}
          homePageOverride={prefs.homePageUrl}
          onNavigate={navigateTo}
          onSlotClick={(index, url) => {
            if (url) {
              navigateTo(url);
            } else {
              setSlotPickerState({ isOpen: true, bookmarkUrl: null, slotIndex: index });
            }
          }}
          onMoveSlot={handleMoveSlot}
          onClearSlot={(index) => handleAssignStartPageSlot(index, null)}
          onResumeClick={() => {
            if (prefs.lastUrl) navigateTo(prefs.lastUrl);
          }}
          onPhotoOnlyToggle={() => setPhotoOnly((prev) => !prev)}
          onOpenExternal={openExternalUrl}
        />
      ) : (
        <div className="flex h-full w-full flex-col bg-[var(--m3-surface)]">
          {/* Compact Top Bar when browsing */}
          {!prefs.fullscreenMode && (
            <header className="relative flex h-14 shrink-0 items-center gap-2 border-b border-[var(--m3-outline-variant)]/40 bg-[var(--m3-surface-container-low)] px-2.5 sm:px-4">
              <button
                type="button"
                onClick={goBack}
                disabled={!canGoBack}
                aria-label="Back"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container-highest)] disabled:opacity-35"
              >
                <ArrowLeft size={18} />
              </button>
              <button
                type="button"
                onClick={goForward}
                disabled={!canGoForward}
                aria-label="Forward"
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container-highest)] disabled:opacity-35 sm:flex"
              >
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={reloadActiveTab}
                aria-label="Reload"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container-highest)]"
              >
                <RotateCw size={17} />
              </button>

              <button
                type="button"
                onClick={() => setActiveSheet('menu')}
                className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-[var(--m3-surface-container-high)] px-3.5 text-left text-sm text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container-highest)]"
              >
                {isSecureUrl(activeTab.url) ? (
                  <Lock size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <LockOpen size={14} className="shrink-0 text-[var(--m3-error)]" />
                )}
                <span className="truncate font-medium">{extractHost(activeTab.url)}</span>
                <span className="hidden truncate text-xs text-[var(--m3-on-surface-variant)] md:inline">
                  {activeTab.url}
                </span>
              </button>

              <button
                type="button"
                onClick={() => commitNavigation(null)}
                aria-label="Start Page"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container-highest)]"
              >
                <Home size={18} />
              </button>
              <button
                type="button"
                onClick={() => openExternalUrl(activeTab.url!)}
                aria-label="Open External"
                title="Open in browser tab (if site blocks embedding)"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--m3-primary-container)] px-3.5 text-xs font-medium text-[var(--m3-on-primary-container)] transition-transform hover:opacity-95 active:scale-95 whitespace-nowrap"
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">Open External</span>
              </button>

              {activeTab.isLoading && (
                <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-[3px] overflow-hidden bg-[var(--m3-primary-container)]">
                  <div className="animate-indeterminate h-full w-1/3 rounded-full bg-[var(--m3-primary)]" />
                </div>
              )}
            </header>
          )}

          {/* Embedded Web Viewport */}
          <div className="relative flex-1 bg-white dark:bg-[var(--m3-surface-container-lowest)]">
            <iframe
              key={`${activeTab.id}_${activeTab.iframeKey}`}
              src={activeTab.url}
              title={activeTab.title}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"
              referrerPolicy="no-referrer-when-downgrade"
              onLoad={() => {
                setTabsState((prev) => ({
                  ...prev,
                  tabs: prev.tabs.map((t) =>
                    t.id === prev.activeTabId ? { ...t, isLoading: false } : t
                  ),
                }));
              }}
              className="h-full w-full border-0"
            />

            {/* Subtle helper strip for web iframe limitations */}
            <div className="pointer-events-auto absolute right-3 bottom-3 flex items-center gap-2 rounded-full bg-[var(--m3-inverse-surface)]/88 px-3.5 py-2 text-xs text-[var(--m3-inverse-on-surface)] shadow-lg backdrop-blur-sm">
              <span>Page blank? Some sites block embedding.</span>
              <button
                type="button"
                onClick={() => openExternalUrl(activeTab.url!)}
                className="font-semibold text-[var(--m3-primary-container)] underline underline-offset-2 whitespace-nowrap dark:text-[var(--m3-primary)]"
              >
                Open External
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Menu Action Button */}
      {!photoOnly && (
        <button
          type="button"
          onClick={() => {
            setFabVisible(true);
            setActiveSheet('menu');
          }}
          aria-label="Open browser menu"
          className={`fixed z-40 flex h-14 w-14 items-center justify-center rounded-[20px] bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-lg transition-all duration-200 hover:opacity-95 active:scale-95 ${fabPositionClass} ${
            fabVisible
              ? 'translate-y-0 opacity-100 pointer-events-auto'
              : 'translate-y-2 opacity-0 pointer-events-none'
          }`}
        >
          <Menu size={24} />
        </button>
      )}

      {/* Browser Menu Sheet */}
      <BrowserMenuSheet
        isOpen={activeSheet === 'menu'}
        onClose={() => setActiveSheet('none')}
        pageTitle={activeTab?.url ? activeTab.title : 'Start Page'}
        currentUrl={activeTab?.url ?? ''}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        canReload={canReload}
        canQrCode={Boolean(activeTab?.url)}
        tabCount={tabs.length}
        isDesktopMode={prefs.desktopMode}
        isFullscreenMode={prefs.fullscreenMode}
        onNavigate={navigateTo}
        onBack={goBack}
        onForward={goForward}
        onReload={reloadActiveTab}
        onBookmarks={() => setActiveSheet('bookmarks')}
        onQrCode={() => setActiveSheet('qr')}
        onSettings={() => setActiveSheet('settings')}
        onHome={() => commitNavigation(prefs.homePageUrl ?? null)}
        onTabs={() => setActiveSheet('tabs')}
        onNewTab={handleNewTab}
        onDesktopToggle={(enabled) => {
          updatePref('desktopMode', enabled);
          showToast(enabled ? 'Desktop mode enabled' : 'Mobile mode enabled');
        }}
        onFullscreenToggle={handleFullscreenToggle}
      />

      {/* Bookmarks Sheet */}
      <BookmarkManagerSheet
        isOpen={activeSheet === 'bookmarks'}
        onClose={() => setActiveSheet('menu')}
        bookmarks={prefs.bookmarks}
        startPageSlots={prefs.startPageSlots}
        homePageUrl={prefs.homePageUrl}
        canAddCurrentUrl={Boolean(activeTab?.url && isHttpOrHttps(activeTab.url))}
        onAddCurrent={handleAddCurrentBookmark}
        onSelectBookmark={(url) => navigateTo(url)}
        onPinBookmark={(url) => {
          setSlotPickerState({ isOpen: true, bookmarkUrl: url, slotIndex: null });
        }}
        onSetHomePage={(url) => {
          updatePref('homePageUrl', url);
          showToast('Home page updated');
        }}
        onDeleteBookmark={handleDeleteBookmark}
        onReorderBookmarks={handleReorderBookmarks}
      />

      {/* Tabs Sheet */}
      <TabManagerSheet
        isOpen={activeSheet === 'tabs'}
        onClose={() => setActiveSheet('menu')}
        tabs={tabs}
        activeTabId={activeTabId}
        onSelectTab={(id) => {
          setTabsState((prev) => ({ ...prev, activeTabId: id }));
          setPhotoOnly(false);
          setActiveSheet('none');
        }}
        onCloseTab={handleCloseTab}
        onNewTab={handleNewTab}
        onReorderTabs={handleReorderTabs}
      />

      {/* QR Share Sheet */}
      <QrCodeShareSheet
        isOpen={activeSheet === 'qr'}
        onClose={() => setActiveSheet('menu')}
        url={activeTab?.url ?? ''}
        onCopyUrl={() => void handleCopyUrl()}
        onOpenExternal={() => {
          if (activeTab?.url) openExternalUrl(activeTab.url);
        }}
      />

      {/* Settings Sheet */}
      <SettingsSheet
        isOpen={activeSheet === 'settings'}
        onClose={() => setActiveSheet('menu')}
        prefs={prefs}
        onUpdatePref={updatePref}
        onResetSitePermissions={() => {
          updatePref('allowedLocationHosts', []);
          updatePref('allowedMicrophoneHosts', []);
        }}
        onResetHttpHosts={() => updatePref('allowedCleartextHosts', [])}
        onClearCookiesAndData={() => {
          clearSiteDataStorage();
          updatePref('lastUrl', null);
          updatePref('allowedCleartextHosts', []);
          updatePref('allowedLocationHosts', []);
          updatePref('allowedMicrophoneHosts', []);
        }}
        onOpenExternal={openExternalUrl}
        onToast={showToast}
      />

      {/* Start Page Slot Picker Dialog */}
      <StartPageSlotPickerDialog
        isOpen={slotPickerState.isOpen}
        onClose={() =>
          setSlotPickerState({ isOpen: false, bookmarkUrl: null, slotIndex: null })
        }
        slots={prefs.startPageSlots}
        bookmarks={prefs.bookmarks}
        bookmarkUrl={slotPickerState.bookmarkUrl}
        slotIndex={slotPickerState.slotIndex}
        onAssign={handleAssignStartPageSlot}
      />

      {/* HTTP Cleartext Warning Dialog */}
      <CleartextWarningDialog
        isOpen={Boolean(pendingCleartextUrl)}
        url={pendingCleartextUrl ?? ''}
        onAllowOnce={() => {
          if (pendingCleartextUrl) commitNavigation(pendingCleartextUrl);
        }}
        onAlwaysAllowHost={(host) => {
          const next = Array.from(new Set([...prefs.allowedCleartextHosts, host.toLowerCase()]));
          updatePref('allowedCleartextHosts', next);
          if (pendingCleartextUrl) commitNavigation(pendingCleartextUrl);
        }}
        onClose={() => setPendingCleartextUrl(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-rise fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-[var(--m3-inverse-surface)] px-5 py-2.5 text-sm font-medium text-[var(--m3-inverse-on-surface)] shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
