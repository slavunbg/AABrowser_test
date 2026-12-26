import React, { useRef, useState } from 'react';
import {
  GripVertical,
  Maximize2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { BookmarkEntry } from '../types';
import { displayTitleForUrl, extractHost, normalizeUrlForMatch } from '../utils/url';
import { DynamicWallpaperBackground } from './DynamicWallpaperBackground';
import { SearchBar } from './SearchBar';
import { SiteIconBadge } from './SiteIconBadge';

interface StartPageProps {
  slots: (string | null)[];
  bookmarks: BookmarkEntry[];
  hasResumePage: boolean;
  customBackgroundUrl: string | null;
  photoOnly: boolean;
  homePageOverride: string | null;
  onNavigate: (url: string) => void;
  onSlotClick: (index: number, url: string | null) => void;
  onMoveSlot: (fromIndex: number, toIndex: number) => void;
  onClearSlot: (index: number) => void;
  onResumeClick: () => void;
  onPhotoOnlyToggle: () => void;
}

export const StartPage: React.FC<StartPageProps> = ({
  slots,
  bookmarks,
  hasResumePage,
  customBackgroundUrl,
  photoOnly,
  homePageOverride,
  onNavigate,
  onSlotClick,
  onMoveSlot,
  onClearSlot,
  onResumeClick,
  onPhotoOnlyToggle,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);

  const findTitleForUrl = (url: string): string => {
    const target = normalizeUrlForMatch(url);
    const match = bookmarks.find((b) => normalizeUrlForMatch(b.url) === target);
    return match?.title || displayTitleForUrl(url);
  };

  // Support touchpad / rotary / D-pad arrow navigation across quick links
  const handleSlotKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    index: number,
    url: string | null
  ) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSlotClick(index, url);
      return;
    }

    const isWide = window.innerWidth >= 1024;
    const isMedium = window.innerWidth >= 640;
    const cols = isWide ? 3 : isMedium ? 2 : 1;
    let next = index;

    if (e.key === 'ArrowRight') next = Math.min(slots.length - 1, index + 1);
    else if (e.key === 'ArrowLeft') next = Math.max(0, index - 1);
    else if (e.key === 'ArrowDown') next = Math.min(slots.length - 1, index + cols);
    else if (e.key === 'ArrowUp') next = Math.max(0, index - cols);
    else return;

    if (next !== index) {
      e.preventDefault();
      slotRefs.current[next]?.focus();
    }
  };

  if (photoOnly) {
    return (
      <div
        className="relative flex h-full w-full items-end justify-center pb-8"
        onClick={onPhotoOnlyToggle}
      >
        <DynamicWallpaperBackground customBackgroundUrl={customBackgroundUrl} dimOverlayAlpha={0} />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPhotoOnlyToggle();
          }}
          className="relative z-10 flex h-12 items-center gap-2 rounded-full bg-black/60 px-6 text-sm font-medium text-white backdrop-blur-md transition-transform hover:bg-black/75 active:scale-95"
        >
          <Maximize2 size={16} />
          Exit photo mode
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <DynamicWallpaperBackground customBackgroundUrl={customBackgroundUrl} />

      <div className="m3-scroll relative z-10 flex h-full w-full flex-col items-center overflow-y-auto px-4 pt-6 pb-24 sm:px-6 sm:pt-8 lg:justify-center lg:px-10 lg:pt-6 lg:pb-6">
        <div className="flex w-full max-w-6xl flex-col items-center gap-4 lg:gap-5">
          {/* Header — compact vertically on widescreen 1920x720 displays */}
          <div className="flex w-full flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:text-left">
            <div className="shrink-0">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--m3-on-surface)] sm:text-4xl lg:text-3xl">
                AABrowser
              </h1>
              <p className="mt-1 mb-4 text-sm text-[var(--m3-on-surface-variant)] sm:text-base lg:mb-0 lg:text-sm">
                Quick access for parked browsing.
              </p>
            </div>
            <div className="flex w-full justify-center lg:max-w-2xl lg:justify-end">
              <SearchBar onNavigate={onNavigate} placeholder="Address or search" />
            </div>
          </div>

          {homePageOverride && (
            <div className="w-full rounded-2xl bg-[var(--m3-primary-container)]/85 px-4 py-2.5 text-center text-xs font-medium text-[var(--m3-on-primary-container)]">
              Home page is enabled ({extractHost(homePageOverride)}). Clear it in Settings to use the start page on launch.
            </div>
          )}

          {/* Quick Links (3x2 grid on widescreen MBUX / landscape displays, 2x3 tablet, 1x6 mobile) */}
          <section className="w-full">
            <div className="mb-2.5 flex items-baseline justify-between px-1">
              <h2 className="font-display text-base font-bold text-[var(--m3-on-surface)]">
                Quick Links
              </h2>
              <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                {slots.filter(Boolean).length}/6 configured
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3.5">
              {slots.map((url, index) => {
                const isDragging = dragIndex === index;
                const isOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;
                const title = url ? findTitleForUrl(url) : 'Empty Slot';
                const host = url ? extractHost(url) : `Slot ${index + 1} · Tap to assign a bookmark`;

                return (
                  <div
                    key={index}
                    ref={(el) => {
                      slotRefs.current[index] = el;
                    }}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(index);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(index));
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverIndex !== index) setDragOverIndex(index);
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === index) setDragOverIndex(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const from = dragIndex ?? parseInt(e.dataTransfer.getData('text/plain'), 10);
                      if (!Number.isNaN(from) && from !== index) {
                        onMoveSlot(from, index);
                      }
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    onClick={() => onSlotClick(index, url)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => handleSlotKeyDown(e, index, url)}
                    className={`group flex min-h-[76px] cursor-pointer items-center gap-3.5 rounded-[24px] bg-[var(--m3-surface-container-lowest)]/92 px-4 py-3.5 backdrop-blur-sm transition-all duration-150 hover:bg-[var(--m3-surface-container-lowest)] active:scale-[0.99] dark:bg-[var(--m3-surface-container-high)]/90 dark:hover:bg-[var(--m3-surface-container-high)] lg:min-h-[88px] ${
                      isDragging ? 'scale-[0.97] opacity-55' : ''
                    } ${isOver ? 'ring-2 ring-[var(--m3-primary)]' : ''}`}
                  >
                    <span
                      className="cursor-grab text-[var(--m3-outline)] opacity-60 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
                      title="Drag to reorder"
                      aria-hidden="true"
                    >
                      <GripVertical size={18} />
                    </span>

                    {url ? (
                      <SiteIconBadge url={url} title={title} size="lg" />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)]">
                        <Plus size={22} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[16px] font-semibold text-[var(--m3-on-surface)]">
                        {title}
                      </div>
                      <div className="truncate text-xs text-[var(--m3-on-surface-variant)]">
                        {host}
                      </div>
                    </div>

                    {url && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClearSlot(index);
                        }}
                        aria-label={`Remove ${title} from start page`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] opacity-75 transition-colors hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)] hover:opacity-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="mt-2.5 text-center text-xs text-[var(--m3-on-surface-variant)]">
              Drag to reorder · Arrow keys to navigate · Tap to open or assign.
            </p>
          </section>

          {/* Bottom Action Row */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-0.5">
            {hasResumePage && (
              <button
                type="button"
                onClick={onResumeClick}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--m3-surface-container-lowest)]/92 px-6 text-sm font-medium text-[var(--m3-on-surface)] backdrop-blur-sm transition-transform hover:bg-[var(--m3-surface-container-lowest)] active:scale-95 dark:bg-[var(--m3-surface-container-high)]/90"
              >
                <RefreshCw size={18} className="text-[var(--m3-primary)]" />
                Resume Last Page
              </button>
            )}
            <button
              type="button"
              onClick={onPhotoOnlyToggle}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--m3-surface-container-lowest)]/92 px-6 text-sm font-medium text-[var(--m3-on-surface)] backdrop-blur-sm transition-transform hover:bg-[var(--m3-surface-container-lowest)] active:scale-95 dark:bg-[var(--m3-surface-container-high)]/90"
            >
              <Maximize2 size={18} className="text-[var(--m3-primary)]" />
              Photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
