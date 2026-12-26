import React, { useEffect, useState } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import { BookmarkEntry } from '../types';
import { extractHost, normalizeUrlForMatch } from '../utils/url';
import { SiteIconBadge } from './SiteIconBadge';

interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ isOpen, onClose, title, children, footer }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="animate-sheet-fade absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-dialog-pop relative z-10 flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-[28px] bg-[var(--m3-surface-container)] p-6 text-[var(--m3-on-surface)] shadow-2xl">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold leading-snug">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)]"
          >
            <X size={18} />
          </button>
        </div>
        <div className="m3-scroll flex-1 overflow-y-auto text-sm text-[var(--m3-on-surface-variant)]">
          {children}
        </div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
};

interface ConfirmationDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onClose,
}) => (
  <ModalShell
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    footer={
      <>
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-full px-4 text-sm font-medium text-[var(--m3-primary)] hover:bg-[var(--m3-primary-container)]/50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`h-10 rounded-full px-5 text-sm font-medium ${
            destructive
              ? 'bg-[var(--m3-error)] text-[var(--m3-on-error)]'
              : 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
          }`}
        >
          {confirmLabel}
        </button>
      </>
    }
  >
    <p className="whitespace-pre-line leading-relaxed">{message}</p>
  </ModalShell>
);

interface SingleChoiceOption<T extends string> {
  value: T;
  label: string;
  subtitle?: string;
}

interface SingleChoiceDialogProps<T extends string> {
  isOpen: boolean;
  title: string;
  options: SingleChoiceOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}

export function SingleChoiceDialog<T extends string>({
  isOpen,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: SingleChoiceDialogProps<T>) {
  return (
    <ModalShell isOpen={isOpen} onClose={onClose} title={title}>
      <div className="flex flex-col gap-1">
        {options.map((opt) => {
          const isSelected = opt.value === selected;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onSelect(opt.value);
                onClose();
              }}
              className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors ${
                isSelected
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                  : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-highest)]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{opt.label}</div>
                {opt.subtitle && (
                  <div className="mt-0.5 text-xs opacity-75">{opt.subtitle}</div>
                )}
              </div>
              {isSelected && <Check size={18} className="shrink-0" />}
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
}

interface TextInputDialogProps {
  isOpen: boolean;
  title: string;
  placeholder: string;
  helperText?: string;
  initialValue: string;
  confirmLabel?: string;
  clearLabel?: string;
  onConfirm: (value: string) => void;
  onClear?: () => void;
  onClose: () => void;
}

export const TextInputDialog: React.FC<TextInputDialogProps> = ({
  isOpen,
  title,
  placeholder,
  helperText,
  initialValue,
  confirmLabel = 'Apply',
  clearLabel,
  onConfirm,
  onClear,
  onClose,
}) => {
  const [val, setVal] = useState(initialValue);

  useEffect(() => {
    if (isOpen) setVal(initialValue);
  }, [isOpen, initialValue]);

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          {clearLabel && onClear && (
            <button
              type="button"
              onClick={() => {
                onClear();
                onClose();
              }}
              className="mr-auto h-10 rounded-full px-4 text-sm font-medium text-[var(--m3-error)] hover:bg-[var(--m3-error-container)]"
            >
              {clearLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full px-4 text-sm font-medium text-[var(--m3-primary)] hover:bg-[var(--m3-primary-container)]/50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(val.trim());
              onClose();
            }}
            className="h-10 rounded-full bg-[var(--m3-primary)] px-5 text-sm font-medium text-[var(--m3-on-primary)]"
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <input
        type="text"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-[var(--m3-outline)] bg-[var(--m3-surface-container-lowest)] px-4 py-3 text-sm text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/30 dark:bg-[var(--m3-surface-container-high)]"
      />
      {helperText && (
        <p className="mt-2 text-xs text-[var(--m3-on-surface-variant)]">{helperText}</p>
      )}
    </ModalShell>
  );
};

interface StartPageSlotPickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  slots: (string | null)[];
  bookmarks: BookmarkEntry[];
  // Mode A: assign a bookmark URL to a chosen slot
  bookmarkUrl?: string | null;
  // Mode B: assign a bookmark to a specific slot index
  slotIndex?: number | null;
  onAssign: (slotIndex: number, url: string | null) => void;
}

export const StartPageSlotPickerDialog: React.FC<StartPageSlotPickerDialogProps> = ({
  isOpen,
  onClose,
  slots,
  bookmarks,
  bookmarkUrl = null,
  slotIndex = null,
  onAssign,
}) => {
  const isPickingBookmarkForSlot = slotIndex !== null && slotIndex >= 0;
  const currentAssignedSlot = bookmarkUrl
    ? slots.findIndex(
        (s) => s !== null && normalizeUrlForMatch(s) === normalizeUrlForMatch(bookmarkUrl)
      )
    : -1;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={
        isPickingBookmarkForSlot
          ? `Assign bookmark to Slot ${slotIndex + 1}`
          : 'Choose a start page slot'
      }
      footer={
        <>
          {!isPickingBookmarkForSlot && currentAssignedSlot >= 0 && (
            <button
              type="button"
              onClick={() => {
                onAssign(currentAssignedSlot, null);
                onClose();
              }}
              className="mr-auto h-10 rounded-full px-4 text-sm font-medium text-[var(--m3-error)] hover:bg-[var(--m3-error-container)]"
            >
              Remove from start page
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full px-4 text-sm font-medium text-[var(--m3-primary)] hover:bg-[var(--m3-primary-container)]/50"
          >
            Close
          </button>
        </>
      }
    >
      {isPickingBookmarkForSlot ? (
        bookmarks.length === 0 ? (
          <p className="py-4 text-center text-xs">
            No bookmarks saved yet. Open a website and add it to Bookmarks first.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {bookmarks.map((b) => (
              <button
                key={b.url}
                type="button"
                onClick={() => {
                  onAssign(slotIndex, b.url);
                  onClose();
                }}
                className="flex items-center gap-3 rounded-2xl bg-[var(--m3-surface-container-lowest)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--m3-primary-container)] hover:text-[var(--m3-on-primary-container)] dark:bg-[var(--m3-surface-container-high)]"
              >
                <SiteIconBadge url={b.url} title={b.title} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-[var(--m3-on-surface)]">
                    {b.title}
                  </div>
                  <div className="truncate text-xs text-[var(--m3-on-surface-variant)]">
                    {extractHost(b.url)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )
      ) : (
        <div className="flex flex-col gap-1.5">
          {slots.map((url, idx) => {
            const isCurrent =
              bookmarkUrl !== null &&
              url !== null &&
              normalizeUrlForMatch(url) === normalizeUrlForMatch(bookmarkUrl);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (bookmarkUrl) {
                    onAssign(idx, bookmarkUrl);
                    onClose();
                  }
                }}
                className={`flex items-center justify-between rounded-2xl px-4 py-3 text-left transition-colors ${
                  isCurrent
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-highest)] dark:bg-[var(--m3-surface-container-high)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">
                    Slot {idx + 1} {!url ? '(Unassigned)' : ''}
                  </div>
                  <div className="truncate text-xs opacity-75">
                    {url ? extractHost(url) : 'Tap to save here'}
                  </div>
                </div>
                {isCurrent && <Check size={18} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

interface CleartextWarningDialogProps {
  isOpen: boolean;
  url: string;
  onAllowOnce: () => void;
  onAlwaysAllowHost: (host: string) => void;
  onClose: () => void;
}

export const CleartextWarningDialog: React.FC<CleartextWarningDialogProps> = ({
  isOpen,
  url,
  onAllowOnce,
  onAlwaysAllowHost,
  onClose,
}) => {
  const host = extractHost(url);
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Insecure connection"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full px-4 text-sm font-medium text-[var(--m3-primary)] hover:bg-[var(--m3-primary-container)]/50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onAllowOnce();
              onClose();
            }}
            className="h-10 rounded-full bg-[var(--m3-surface-container-highest)] px-4 text-sm font-medium text-[var(--m3-on-surface)]"
          >
            Allow once
          </button>
          <button
            type="button"
            onClick={() => {
              onAlwaysAllowHost(host);
              onClose();
            }}
            className="h-10 rounded-full bg-[var(--m3-error)] px-4 text-sm font-medium text-[var(--m3-on-error)]"
          >
            Always allow for this host
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)]">
          <ShieldAlert size={20} />
        </div>
        <p className="leading-relaxed">
          You are about to open an HTTP (insecure) site: <strong className="text-[var(--m3-on-surface)]">{host}</strong>. This may expose data to network attackers. What would you like to do?
        </p>
      </div>
    </ModalShell>
  );
};

interface OpenSourceLicensesDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const OSS_LICENSES = [
  {
    name: 'AA Browser',
    license: 'GNU General Public License v3.0 (GPLv3)',
    copyright: '© 2025 AABrowser Contributors · https://github.com/kododake/AABrowser',
  },
  {
    name: 'React & React DOM',
    license: 'MIT License',
    copyright: '© Meta Platforms, Inc. and affiliates',
  },
  {
    name: 'Vite',
    license: 'MIT License',
    copyright: '© 2019–present Evan You & Vite Contributors',
  },
  {
    name: 'TypeScript',
    license: 'Apache License 2.0',
    copyright: '© Microsoft Corporation',
  },
  {
    name: 'Tailwind CSS',
    license: 'MIT License',
    copyright: '© Tailwind Labs, Inc.',
  },
  {
    name: 'Lucide Icons',
    license: 'ISC License',
    copyright: '© Lucide Contributors',
  },
  {
    name: 'qrcode.react',
    license: 'ISC License',
    copyright: '© Paul O’Shannessy',
  },
];

export const OpenSourceLicensesDialog: React.FC<OpenSourceLicensesDialogProps> = ({
  isOpen,
  onClose,
}) => (
  <ModalShell
    isOpen={isOpen}
    onClose={onClose}
    title="Open-source licenses"
    footer={
      <button
        type="button"
        onClick={onClose}
        className="h-10 rounded-full bg-[var(--m3-primary)] px-5 text-sm font-medium text-[var(--m3-on-primary)]"
      >
        Close
      </button>
    }
  >
    <div className="flex flex-col gap-2">
      <p className="mb-1 text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
        This software is provided &ldquo;as is&rdquo;, without warranty of any kind, express or implied. Individual components are governed by their respective licenses below.
      </p>
      {OSS_LICENSES.map((pkg) => (
        <div
          key={pkg.name}
          className="rounded-2xl bg-[var(--m3-surface-container-lowest)] px-4 py-3 dark:bg-[var(--m3-surface-container-high)]"
        >
          <div className="text-sm font-semibold text-[var(--m3-on-surface)]">{pkg.name}</div>
          <div className="mt-0.5 text-xs font-medium text-[var(--m3-primary)]">{pkg.license}</div>
          <div className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)]">{pkg.copyright}</div>
        </div>
      ))}
    </div>
  </ModalShell>
);
