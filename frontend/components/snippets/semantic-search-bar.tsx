"use client";

import { Loader2, X } from "lucide-react";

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
    <div className="relative flex items-center rounded-lg border border-border bg-card transition focus-within:border-emerald-500/60">
      <span className="pointer-events-none pl-3 font-mono text-sm text-emerald-500">
        {isSearching ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <span>&gt;</span>
        )}
      </span>

      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="search commands..."
        className="h-10 w-full bg-transparent px-2.5 pr-9 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
      />

      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className="absolute right-2 flex size-6 items-center justify-center rounded text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
