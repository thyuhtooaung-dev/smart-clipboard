"use client";

interface StatusBarProps {
  visibleCount: number;
  totalCount: number;
  activeLabel: string;
  isSearchMode: boolean;
}

export function StatusBar({
  visibleCount,
  totalCount,
  activeLabel,
  isSearchMode,
}: StatusBarProps) {
  return (
    <footer className="flex h-7 shrink-0 items-center justify-between gap-4 border-t border-border bg-sidebar px-3 font-mono text-[11px] text-muted-foreground">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5 text-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          {activeLabel}
        </span>
        <span>
          {visibleCount}/{totalCount}
        </span>
        {isSearchMode && (
          <span className="rounded bg-primary/15 px-1.5 py-px text-[10px] text-primary">
            hybrid search
          </span>
        )}
      </div>

      <div className="hidden items-center gap-3 md:flex">
        <span>
          <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
            ↑↓
          </kbd>{" "}
          move
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
            ⏎
          </kbd>{" "}
          copy
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
            /
          </kbd>{" "}
          search
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
            n
          </kbd>{" "}
          new
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
            p
          </kbd>{" "}
          pin
        </span>
        <span>
          <kbd className="rounded border border-border bg-background px-1 py-px text-[10px]">
            e
          </kbd>{" "}
          edit
        </span>
      </div>
    </footer>
  );
}
