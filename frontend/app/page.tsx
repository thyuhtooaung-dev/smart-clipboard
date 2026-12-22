"use client";

import { Clock, Hash, Layers, Loader2, Pin, Terminal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { DeleteConfirmation } from "@/components/dialogs/delete-confirmation";
import { HeaderBar } from "@/components/layout/header-bar";
import { StatusBar } from "@/components/layout/status-bar";
import { Loading } from "@/components/loading/loading";
import { CommandPalette } from "@/components/snippets/command-palette";
import { SnippetDetailPane } from "@/components/snippets/snippet-detail-pane";
import { SnippetListRow } from "@/components/snippets/snippet-list-row";
import { SnippetModal } from "@/components/snippets/snippet-modal";
import { useDebounce } from "@/hooks/use-debounce";
import { getAuthToken } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/schemas/auth.schema";
import { authService } from "@/services/auth/auth.service";
import { snippetService } from "@/services/snippets/snippet.service";
import type {
  Snippet,
  UpdateSnippetPayload,
} from "@/services/snippets/snippet.types";
import { getErrorMessage } from "@/utils/error-handler";
import { extractVariables } from "@/utils/template-vars";

type SidebarFilter =
  | { type: "all" }
  | { type: "pinned" }
  | { type: "recent" }
  | { type: "category"; value: string }
  | { type: "tag"; value: string };

export default function HomePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<SidebarFilter>({ type: "all" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSnippet, setEditingSnippet] = useState<Snippet | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Snippet | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    authService
      .me()
      .then((user) => {
        setCurrentUser(user);
        setIsCheckingAuth(false);
      })
      .catch(() => {
        authService.logout();
        router.replace("/login");
      });
  }, [router]);

  const handleLogout = useCallback(() => {
    authService.logout();
    setCurrentUser(null);
    router.replace("/login");
  }, [router]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(searchQuery.trim(), 350);
  const isSearchMode = debouncedQuery.length > 0;

  const {
    data: allSnippets = [],
    isLoading: isLoadingAll,
    error: allError,
    mutate: mutateAll,
  } = useSWR(currentUser ? ["snippets", currentUser.id] : null, () =>
    snippetService.findAll(),
  );

  const {
    data: searchResults = [],
    isLoading: isLoadingSearch,
    isValidating: isValidatingSearch,
    error: searchError,
    mutate: mutateSearch,
  } = useSWR(
    currentUser && isSearchMode
      ? ["snippets-search", currentUser.id, debouncedQuery]
      : null,
    () => snippetService.search(debouncedQuery, 20),
    { keepPreviousData: true },
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of allSnippets) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [allSnippets]);

  const topTags = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of allSnippets) {
      for (const tag of item.tags) {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12);
  }, [allSnippets]);

  const pinnedCount = useMemo(
    () => allSnippets.filter((s) => s.isPinned).length,
    [allSnippets],
  );

  const displayedSnippets = useMemo(() => {
    let list = [...(isSearchMode ? searchResults : allSnippets)];

    if (filter.type === "pinned") {
      list = list.filter((item) => item.isPinned);
    } else if (filter.type === "category") {
      list = list.filter((item) => item.category === filter.value);
    } else if (filter.type === "tag") {
      list = list.filter((item) => item.tags.includes(filter.value));
    } else if (filter.type === "recent") {
      list.sort((a, b) => {
        const aTime = new Date(a.lastUsedAt ?? a.createdAt).getTime();
        const bTime = new Date(b.lastUsedAt ?? b.createdAt).getTime();
        return bTime - aTime;
      });
    }

    if (!isSearchMode && filter.type !== "recent") {
      list.sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return (b.copyCount ?? 0) - (a.copyCount ?? 0);
      });
    }

    return list;
  }, [isSearchMode, searchResults, allSnippets, filter]);

  useEffect(() => {
    if (displayedSnippets.length === 0) {
      setSelectedId(null);
      return;
    }
    const stillExists = displayedSnippets.some((s) => s.id === selectedId);
    if (!stillExists) {
      setSelectedId(displayedSnippets[0].id);
    }
  }, [displayedSnippets, selectedId]);

  const selectedSnippet = useMemo(
    () => displayedSnippets.find((s) => s.id === selectedId) ?? null,
    [displayedSnippets, selectedId],
  );

  const refreshData = useCallback(async () => {
    await mutateAll();
    if (isSearchMode) {
      await mutateSearch();
    }
  }, [mutateAll, mutateSearch, isSearchMode]);

  const handleRecordCopy = useCallback(
    async (snippet: Snippet) => {
      toast.success("Copied");
      try {
        await snippetService.recordCopy(snippet.id);
        await refreshData();
      } catch {}
    },
    [refreshData],
  );

  const handleCreate = async (content: string) => {
    setIsSubmitting(true);
    try {
      const created = await snippetService.create(content);
      toast.success(`Saved: ${created.title}`);
      await refreshData();
      setSelectedId(created.id);
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (id: string, payload: UpdateSnippetPayload) => {
    setIsSubmitting(true);
    try {
      await snippetService.update(id, payload);
      toast.success("Updated");
      await refreshData();
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = useCallback(
    async (snippet: Snippet) => {
      try {
        const updated = await snippetService.togglePin(snippet.id);
        toast.success(updated.isPinned ? "Pinned" : "Unpinned");
        await refreshData();
      } catch (error) {
        toast.error(getErrorMessage(error));
      }
    },
    [refreshData],
  );

  const handleReanalyze = useCallback(
    async (snippet: Snippet) => {
      setIsReanalyzing(true);
      try {
        await snippetService.reanalyze(snippet.id);
        toast.success("Re-analyzed");
        await refreshData();
      } catch (error) {
        toast.error(getErrorMessage(error));
      } finally {
        setIsReanalyzing(false);
      }
    },
    [refreshData],
  );

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await snippetService.remove(pendingDelete.id);
      toast.success(`Deleted: ${pendingDelete.title}`);
      setPendingDelete(null);
      await refreshData();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const openNewModal = useCallback(() => {
    setEditingSnippet(null);
    setIsModalOpen(true);
  }, []);

  const openEditModal = useCallback((snippet: Snippet) => {
    setEditingSnippet(snippet);
    setIsModalOpen(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n") {
        event.preventDefault();
        openNewModal();
        return;
      }

      if (isModalOpen || isCommandOpen || pendingDelete) return;

      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (isTyping) return;

      if (event.key === "/") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === "n") {
        event.preventDefault();
        openNewModal();
      } else if (event.key === "p" && selectedSnippet) {
        event.preventDefault();
        void handleTogglePin(selectedSnippet);
      } else if (event.key === "e" && selectedSnippet) {
        event.preventDefault();
        openEditModal(selectedSnippet);
      } else if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault();
        const idx = displayedSnippets.findIndex((s) => s.id === selectedId);
        const next = displayedSnippets[idx + 1];
        if (next) setSelectedId(next.id);
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault();
        const idx = displayedSnippets.findIndex((s) => s.id === selectedId);
        const prev = displayedSnippets[idx - 1];
        if (prev) setSelectedId(prev.id);
      } else if (event.key === "Enter" && selectedSnippet) {
        if (extractVariables(selectedSnippet.content).length > 0) {
          toast.info("Fill variables in the detail pane first");
          return;
        }
        event.preventDefault();
        void navigator.clipboard
          .writeText(selectedSnippet.content)
          .then(() => handleRecordCopy(selectedSnippet))
          .catch(() => toast.error("Copy failed"));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isModalOpen,
    isCommandOpen,
    pendingDelete,
    displayedSnippets,
    selectedId,
    selectedSnippet,
    openNewModal,
    openEditModal,
    handleTogglePin,
    handleRecordCopy,
  ]);

  const activeError = isSearchMode ? searchError : allError;
  const isBusyLoading = isSearchMode
    ? isLoadingSearch || isValidatingSearch
    : isLoadingAll;

  const activeLabel =
    filter.type === "all"
      ? "all"
      : filter.type === "pinned"
        ? "pinned"
        : filter.type === "recent"
          ? "recent"
          : filter.type === "category"
            ? filter.value
            : `#${filter.value}`;

  if (isCheckingAuth || !currentUser) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loading label="authenticating..." />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <HeaderBar
        totalCount={allSnippets.length}
        userName={currentUser.name}
        onOpenCommandPalette={() => setIsCommandOpen(true)}
        onOpenNewSnippet={openNewModal}
        onLogout={handleLogout}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside className="hidden w-52 shrink-0 flex-col overflow-y-auto border-r border-border bg-sidebar p-2.5 md:flex">
          <div className="space-y-0.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => setFilter({ type: "all" })}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 transition",
                filter.type === "all"
                  ? "bg-sidebar-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <Layers className="size-3.5" />
                all
              </span>
              <span className="text-[10px] opacity-70">
                {allSnippets.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilter({ type: "pinned" })}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 transition",
                filter.type === "pinned"
                  ? "bg-sidebar-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <Pin className="size-3.5" />
                pinned
              </span>
              <span className="text-[10px] opacity-70">{pinnedCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter({ type: "recent" })}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 transition",
                filter.type === "recent"
                  ? "bg-sidebar-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <Clock className="size-3.5" />
                recent
              </span>
            </button>
          </div>

          {categoryCounts.length > 0 && (
            <div className="mt-5 space-y-1">
              <p className="px-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">
                categories
              </p>
              <div className="space-y-0.5 font-mono text-xs">
                {categoryCounts.map(([category, count]) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() =>
                      setFilter({ type: "category", value: category })
                    }
                    className={cn(
                      "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition",
                      filter.type === "category" && filter.value === category
                        ? "bg-sidebar-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground",
                    )}
                  >
                    <span className="truncate">{category}</span>
                    <span className="text-[10px] opacity-70">{count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {topTags.length > 0 && (
            <div className="mt-5 space-y-1.5">
              <p className="px-2.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">
                tags
              </p>
              <div className="flex flex-wrap gap-1 px-1.5">
                {topTags.map(([tag]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setFilter({ type: "tag", value: tag })}
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[10px] transition",
                      filter.type === "tag" && filter.value === tag
                        ? "border-primary/50 bg-primary/15 text-primary"
                        : "border-border/70 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Hash className="size-2.5" />
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <section className="flex w-full shrink-0 flex-col border-r border-border bg-background md:w-80 lg:w-96">
          <div className="border-b border-border p-2.5">
            <div className="relative flex items-center rounded-md border border-input bg-card transition focus-within:border-ring">
              <span className="pointer-events-none pl-2.5 font-mono text-xs text-primary">
                {isSearchMode && (isLoadingSearch || isValidatingSearch) ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <span>&gt;</span>
                )}
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="search commands..."
                className="h-8 w-full bg-transparent px-2 pr-7 font-mono text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-1.5 flex size-5 items-center justify-center rounded text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {activeError ? (
              <div className="p-4 text-center font-mono text-xs text-destructive">
                {getErrorMessage(activeError)}
              </div>
            ) : isBusyLoading && displayedSnippets.length === 0 ? (
              <Loading label={isSearchMode ? "searching..." : "loading..."} />
            ) : displayedSnippets.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-14 text-center font-mono text-muted-foreground">
                <Terminal className="size-5 opacity-50" />
                <p className="text-xs">
                  {isSearchMode ? "no matches" : "empty"}
                </p>
              </div>
            ) : (
              displayedSnippets.map((snippet) => (
                <SnippetListRow
                  key={snippet.id}
                  snippet={snippet}
                  isSelected={snippet.id === selectedId}
                  onSelect={() => setSelectedId(snippet.id)}
                  onQuickCopy={handleRecordCopy}
                />
              ))
            )}
          </div>
        </section>

        <main className="hidden min-w-0 flex-1 bg-background md:block">
          <SnippetDetailPane
            key={selectedSnippet?.id ?? "empty"}
            snippet={selectedSnippet}
            isReanalyzing={isReanalyzing}
            onCopy={handleRecordCopy}
            onTogglePin={handleTogglePin}
            onEdit={openEditModal}
            onReanalyze={handleReanalyze}
            onDelete={setPendingDelete}
            onSelectCategory={(category) =>
              setFilter({ type: "category", value: category })
            }
            onSelectTag={(tag) => setFilter({ type: "tag", value: tag })}
          />
        </main>
      </div>

      <StatusBar
        visibleCount={displayedSnippets.length}
        totalCount={allSnippets.length}
        activeLabel={activeLabel}
        isSearchMode={isSearchMode}
      />

      <SnippetModal
        open={isModalOpen}
        editingSnippet={editingSnippet}
        isSubmitting={isSubmitting}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <CommandPalette open={isCommandOpen} onOpenChange={setIsCommandOpen} />

      <DeleteConfirmation
        open={pendingDelete !== null}
        isDeleting={isDeleting}
        title={pendingDelete ? `Delete "${pendingDelete.title}"?` : undefined}
        description="This action cannot be undone."
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
