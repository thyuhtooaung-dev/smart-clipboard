"use client";

import { Command } from "cmdk";
import { Copy, Loader2, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { useDebounce } from "@/hooks";
import { snippetService } from "@/services";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query.trim(), 300);

  const { data: results, isLoading } = useSWR(
    open
      ? debouncedQuery
        ? ["cmdk-search", debouncedQuery]
        : ["cmdk-all"]
      : null,
    () =>
      debouncedQuery
        ? snippetService.search(debouncedQuery, 8)
        : snippetService.findAll(),
    {
      keepPreviousData: true,
    },
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      } else if (event.key === "Escape" && open) {
        onOpenChange(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const handleCopy = async (content: string, title: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success(`"${title}" ကို clipboard ထဲ copy ကူးပြီးပါပြီ!`);
      onOpenChange(false);
      setQuery("");
    } catch {
      toast.error("Copy ကူး၍ မရပါ။");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quick snippet search"
    >
      <button
        type="button"
        aria-label="Close quick search"
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 -z-10 cursor-default"
      />

      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <Command shouldFilter={false}>
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            {isLoading ? (
              <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
            ) : (
              <Search className="size-4 shrink-0 text-muted-foreground" />
            )}
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search snippets semantically (Burmese / English)..."
              className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
              {isLoading ? "Searching..." : "No matching snippets found."}
            </Command.Empty>

            {(results ?? []).map((item) => (
              <Command.Item
                key={item.id}
                value={item.id}
                onSelect={() => handleCopy(item.content, item.title)}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-accent"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-foreground">
                      {item.title}
                    </span>
                    <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-secondary-foreground">
                      {item.category}
                    </span>
                  </div>
                  <p className="truncate font-mono text-xs text-muted-foreground">
                    {item.content}
                  </p>
                </div>

                <Copy className="size-3.5 shrink-0 text-muted-foreground" />
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
