"use client";

import { Check, Copy, Pin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type {
  Snippet,
  SnippetSearchResult,
} from "@/services/snippets/snippet.types";
import { extractVariables } from "@/utils/template-vars";

interface SnippetListRowProps {
  snippet: Snippet | SnippetSearchResult;
  isSelected: boolean;
  onSelect: () => void;
  onQuickCopy: (snippet: Snippet) => void;
}

function hasSimilarity(
  snippet: Snippet | SnippetSearchResult,
): snippet is SnippetSearchResult {
  return "similarity" in snippet && typeof snippet.similarity === "number";
}

export function SnippetListRow({
  snippet,
  isSelected,
  onSelect,
  onQuickCopy,
}: SnippetListRowProps) {
  const [copied, setCopied] = useState(false);

  const firstLine = snippet.content.split("\n")[0] ?? snippet.content;
  const hasVars = extractVariables(snippet.content).length > 0;
  const similarityPercent = hasSimilarity(snippet)
    ? Math.max(0, Math.min(100, Math.round(snippet.similarity * 100)))
    : null;

  const handleCopyClick = async (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();
    if (hasVars) {
      onSelect();
      toast.info("Fill variables on the right pane before copying");
      return;
    }
    try {
      await navigator.clipboard.writeText(snippet.content);
      setCopied(true);
      onQuickCopy(snippet);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div
      className={cn(
        "group relative flex w-full cursor-pointer items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5 text-left transition",
        isSelected
          ? "bg-accent/90 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
          : "hover:bg-accent/40",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="min-w-0 flex-1 space-y-1 text-left outline-none"
      >
        <div className="flex items-center gap-1.5">
          {snippet.isPinned && (
            <Pin className="size-3 shrink-0 fill-primary text-primary" />
          )}
          <span className="truncate font-mono text-xs font-medium text-foreground">
            {snippet.title}
          </span>
          {hasVars && (
            <span className="shrink-0 rounded bg-amber-500/15 px-1 py-px font-mono text-[9px] text-amber-600 dark:text-amber-400">
              vars
            </span>
          )}
        </div>

        <p className="truncate font-mono text-[11px] text-muted-foreground">
          <span className="mr-1 text-primary/70">$</span>
          {firstLine}
        </p>

        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground/80">
          <span>{snippet.category}</span>
          {(snippet.copyCount ?? 0) > 0 && <span>· {snippet.copyCount}×</span>}
          {similarityPercent !== null && (
            <span
              className={cn(
                "rounded px-1 py-px font-medium",
                similarityPercent >= 65
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
              )}
            >
              {similarityPercent}%
            </span>
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={handleCopyClick}
        aria-label="Copy command"
        className="flex size-7 shrink-0 items-center justify-center rounded border border-transparent text-muted-foreground opacity-0 transition hover:border-border hover:bg-background hover:text-foreground group-hover:opacity-100 focus:opacity-100"
      >
        {copied ? (
          <Check className="size-3.5 text-emerald-500" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </button>
    </div>
  );
}
