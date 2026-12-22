"use client";

import { LogOut, Moon, Plus, Search, Sun, Terminal } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface HeaderBarProps {
  totalCount: number;
  userName?: string;
  onOpenCommandPalette: () => void;
  onOpenNewSnippet: () => void;
  onLogout?: () => void;
}

export function HeaderBar({
  totalCount,
  userName,
  onOpenCommandPalette,
  onOpenNewSnippet,
  onLogout,
}: HeaderBarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-sidebar px-4">
      <div className="flex items-center gap-2 font-mono">
        <Terminal className="size-4 text-primary" />
        <span className="text-sm font-semibold tracking-tight text-foreground">
          smart-clipboard
        </span>
        <span className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {totalCount}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenCommandPalette}
          className="h-7 gap-2 rounded-md border-border bg-background px-2.5 font-mono text-[11px] text-muted-foreground hover:text-foreground"
        >
          <Search className="size-3" />
          <span className="hidden sm:inline">quick find</span>
          <kbd className="hidden rounded border border-border bg-muted px-1 py-px text-[10px] sm:inline-block">
            Ctrl K
          </kbd>
        </Button>

        <Button
          type="button"
          size="sm"
          onClick={onOpenNewSnippet}
          className="h-7 gap-1 rounded-md px-2.5 font-mono text-[11px] font-medium"
        >
          <Plus className="size-3.5" />
          <span>new</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground"
        >
          {isDark ? (
            <Sun className="size-3.5" />
          ) : (
            <Moon className="size-3.5" />
          )}
        </Button>

        {userName && onLogout && (
          <div className="ml-1 flex items-center gap-1 border-l border-border pl-2">
            <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
              {userName}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Sign out"
              onClick={onLogout}
              className="h-7 w-7 rounded-md text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
