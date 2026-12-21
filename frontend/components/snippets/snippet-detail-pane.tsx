"use client";

import {
  Check,
  Copy,
  Pencil,
  Pin,
  RefreshCw,
  Terminal,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CodeBlock } from "@/components/snippets/code-block";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  Snippet,
  SnippetSearchResult,
} from "@/services/snippets/snippet.types";
import {
  applyVariables,
  detectLanguage,
  extractVariables,
} from "@/utils/template-vars";

interface SnippetDetailPaneProps {
  snippet: Snippet | SnippetSearchResult | null;
  isReanalyzing: boolean;
  onCopy: (snippet: Snippet, resolvedContent: string) => void;
  onTogglePin: (snippet: Snippet) => void;
  onEdit: (snippet: Snippet) => void;
  onReanalyze: (snippet: Snippet) => void;
  onDelete: (snippet: Snippet) => void;
  onSelectCategory: (category: string) => void;
  onSelectTag: (tag: string) => void;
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

function FormattedExplanation({ text }: { text: string }) {
  const lines = text.split("\n");

  return (
    <div className="space-y-1.5 rounded-lg border border-border/80 bg-card/60 px-4 py-3.5 text-[13.5px] leading-7 text-foreground/90">
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        const key = `${index}-${line.slice(0, 16)}`;

        if (!line) {
          return <div key={key} className="h-1" />;
        }

        if (line.startsWith("## ") || line.startsWith("### ")) {
          const heading = line.replace(/^#{2,3}\s+/, "");
          return (
            <h3
              key={key}
              className="pt-1 text-xs font-semibold tracking-wide text-primary first:pt-0"
            >
              {heading}
            </h3>
          );
        }

        if (line.startsWith("- ") || line.startsWith("• ")) {
          const itemText = line.slice(2).trim();
          return (
            <div key={key} className="flex items-start gap-2 pl-1">
              <span className="mt-2.5 size-1 shrink-0 rounded-full bg-primary/70" />
              <p className="min-w-0 flex-1">{itemText}</p>
            </div>
          );
        }

        return <p key={key}>{line}</p>;
      })}
    </div>
  );
}

export function SnippetDetailPane({
  snippet,
  isReanalyzing,
  onCopy,
  onTogglePin,
  onEdit,
  onReanalyze,
  onDelete,
  onSelectCategory,
  onSelectTag,
}: SnippetDetailPaneProps) {
  const [varValues, setVarValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const variables = useMemo(
    () => (snippet ? extractVariables(snippet.content) : []),
    [snippet],
  );

  const resolvedContent = useMemo(
    () => (snippet ? applyVariables(snippet.content, varValues) : ""),
    [snippet, varValues],
  );

  const language = useMemo(
    () =>
      snippet ? detectLanguage(snippet.content, snippet.language) : "bash",
    [snippet],
  );

  if (!snippet) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center font-mono text-muted-foreground">
        <Terminal className="size-6 opacity-50" />
        <p className="text-xs">select a command to inspect</p>
      </div>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(resolvedContent);
      setCopied(true);
      onCopy(snippet, resolvedContent);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Copy failed");
    }
  };

  const similarityPercent = hasSimilarity(snippet)
    ? Math.max(0, Math.min(100, Math.round(snippet.similarity * 100)))
    : null;

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => onSelectCategory(snippet.category)}
              className="rounded border border-border bg-muted px-2 py-0.5 text-muted-foreground transition hover:text-foreground"
            >
              {snippet.category}
            </button>
            <span className="rounded border border-border/70 bg-background px-2 py-0.5 text-muted-foreground">
              {language}
            </span>
            {similarityPercent !== null && (
              <span
                className={cn(
                  "rounded px-2 py-0.5 font-medium",
                  similarityPercent >= 65
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                )}
              >
                {similarityPercent}% match
                {hasSimilarity(snippet) && snippet.matchType
                  ? ` · ${snippet.matchType}`
                  : ""}
              </span>
            )}
          </div>

          <h1 className="font-mono text-base font-semibold tracking-tight text-foreground">
            {snippet.title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={snippet.isPinned ? "Unpin snippet" : "Pin snippet"}
            onClick={() => onTogglePin(snippet)}
            className={cn(
              "h-8 w-8 rounded-md",
              snippet.isPinned
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Pin className={cn("size-4", snippet.isPinned && "fill-current")} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Edit snippet"
            onClick={() => onEdit(snippet)}
            className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Re-analyze snippet"
            disabled={isReanalyzing}
            onClick={() => onReanalyze(snippet)}
            className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
          >
            <RefreshCw
              className={cn("size-4", isReanalyzing && "animate-spin")}
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Delete snippet"
            onClick={() => onDelete(snippet)}
            className="h-8 w-8 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="space-y-5 p-5">
        {variables.length > 0 && (
          <section className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5">
            <p className="mb-2.5 font-mono text-[11px] font-medium text-amber-600 dark:text-amber-400">
              variables
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {variables.map((name) => (
                <label key={name} className="block space-y-1">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {`{{${name}}}`}
                  </span>
                  <input
                    type="text"
                    value={varValues[name] ?? ""}
                    onChange={(event) =>
                      setVarValues((prev) => ({
                        ...prev,
                        [name]: event.target.value,
                      }))
                    }
                    placeholder={name}
                    className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border bg-muted/40 px-3.5 py-2">
            <span className="font-mono text-[11px] text-muted-foreground">
              {language}
            </span>
            <Button
              type="button"
              size="sm"
              onClick={handleCopy}
              className="h-7 gap-1.5 rounded-md px-2.5 font-mono text-[11px]"
            >
              {copied ? (
                <>
                  <Check className="size-3" />
                  copied
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  copy
                </>
              )}
            </Button>
          </div>
          <div className="p-0">
            <CodeBlock code={resolvedContent} language={language} />
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            explanation
          </h2>
          <FormattedExplanation text={snippet.explanation_my} />
        </section>

        {snippet.tags.length > 0 && (
          <section className="flex flex-wrap gap-1.5">
            {snippet.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(tag)}
                className="rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-primary/90 transition hover:border-primary/50 hover:bg-primary/10"
              >
                #{tag}
              </button>
            ))}
          </section>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-border/60 pt-4 font-mono text-[11px] text-muted-foreground">
          <span>copied {snippet.copyCount ?? 0} times</span>
          <span>added {formatDate(snippet.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
