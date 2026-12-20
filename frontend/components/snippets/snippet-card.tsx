"use client";

import { Check, Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib";
import type { Snippet, SnippetSearchResult } from "@/services";

interface SnippetCardProps {
  snippet: Snippet | SnippetSearchResult;
  onRequestDelete: (snippet: Snippet) => void;
  onSelectCategory?: (category: string) => void;
}

function hasSimilarity(
  snippet: Snippet | SnippetSearchResult,
): snippet is SnippetSearchResult {
  return "similarity" in snippet && typeof snippet.similarity === "number";
}

export function SnippetCard({
  snippet,
  onRequestDelete,
  onSelectCategory,
}: SnippetCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet.content);
      setCopied(true);
      toast.success("Copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copy failed");
    }
  };

  const similarityPercent = hasSimilarity(snippet)
    ? Math.max(0, Math.min(100, Math.round(snippet.similarity * 100)))
    : null;

  return (
    <article className="group flex h-full flex-col rounded-lg border border-border bg-card transition hover:border-emerald-500/40">
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate font-mono text-xs font-semibold text-foreground">
            {snippet.title}
          </h3>
          <button
            type="button"
            onClick={() => onSelectCategory?.(snippet.category)}
            className="shrink-0 rounded border border-border bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition hover:text-foreground"
          >
            {snippet.category}
          </button>
          {similarityPercent !== null && (
            <span
              className={cn(
                "shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium",
                similarityPercent >= 65
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : similarityPercent >= 45
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {similarityPercent}%
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleCopy}
            aria-label="Copy snippet"
            className="h-7 w-7 rounded text-muted-foreground hover:text-foreground"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-500" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onRequestDelete(snippet)}
            aria-label="Delete snippet"
            className="h-7 w-7 rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        title="Click to copy"
        className="w-full cursor-pointer bg-zinc-950 px-3.5 py-3 text-left font-mono text-xs leading-relaxed text-zinc-100 transition hover:bg-zinc-900"
      >
        <pre className="max-h-40 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-all">
          <code>{snippet.content}</code>
        </pre>
      </button>

      <div className="flex flex-1 flex-col justify-between gap-2.5 px-3.5 py-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {snippet.explanation_my}
        </p>

        {snippet.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {snippet.tags.map((tag) => (
              <span
                key={tag}
                className="font-mono text-[10px] text-emerald-600/80 dark:text-emerald-400/80"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
