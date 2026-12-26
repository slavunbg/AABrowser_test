import React, { useState } from 'react';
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
  onOpenExternal: (url: string) => void;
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
  onOpenExternal,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const findTitleForUrl = (url: string): string => {
    const target = normalizeUrlForMatch(url);
    const match = bookmarks.find((b) => normalizeUrlForMatch(b.url) === target);
    return match?.title || displayTitleForUrl(url);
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
          className="relative z-10 flex h-11 items-center gap-2 rounded-full bg-black/55 px-5 text-sm font-medium text-white backdrop-blur-md transition-transform hover:bg-black/70 active:scale-95"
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

      <div className="m3-scroll relative z-10 flex h-full w-full flex-col items-center overflow-y-auto px-4 pt-8 pb-24 sm:px-6 sm:pt-10">
        <div className="flex w-full max-w-4xl flex-col items-center gap-5">
          {/* Header */}
          <div className="flex w-full flex-col items-center text-center">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--m3-on-surface)] sm:text-4xl">
              AABrowser
            </h1>
            <p className="mt-1.5 mb-5 text-sm text-[var(--m3-on-surface-variant)] sm:text-base">
              Quick access for the sites you use most.
            </p>
            <SearchBar onNavigate={onNavigate} placeholder="Address or search" />
          </div>

          {homePageOverride && (
            <div className="w-full max-w-2xl rounded-2xl bg-[var(--m3-primary-container)]/85 px-4 py-3 text-center text-xs font-medium text-[var(--m3-on-primary-container)]">
              Home page is enabled ({extractHost(homePageOverride)}). Clear it in Settings to use the start page on launch.
            </div>
          )}

          {/* Quick Links (6 draggable slots) */}
          <section className="w-full">
            <div className="mb-3 flex items-baseline justify-between px-1">
              <h2 className="font-display text-base font-bold text-[var(--m3-on-surface)]">
                Quick Links
              </h2>
              <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                {slots.filter(Boolean).length}/6 configured
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {slots.map((url, index) => {
                const isDragging = dragIndex === index;
                const isOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;
                const title = url ? findTitleForUrl(url) : `Slot ${index + 1}`;
                const host = url ? extractHost(url) : 'Tap to assign a bookmark';

                return (
                  <div
                    key={index}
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
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSlotClick(index, url);
                      }
                    }}
                    className={`group flex min-h-[72px] cursor-pointer items-center gap-3 rounded-[22px] bg-[var(--m3-surface-container-lowest)]/90 px-3.5 py-3 backdrop-blur-sm transition-all duration-150 hover:bg-[var(--m3-surface-container-lowest)] active:scale-[0.99] dark:bg-[var(--m3-surface-container-high)]/85 dark:hover:bg-[var(--m3-surface-container-high)] ${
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
                      <SiteIconBadge url={url} title={title} size="md" />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)]">
                        <Plus size={20} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-semibold text-[var(--m3-on-surface)]">
                        {url ? title : `Empty Slot`}
                      </div>
                      <div className="truncate text-xs text-[var(--m3-on-surface-variant)]">
                        {url ? host : `Slot ${index + 1} · Tap to assign a bookmark`}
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
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] opacity-70 transition-colors hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)] hover:opacity-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="mt-3 text-center text-xs text-[var(--m3-on-surface-variant)]">
              Drag a tile to reorder. Tap to open or configure.
            </p>
          </section>

          {/* Bottom Action Row */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {hasResumePage && (
              <button
                type="button"
                onClick={onResumeClick}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--m3-surface-container-lowest)]/90 px-5 text-sm font-medium text-[var(--m3-on-surface)] backdrop-blur-sm transition-transform hover:bg-[var(--m3-surface-container-lowest)] active:scale-95 dark:bg-[var(--m3-surface-container-high)]/85"
              >
                <RefreshCw size={17} className="text-[var(--m3-primary)]" />
                Resume Last Page
              </button>
            )}
            <button
              type="button"
              onClick={onPhotoOnlyToggle}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--m3-surface-container-lowest)]/90 px-5 text-sm font-medium text-[var(--m3-on-surface)] backdrop-blur-sm transition-transform hover:bg-[var(--m3-surface-container-lowest)] active:scale-95 dark:bg-[var(--m3-surface-container-high)]/85"
            >
              <Maximize2 size={17} className="text-[var(--m3-primary)]" />
              Photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
