"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  type CreateSnippetFormValues,
  createSnippetFormSchema,
} from "@/schemas";

interface SnippetFormProps {
  onCreate: (content: string) => Promise<void>;
  isSubmitting: boolean;
}

export function SnippetForm({ onCreate, isSubmitting }: SnippetFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateSnippetFormValues>({
    resolver: zodResolver(createSnippetFormSchema),
    defaultValues: {
      content: "",
    },
  });

  const contentValue = watch("content");

  const onSubmit = async (values: CreateSnippetFormValues) => {
    await onCreate(values.content);
    reset();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-2xl border border-border bg-card p-5 shadow-xs"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Add New Snippet
          </h2>
          <p className="text-xs text-muted-foreground">
            Command သို့မဟုတ် code paste လိုက်ပါ — Ollama (`qwen3.5:4b`) က title,
            category, tags နဲ့ မြန်မာလို ရှင်းလင်းချက် auto ထုတ်ပေးပါမယ်။
          </p>
        </div>
        <span className="hidden rounded-md border border-border bg-muted/60 px-2 py-1 font-mono text-[10px] text-muted-foreground sm:inline-block">
          Ctrl + Enter
        </span>
      </div>

      <textarea
        {...register("content")}
        rows={4}
        disabled={isSubmitting}
        placeholder="e.g., adb devices  or  docker compose up -d --build"
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            void handleSubmit(onSubmit)();
          }
        }}
        className="w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 font-mono text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-60"
      />

      {errors.content && (
        <p className="mt-1.5 text-xs text-destructive">
          {errors.content.message}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {contentValue.length.toLocaleString()} / 10,000 chars
        </span>

        <Button type="submit" disabled={isSubmitting} className="gap-2">
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Analyzing &amp; Embedding...
            </>
          ) : (
            <>
              <Sparkles className="size-4" />
              Analyze &amp; Save
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
