import React from 'react';
import { Copy, ExternalLink, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ExpressiveBottomSheet } from './ExpressiveUI';

interface QrCodeShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  onCopyUrl: () => void;
  onOpenExternal: () => void;
}

export const QrCodeShareSheet: React.FC<QrCodeShareSheetProps> = ({
  isOpen,
  onClose,
  url,
  onCopyUrl,
  onOpenExternal,
}) => {
  return (
    <ExpressiveBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      backMode
      title="Share via QR Code"
      subtitle="Scan to open on another device"
      icon={<QrCode size={18} />}
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col items-center gap-4 pt-2">
        <div className="flex items-center justify-center rounded-[28px] bg-white p-6 shadow-sm">
          {url ? (
            <QRCodeSVG value={url} size={220} level="M" includeMargin={false} />
          ) : (
            <div className="flex h-[220px] w-[220px] items-center justify-center text-sm text-neutral-500">
              No active URL
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-3 rounded-[24px] bg-[var(--m3-surface-container-lowest)] p-4 dark:bg-[var(--m3-surface-container-high)]">
          <div className="break-all text-center text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
            {url}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onCopyUrl}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--m3-primary-container)] px-4 text-sm font-medium text-[var(--m3-on-primary-container)] transition-transform hover:opacity-95 active:scale-95 whitespace-nowrap"
            >
              <Copy size={16} />
              Copy URL
            </button>
            <button
              type="button"
              onClick={onOpenExternal}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--m3-primary)] px-4 text-sm font-medium text-[var(--m3-on-primary)] transition-transform hover:opacity-95 active:scale-95 whitespace-nowrap"
            >
              <ExternalLink size={16} />
              Open External
            </button>
          </div>
        </div>
      </div>
    </ExpressiveBottomSheet>
  );
};
