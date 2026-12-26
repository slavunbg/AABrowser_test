import React, { useState } from 'react';
import { Bookmark, GripVertical, Home, Pin, Plus, Trash2 } from 'lucide-react';
import { BookmarkEntry } from '../types';
import { extractHost, normalizeUrlForMatch } from '../utils/url';
import { ExpressiveBottomSheet } from './ExpressiveUI';
import { SiteIconBadge } from './SiteIconBadge';

interface BookmarkManagerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  bookmarks: BookmarkEntry[];
  startPageSlots: (string | null)[];
  homePageUrl: string | null;
  canAddCurrentUrl: boolean;
  onAddCurrent: () => void;
  onSelectBookmark: (url: string) => void;
  onPinBookmark: (url: string, currentSlotIndex: number) => void;
  onSetHomePage: (url: string) => void;
  onDeleteBookmark: (url: string) => void;
  onReorderBookmarks: (fromIndex: number, toIndex: number) => void;
}

export const BookmarkManagerSheet: React.FC<BookmarkManagerSheetProps> = ({
  isOpen,
  onClose,
  bookmarks,
  startPageSlots,
  homePageUrl,
  canAddCurrentUrl,
  onAddCurrent,
  onSelectBookmark,
  onPinBookmark,
  onSetHomePage,
  onDeleteBookmark,
  onReorderBookmarks,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const findSlotIndex = (url: string): number => {
    const target = normalizeUrlForMatch(url);
    return startPageSlots.findIndex((s) => s !== null && normalizeUrlForMatch(s) === target);
  };

  return (
    <ExpressiveBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      backMode
      title="Bookmarks"
      subtitle="Manage saved pages, your home page, and the start page"
      icon={<Bookmark size={18} />}
      headerActions={
        <button
          type="button"
          disabled={!canAddCurrentUrl}
          onClick={onAddCurrent}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--m3-primary)] px-4 text-sm font-medium text-[var(--m3-on-primary)] transition-transform hover:opacity-95 active:scale-95 disabled:opacity-40 whitespace-nowrap"
        >
          <Plus size={16} />
          Add
        </button>
      }
    >
      {bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[24px] bg-[var(--m3-surface-container-lowest)] py-12 text-center dark:bg-[var(--m3-surface-container-high)]">
          <Bookmark size={32} className="text-[var(--m3-outline)]" />
          <p className="mt-3 text-sm font-medium text-[var(--m3-on-surface)]">No bookmarks yet</p>
          <p className="mt-1 text-xs text-[var(--m3-on-surface-variant)]">
            Open a site and tap Add to save it here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-[3px]">
          {bookmarks.map((item, index) => {
            const slotIndex = findSlotIndex(item.url);
            const isHome =
              homePageUrl !== null &&
              normalizeUrlForMatch(homePageUrl) === normalizeUrlForMatch(item.url);
            const isDragging = dragIndex === index;
            const isOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;

            let radiusClass = 'rounded-[6px]';
            if (bookmarks.length === 1) radiusClass = 'rounded-[24px]';
            else if (index === 0) radiusClass = 'rounded-t-[24px] rounded-b-[6px]';
            else if (index === bookmarks.length - 1)
              radiusClass = 'rounded-t-[6px] rounded-b-[24px]';

            return (
              <div
                key={item.url}
                draggable
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(index));
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIndex !== index) setDragOverIndex(index);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = dragIndex ?? parseInt(e.dataTransfer.getData('text/plain'), 10);
                  if (!Number.isNaN(from) && from !== index) {
                    onReorderBookmarks(from, index);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onClick={() => onSelectBookmark(item.url)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBookmark(item.url);
                  }
                }}
                className={`flex min-h-[68px] cursor-pointer items-center gap-3 bg-[var(--m3-surface-container-lowest)] px-3.5 py-2.5 transition-all hover:bg-[var(--m3-surface-container)] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)] ${radiusClass} ${
                  isDragging ? 'opacity-50' : ''
                } ${isOver ? 'ring-2 ring-[var(--m3-primary)]' : ''}`}
              >
                <GripVertical
                  size={16}
                  className="shrink-0 cursor-grab text-[var(--m3-outline)] opacity-60"
                  aria-hidden="true"
                />
                <SiteIconBadge url={item.url} title={item.title} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium text-[var(--m3-on-surface)]">
                    {item.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--m3-on-surface-variant)]">
                    <span className="truncate">{extractHost(item.url)}</span>
                    {slotIndex >= 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--m3-primary)]">
                          Start page Slot {slotIndex + 1}
                        </span>
                      </>
                    )}
                    {isHome && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--m3-primary)]">Home page</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPinBookmark(item.url, slotIndex);
                    }}
                    aria-label={
                      slotIndex >= 0 ? 'Change start page slot' : 'Pin to start page'
                    }
                    title={slotIndex >= 0 ? `Pinned to Slot ${slotIndex + 1}` : 'Pin to start page'}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                      slotIndex >= 0
                        ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                        : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)]'
                    }`}
                  >
                    <Pin size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetHomePage(item.url);
                    }}
                    aria-label="Set as home page"
                    title={isHome ? 'Current home page' : 'Set as home page'}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                      isHome
                        ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                        : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)]'
                    }`}
                  >
                    <Home size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteBookmark(item.url);
                    }}
                    aria-label={`Delete ${item.title}`}
                    title="Delete bookmark"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] transition-colors hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)]"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ExpressiveBottomSheet>
  );
};
