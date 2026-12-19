"use client";

import { Loader2, Search, X } from "lucide-react";

interface SemanticSearchBarProps {
  value: string;
  isSearching: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
}

export function SemanticSearchBar({
  value,
  isSearching,
  onChange,
  onClear,
}: SemanticSearchBarProps) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted-foreground">
        {isSearching ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Search className="size-4" />
        )}
      </div>

      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder='Semantic search in Burmese or English (e.g., "ဖုန်းချိတ်ထားလား စစ်တဲ့ command")'
        className="h-11 w-full rounded-xl border border-input bg-card pl-10 pr-10 text-sm text-foreground shadow-xs outline-none transition placeholder:text-muted-foreground/75 focus:border-ring focus:ring-2 focus:ring-ring/20"
      />

      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute inset-y-0 right-2.5 my-auto flex size-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
