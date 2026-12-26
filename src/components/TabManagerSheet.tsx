import React, { useState } from 'react';
import { GripVertical, Layers, Plus, X } from 'lucide-react';
import { MAX_OPEN_TABS } from '../constants';
import { BrowserTab } from '../types';
import { extractHost } from '../utils/url';
import { ExpressiveBottomSheet } from './ExpressiveUI';
import { SiteIconBadge } from './SiteIconBadge';

interface TabManagerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  tabs: BrowserTab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onReorderTabs: (fromIndex: number, toIndex: number) => void;
}

export const TabManagerSheet: React.FC<TabManagerSheetProps> = ({
  isOpen,
  onClose,
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onReorderTabs,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  return (
    <ExpressiveBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      backMode
      title="Tabs"
      subtitle="Switch between open tabs, open a fresh one, or close pages you no longer need."
      icon={<Layers size={18} />}
      headerActions={
        <button
          type="button"
          onClick={onNewTab}
          disabled={tabs.length >= MAX_OPEN_TABS}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--m3-primary)] px-4 text-sm font-medium text-[var(--m3-on-primary)] transition-transform hover:opacity-95 active:scale-95 disabled:opacity-40 whitespace-nowrap"
        >
          <Plus size={16} />
          New tab
        </button>
      }
    >
      <div className="mb-2 flex items-center justify-between px-1 text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
        <span>
          {tabs.length}/{MAX_OPEN_TABS} open tabs
        </span>
      </div>

      <div className="flex flex-col gap-[3px]">
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTabId;
          const isDragging = dragIndex === index;
          const isOver = dragOverIndex === index && dragIndex !== null && dragIndex !== index;

          let radiusClass = 'rounded-[6px]';
          if (tabs.length === 1) radiusClass = 'rounded-[24px]';
          else if (index === 0) radiusClass = 'rounded-t-[24px] rounded-b-[6px]';
          else if (index === tabs.length - 1) radiusClass = 'rounded-t-[6px] rounded-b-[24px]';

          return (
            <div
              key={tab.id}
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
                  onReorderTabs(from, index);
                }
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onClick={() => onSelectTab(tab.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTab(tab.id);
                }
              }}
              className={`flex min-h-[68px] cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-all ${radiusClass} ${
                isActive
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                  : 'bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] dark:bg-[var(--m3-surface-container-high)] dark:hover:bg-[var(--m3-surface-container-highest)]'
              } ${isDragging ? 'opacity-50' : ''} ${
                isOver ? 'ring-2 ring-[var(--m3-primary)]' : ''
              }`}
            >
              <GripVertical
                size={16}
                className="shrink-0 cursor-grab opacity-55"
                aria-hidden="true"
              />
              <SiteIconBadge url={tab.url} title={tab.title} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold">
                  {tab.url ? tab.title : 'Start Page'}
                </div>
                <div className="flex items-center gap-1.5 text-xs opacity-75">
                  <span className="truncate">
                    {tab.url ? extractHost(tab.url) : 'A fresh tab is ready.'}
                  </span>
                  {isActive && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium whitespace-nowrap">Current tab</span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                aria-label="Close tab"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full opacity-75 transition-colors hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
          );
        })}
      </div>
    </ExpressiveBottomSheet>
  );
};
