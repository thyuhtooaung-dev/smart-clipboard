"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardPaste, Loader2, X } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  type CreateSnippetFormValues,
  createSnippetFormSchema,
  type UpdateSnippetFormValues,
  updateSnippetFormSchema,
} from "@/schemas/snippet.schema";
import type {
  Snippet,
  UpdateSnippetPayload,
} from "@/services/snippets/snippet.types";

interface SnippetModalProps {
  open: boolean;
  editingSnippet: Snippet | null;
  isSubmitting: boolean;
  onClose: () => void;
  onCreate: (content: string) => Promise<void>;
  onUpdate: (id: string, payload: UpdateSnippetPayload) => Promise<void>;
}

export function SnippetModal({
  open,
  editingSnippet,
  isSubmitting,
  onClose,
  onCreate,
  onUpdate,
}: SnippetModalProps) {
  const isEditMode = editingSnippet !== null;

  const createForm = useForm<CreateSnippetFormValues>({
    resolver: zodResolver(createSnippetFormSchema),
    defaultValues: { content: "" },
  });

  const editForm = useForm<UpdateSnippetFormValues>({
    resolver: zodResolver(updateSnippetFormSchema),
    defaultValues: {
      content: "",
      title: "",
      category: "",
      language: "bash",
      tags: "",
      explanation_my: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingSnippet) {
      editForm.reset({
        content: editingSnippet.content,
        title: editingSnippet.title,
        category: editingSnippet.category,
        language: editingSnippet.language ?? "bash",
        tags: editingSnippet.tags.join(", "),
        explanation_my: editingSnippet.explanation_my,
      });
    } else {
      createForm.reset({ content: "" });
    }
  }, [open, editingSnippet, editForm, createForm]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.info("Clipboard is empty");
        return;
      }
      if (isEditMode) {
        editForm.setValue("content", text, { shouldValidate: true });
      } else {
        createForm.setValue("content", text, { shouldValidate: true });
      }
    } catch {
      toast.error("Clipboard access denied");
    }
  };

  const handleCreateSubmit = async (values: CreateSnippetFormValues) => {
    await onCreate(values.content);
    onClose();
  };

  const handleEditSubmit = async (values: UpdateSnippetFormValues) => {
    if (!editingSnippet) return;
    const tags = values.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    await onUpdate(editingSnippet.id, {
      content: values.content,
      title: values.title,
      category: values.category,
      language: values.language || "bash",
      tags,
      explanation_my: values.explanation_my,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isEditMode ? "Edit snippet" : "New snippet"}
    >
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="fixed inset-0 -z-10 cursor-default"
      />

      <div className="w-full max-w-xl rounded-lg border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="font-mono text-sm font-semibold text-foreground">
            {isEditMode ? "edit snippet" : "new snippet"}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handlePasteClipboard}
              className="h-7 gap-1.5 px-2 font-mono text-[11px] text-muted-foreground hover:text-foreground"
            >
              <ClipboardPaste className="size-3.5" />
              paste
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close"
              onClick={onClose}
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {isEditMode ? (
          <form
            onSubmit={editForm.handleSubmit(handleEditSubmit)}
            className="space-y-3 p-4"
          >
            <label className="block space-y-1">
              <span className="font-mono text-[11px] text-muted-foreground">
                command / code
              </span>
              <textarea
                {...editForm.register("content")}
                rows={4}
                className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="font-mono text-[11px] text-muted-foreground">
                  title
                </span>
                <input
                  {...editForm.register("title")}
                  className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  language
                </span>
                <input
                  {...editForm.register("language")}
                  placeholder="bash"
                  className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  category
                </span>
                <input
                  {...editForm.register("category")}
                  className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  tags (comma separated)
                </span>
                <input
                  {...editForm.register("tags")}
                  placeholder="docker, logs, debug"
                  className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-mono text-[11px] text-muted-foreground">
                explanation (my)
              </span>
              <textarea
                {...editForm.register("explanation_my")}
                rows={3}
                className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-[13px] leading-7 text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isSubmitting}
                className="font-mono text-xs"
              >
                cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="gap-1.5 font-mono text-xs"
              >
                {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
                save changes
              </Button>
            </div>
          </form>
        ) : (
          <form
            onSubmit={createForm.handleSubmit(handleCreateSubmit)}
            className="space-y-3 p-4"
          >
            <textarea
              {...createForm.register("content")}
              rows={5}
              disabled={isSubmitting}
              placeholder="docker logs -f {{container}}"
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                  event.preventDefault();
                  void createForm.handleSubmit(handleCreateSubmit)();
                }
              }}
              className="w-full resize-y rounded-md border border-input bg-background px-3 py-2.5 font-mono text-sm leading-relaxed text-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 disabled:opacity-60"
            />
            {createForm.formState.errors.content && (
              <p className="font-mono text-xs text-destructive">
                {createForm.formState.errors.content.message}
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="font-mono text-[10px] text-muted-foreground">
                Ctrl + Enter to save · use {"{{var}}"} for placeholders
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="font-mono text-xs"
                >
                  cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmitting}
                  className="gap-1.5 font-mono text-xs"
                >
                  {isSubmitting && (
                    <Loader2 className="size-3.5 animate-spin" />
                  )}
                  {isSubmitting ? "saving..." : "save"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
