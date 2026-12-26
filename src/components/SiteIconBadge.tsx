import React from 'react';
import { Globe } from 'lucide-react';
import { displayTitleForUrl } from '../utils/url';

interface SiteIconBadgeProps {
  url: string | null;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 rounded-lg text-xs',
  md: 'h-10 w-10 rounded-xl text-sm',
  lg: 'h-12 w-12 rounded-2xl text-base',
};

const ICON_SIZES = {
  sm: 16,
  md: 20,
  lg: 24,
};

export const SiteIconBadge: React.FC<SiteIconBadgeProps> = ({
  url,
  title,
  size = 'md',
}) => {
  const initial = (title?.trim() || (url ? displayTitleForUrl(url) : 'A')).charAt(0).toUpperCase();

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold ${SIZE_CLASSES[size]}`}
      aria-hidden="true"
    >
      {url ? <span>{initial}</span> : <Globe size={ICON_SIZES[size]} />}
    </div>
  );
};
