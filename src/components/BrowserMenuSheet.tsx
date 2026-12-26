import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Home,
  Layers,
  Maximize2,
  Monitor,
  Plus,
  QrCode,
  RotateCw,
  Settings,
} from 'lucide-react';
import { ExpressiveBottomSheet, ExpressiveSwitch } from './ExpressiveUI';
import { SearchBar } from './SearchBar';

interface BrowserMenuSheetProps {
  isOpen: boolean;
  onClose: () => void;
  pageTitle: string;
  currentUrl: string;
  canGoBack: boolean;
  canGoForward: boolean;
  canReload: boolean;
  canQrCode: boolean;
  tabCount: number;
  isDesktopMode: boolean;
  isFullscreenMode: boolean;
  onNavigate: (query: string) => void;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onBookmarks: () => void;
  onQrCode: () => void;
  onSettings: () => void;
  onHome: () => void;
  onTabs: () => void;
  onNewTab: () => void;
  onDesktopToggle: (enabled: boolean) => void;
  onFullscreenToggle: (enabled: boolean) => void;
}

export const BrowserMenuSheet: React.FC<BrowserMenuSheetProps> = ({
  isOpen,
  onClose,
  pageTitle,
  currentUrl,
  canGoBack,
  canGoForward,
  canReload,
  canQrCode,
  tabCount,
  isDesktopMode,
  isFullscreenMode,
  onNavigate,
  onBack,
  onForward,
  onReload,
  onBookmarks,
  onQrCode,
  onSettings,
  onHome,
  onTabs,
  onNewTab,
  onDesktopToggle,
  onFullscreenToggle,
}) => {
  return (
    <ExpressiveBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="AABrowser"
      subtitle={pageTitle || 'Start Page'}
      maxWidthClass="max-w-lg"
    >
      <div className="flex flex-col gap-3">
        {/* Address bar */}
        <SearchBar
          initialQuery={currentUrl}
          onNavigate={onNavigate}
          placeholder="Address or search"
          compact
        />

        {/* Navigation row: Back, Forward, Reload */}
        <div className="grid grid-cols-3 gap-[3px]">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onBack}
            aria-label="Back"
            className="flex h-12 items-center justify-center rounded-l-[24px] rounded-r-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] disabled:opacity-35 dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={onForward}
            aria-label="Forward"
            className="flex h-12 items-center justify-center rounded-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] disabled:opacity-35 dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
          >
            <ArrowRight size={20} />
          </button>
          <button
            type="button"
            disabled={!canReload}
            onClick={onReload}
            aria-label="Reload"
            className="flex h-12 items-center justify-center rounded-l-[6px] rounded-r-[24px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] disabled:opacity-35 dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
          >
            <RotateCw size={19} />
          </button>
        </div>

        {/* 6-Button M3E Quick Actions Grid */}
        <div className="flex flex-col gap-[3px]">
          <div className="grid grid-cols-3 gap-[3px]">
            <button
              type="button"
              onClick={onBookmarks}
              className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-tl-[24px] rounded-tr-[6px] rounded-b-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] active:scale-[0.98] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
            >
              <Bookmark size={21} className="text-[var(--m3-primary)]" />
              <span className="text-xs font-medium whitespace-nowrap">Bookmarks</span>
            </button>
            <button
              type="button"
              disabled={!canQrCode}
              onClick={onQrCode}
              className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] active:scale-[0.98] disabled:opacity-40 dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
            >
              <QrCode size={21} className="text-[var(--m3-primary)]" />
              <span className="text-xs font-medium whitespace-nowrap">Share / QR</span>
            </button>
            <button
              type="button"
              onClick={onSettings}
              className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-tl-[6px] rounded-tr-[24px] rounded-b-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] active:scale-[0.98] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
            >
              <Settings size={21} className="text-[var(--m3-primary)]" />
              <span className="text-xs font-medium whitespace-nowrap">Settings</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-[3px]">
            <button
              type="button"
              onClick={onHome}
              className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-t-[6px] rounded-bl-[24px] rounded-br-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] active:scale-[0.98] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
            >
              <Home size={21} className="text-[var(--m3-primary)]" />
              <span className="text-xs font-medium whitespace-nowrap">Start Page</span>
            </button>
            <button
              type="button"
              onClick={onTabs}
              className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-[6px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] active:scale-[0.98] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
            >
              <Layers size={21} className="text-[var(--m3-primary)]" />
              <span className="text-xs font-medium whitespace-nowrap tabular-nums">
                Tabs ({tabCount})
              </span>
            </button>
            <button
              type="button"
              onClick={onNewTab}
              className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-t-[6px] rounded-bl-[6px] rounded-br-[24px] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container)] active:scale-[0.98] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
            >
              <Plus size={21} className="text-[var(--m3-primary)]" />
              <span className="text-xs font-medium whitespace-nowrap">New Tab</span>
            </button>
          </div>
        </div>

        {/* Desktop & Fullscreen Switch Cards */}
        <div className="flex flex-col gap-2">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onDesktopToggle(!isDesktopMode)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onDesktopToggle(!isDesktopMode);
              }
            }}
            className="flex h-[60px] cursor-pointer items-center gap-3.5 rounded-[22px] bg-[var(--m3-surface-container-lowest)] px-4 transition-colors hover:bg-[var(--m3-surface-container)] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
          >
            <Monitor size={20} className="shrink-0 text-[var(--m3-primary)]" />
            <span className="flex-1 text-[15px] font-medium text-[var(--m3-on-surface)]">
              Request desktop site
            </span>
            <ExpressiveSwitch
              checked={isDesktopMode}
              onChange={onDesktopToggle}
              ariaLabel="Request desktop site"
            />
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => onFullscreenToggle(!isFullscreenMode)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onFullscreenToggle(!isFullscreenMode);
              }
            }}
            className="flex h-[60px] cursor-pointer items-center gap-3.5 rounded-[22px] bg-[var(--m3-surface-container-lowest)] px-4 transition-colors hover:bg-[var(--m3-surface-container)] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]"
          >
            <Maximize2 size={20} className="shrink-0 text-[var(--m3-primary)]" />
            <span className="flex-1 text-[15px] font-medium text-[var(--m3-on-surface)]">
              Request full screen
            </span>
            <ExpressiveSwitch
              checked={isFullscreenMode}
              onChange={onFullscreenToggle}
              ariaLabel="Request full screen"
            />
          </div>
        </div>
      </div>
    </ExpressiveBottomSheet>
  );
};
