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

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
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
      toast.success("Clipboard ထဲသို့ copy ကူးပြီးပါပြီ!");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy ကူး၍ မရပါ။");
    }
  };

  const similarityPercent = hasSimilarity(snippet)
    ? Math.max(0, Math.min(100, Math.round(snippet.similarity * 100)))
    : null;

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-xs transition hover:border-ring/50 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectCategory?.(snippet.category)}
              className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-secondary-foreground transition hover:bg-accent"
            >
              {snippet.category}
            </button>

            {similarityPercent !== null && (
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium",
                  similarityPercent >= 65
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : similarityPercent >= 45
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      : "border-border bg-muted text-muted-foreground",
                )}
              >
                {similarityPercent}% match
              </span>
            )}
          </div>

          <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
            {snippet.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleCopy}
            aria-label="Copy snippet"
          >
            {copied ? (
              <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="size-4" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onRequestDelete(snippet)}
            aria-label="Delete snippet"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="relative mt-3 overflow-hidden rounded-xl border border-border/80 bg-zinc-950 text-zinc-100">
        <pre className="max-h-48 overflow-x-auto overflow-y-auto p-3.5 font-mono text-xs leading-relaxed">
          <code>{snippet.content}</code>
        </pre>
      </div>

      <p className="mt-3.5 flex-1 text-sm leading-relaxed text-muted-foreground">
        {snippet.explanation_my}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
        <div className="flex flex-wrap gap-1.5">
          {snippet.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
            >
              #{tag}
            </span>
          ))}
        </div>

        <span className="text-[11px] text-muted-foreground">
          {formatDate(snippet.createdAt)}
        </span>
      </div>
    </article>
  );
}
