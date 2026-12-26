import React, { useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';

interface ExpressiveBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  backMode?: boolean;
  headerActions?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const ExpressiveBottomSheet: React.FC<ExpressiveBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  backMode = false,
  headerActions,
  maxWidthClass = 'max-w-xl',
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Sheet'}
    >
      <div
        className="animate-sheet-fade absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div
        className={`animate-sheet-up relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] shadow-2xl sm:rounded-[28px] ${maxWidthClass}`}
      >
        <div className="flex shrink-0 justify-center pt-3 pb-1">
          <div className="h-1.5 w-10 rounded-full bg-[var(--m3-outline-variant)] opacity-80" />
        </div>

        {(title || headerActions) && (
          <div className="flex shrink-0 items-center gap-3 px-4 pt-2 pb-3 sm:px-5">
            <button
              type="button"
              onClick={onClose}
              aria-label={backMode ? 'Back' : 'Close'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] transition-colors hover:bg-[var(--m3-surface-container-highest)] active:scale-95"
            >
              {backMode ? <ArrowLeft size={20} /> : <X size={20} />}
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {icon && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                {title && (
                  <h2 className="font-display truncate text-lg font-semibold leading-tight text-[var(--m3-on-surface)]">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="truncate text-xs text-[var(--m3-on-surface-variant)]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {headerActions && <div className="flex shrink-0 items-center gap-1.5">{headerActions}</div>}
          </div>
        )}

        <div className="m3-scroll flex-1 overflow-y-auto px-4 pb-6 sm:px-5">{children}</div>
      </div>
    </div>
  );
};

interface ExpressiveListItemProps {
  headline: string;
  supportingText?: string;
  leadingIcon?: React.ReactNode;
  trailingContent?: React.ReactNode;
  onClick?: () => void;
  index: number;
  count: number;
  destructive?: boolean;
}

export const ExpressiveListItem: React.FC<ExpressiveListItemProps> = ({
  headline,
  supportingText,
  leadingIcon,
  trailingContent,
  onClick,
  index,
  count,
  destructive = false,
}) => {
  let radiusClass = 'rounded-[6px]';
  if (count === 1) {
    radiusClass = 'rounded-[24px]';
  } else if (index === 0) {
    radiusClass = 'rounded-t-[24px] rounded-b-[6px]';
  } else if (index === count - 1) {
    radiusClass = 'rounded-t-[6px] rounded-b-[24px]';
  }

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      className={`flex min-h-[60px] w-full items-center gap-3.5 bg-[var(--m3-surface-container-lowest)] px-4 py-3 text-left transition-colors dark:bg-[var(--m3-surface-container-high)] ${radiusClass} ${
        onClick
          ? 'cursor-pointer hover:bg-[var(--m3-surface-container)] active:scale-[0.995] dark:hover:bg-[var(--m3-surface-container-highest)]'
          : ''
      }`}
    >
      {leadingIcon && (
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            destructive
              ? 'bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)]'
              : 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
          }`}
        >
          {leadingIcon}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div
          className={`text-[15px] font-medium leading-snug ${
            destructive ? 'text-[var(--m3-error)]' : 'text-[var(--m3-on-surface)]'
          }`}
        >
          {headline}
        </div>
        {supportingText && (
          <div className="mt-0.5 text-xs leading-relaxed text-[var(--m3-on-surface-variant)] whitespace-pre-line">
            {supportingText}
          </div>
        )}
      </div>

      {trailingContent && <div className="shrink-0">{trailingContent}</div>}
    </div>
  );
};

interface ExpressiveSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
}

export const ExpressiveSwitch: React.FC<ExpressiveSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={(e) => {
      e.stopPropagation();
      onChange(!checked);
    }}
    className={`relative inline-flex h-8 w-[52px] shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
      checked
        ? 'border-[var(--m3-primary)] bg-[var(--m3-primary)]'
        : 'border-[var(--m3-outline)] bg-[var(--m3-surface-container-highest)]'
    }`}
  >
    <span
      className={`inline-block rounded-full transition-all duration-200 ${
        checked
          ? 'h-6 w-6 translate-x-[22px] bg-[var(--m3-on-primary)]'
          : 'h-4 w-4 translate-x-1 bg-[var(--m3-outline)]'
      }`}
    />
  </button>
);
