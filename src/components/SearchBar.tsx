import React, { useEffect, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';

interface SearchBarProps {
  initialQuery?: string;
  onNavigate: (query: string) => void;
  placeholder?: string;
  compact?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  initialQuery = '',
  onNavigate,
  placeholder = 'Address or search',
  compact = false,
}) => {
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onNavigate(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex w-full items-center gap-2 rounded-full bg-[var(--m3-surface-container-lowest)]/92 shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-[var(--m3-primary)] dark:bg-[var(--m3-surface-container-high)]/92 ${
        compact ? 'h-12 px-3' : 'h-14 px-4 max-w-2xl'
      }`}
    >
      <Search size={19} className="shrink-0 text-[var(--m3-on-surface-variant)]" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[15px] text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:outline-none"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery('')}
          aria-label="Clear address"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] transition-colors hover:bg-[var(--m3-surface-container-highest)]"
        >
          <X size={16} />
        </button>
      )}
      <button
        type="submit"
        aria-label="Go"
        className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] transition-transform hover:opacity-95 active:scale-95 ${
          compact ? 'h-9 px-3.5 text-sm font-medium' : 'h-10 w-10'
        }`}
      >
        {compact ? 'Go' : <ArrowRight size={18} />}
      </button>
    </form>
  );
};
