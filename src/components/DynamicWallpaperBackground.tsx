import React from 'react';

interface DynamicWallpaperBackgroundProps {
  customBackgroundUrl: string | null;
  dimOverlayAlpha?: number;
}

export const DynamicWallpaperBackground: React.FC<DynamicWallpaperBackgroundProps> = ({
  customBackgroundUrl,
  dimOverlayAlpha = 0.16,
}) => {
  if (customBackgroundUrl) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={customBackgroundUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-[var(--m3-surface)]"
          style={{ opacity: dimOverlayAlpha }}
        />
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--m3-secondary-container) 82%, var(--m3-surface)) 0%, color-mix(in srgb, var(--m3-tertiary-container) 74%, var(--m3-surface)) 48%, color-mix(in srgb, var(--m3-primary-container) 82%, var(--m3-surface)) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 22% 18%, color-mix(in srgb, var(--m3-primary-container) 55%, transparent) 0%, transparent 56%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 82% 84%, color-mix(in srgb, var(--m3-tertiary-container) 45%, transparent) 0%, transparent 50%)',
        }}
      />
    </div>
  );
};
