"use client";

import { Sparkles, Terminal } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { DeleteConfirmation } from "@/components/dialogs/delete-confirmation";
import { HeaderBar } from "@/components/layout/header-bar";
import { PageContainer } from "@/components/layout/page-container";
import { Loading } from "@/components/loading/loading";
import { CommandPalette } from "@/components/snippets/command-palette";
import { SemanticSearchBar } from "@/components/snippets/semantic-search-bar";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { SnippetForm } from "@/components/snippets/snippet-form";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { snippetService } from "@/services/snippets/snippet.service";
import type { Snippet } from "@/services/snippets/snippet.types";
import { getErrorMessage } from "@/utils/error-handler";

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Snippet | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedQuery = useDebounce(searchQuery.trim(), 400);
  const isSearchMode = debouncedQuery.length > 0;

  const {
    data: allSnippets = [],
    isLoading: isLoadingAll,
    error: allError,
    mutate: mutateAll,
  } = useSWR(["snippets"], () => snippetService.findAll());

  const {
    data: searchResults = [],
    isLoading: isLoadingSearch,
    isValidating: isValidatingSearch,
    error: searchError,
    mutate: mutateSearch,
  } = useSWR(
    isSearchMode ? ["snippets-search", debouncedQuery] : null,
    () => snippetService.search(debouncedQuery, 12),
    { keepPreviousData: true },
  );

  const categories = useMemo(() => {
    const unique = new Set(allSnippets.map((item) => item.category));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [allSnippets]);

  const displayedSnippets = useMemo(() => {
    const source = isSearchMode ? searchResults : allSnippets;
    if (!selectedCategory) return source;
    return source.filter((item) => item.category === selectedCategory);
  }, [isSearchMode, searchResults, allSnippets, selectedCategory]);

  const handleCreate = async (content: string) => {
    setIsCreating(true);
    try {
      const created = await snippetService.create(content);
      toast.success(`"${created.title}" ကို သိမ်းဆည်းပြီးပါပြီ!`);
      await mutateAll();
      if (isSearchMode) {
        await mutateSearch();
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await snippetService.remove(pendingDelete.id);
      toast.success(`"${pendingDelete.title}" ကို ဖျက်ပြီးပါပြီ။`);
      setPendingDelete(null);
      await mutateAll();
      if (isSearchMode) {
        await mutateSearch();
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const activeError = isSearchMode ? searchError : allError;
  const isBusyLoading = isSearchMode
    ? isLoadingSearch || isValidatingSearch
    : isLoadingAll;

  return (
    <div className="flex min-h-screen flex-col bg-muted/25">
      <HeaderBar
        totalCount={allSnippets.length}
        onOpenCommandPalette={() => setIsCommandOpen(true)}
      />

      <PageContainer className="space-y-6">
        <SnippetForm onCreate={handleCreate} isSubmitting={isCreating} />

        <section className="space-y-3">
          <SemanticSearchBar
            value={searchQuery}
            isSearching={
              isSearchMode && (isLoadingSearch || isValidatingSearch)
            }
            onChange={setSearchQuery}
            onClear={() => setSearchQuery("")}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition",
                  selectedCategory === null
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                All ({allSnippets.length})
              </button>

              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    setSelectedCategory(
                      selectedCategory === category ? null : category,
                    )
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition",
                    selectedCategory === category
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {category}
                </button>
              ))}
            </div>

            {isSearchMode && (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="size-3.5 text-emerald-500" />
                Semantic results ranked by cosine similarity
              </span>
            )}
          </div>
        </section>

        {activeError ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p className="text-sm font-medium text-destructive">
              {getErrorMessage(activeError)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Backend (`npm run start:dev`) နဲ့ Ollama running ဖြစ်မဖြစ် စစ်ပေးပါ။
            </p>
          </div>
        ) : isBusyLoading && displayedSnippets.length === 0 ? (
          <Loading
            label={
              isSearchMode
                ? "Semantic search လုပ်နေပါတယ်..."
                : "Snippets တွေကို ရယူနေပါတယ်..."
            }
          />
        ) : displayedSnippets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Terminal className="size-5" />
            </div>
            <h3 className="text-sm font-semibold">
              {isSearchMode ? "ကိုက်ညီတဲ့ snippet မတွေ့သေးပါဘူး" : "Snippet မရှိသေးပါဘူး"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              {isSearchMode
                ? "တခြား မြန်မာ သို့မဟုတ် အင်္ဂလိပ် keyword နဲ့ ထပ်ရှာကြည့်ပါ။"
                : "အပေါ်က box ထဲမှာ command သို့မဟုတ် code snippet တစ်ခု paste ထည့်ပြီး စတင်လိုက်ပါ။"}
            </p>
          </div>
        ) : (
          <section className="grid gap-4 md:grid-cols-2">
            {displayedSnippets.map((snippet) => (
              <SnippetCard
                key={snippet.id}
                snippet={snippet}
                onRequestDelete={setPendingDelete}
                onSelectCategory={(cat) => setSelectedCategory(cat)}
              />
            ))}
          </section>
        )}
      </PageContainer>

      <CommandPalette open={isCommandOpen} onOpenChange={setIsCommandOpen} />

      <DeleteConfirmation
        open={pendingDelete !== null}
        isDeleting={isDeleting}
        title={
          pendingDelete
            ? `"${pendingDelete.title}" ကို ဖျက်မှာ သေချာပါသလား?`
            : undefined
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
