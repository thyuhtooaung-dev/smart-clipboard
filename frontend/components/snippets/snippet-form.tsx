"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CornerDownLeft, Loader2 } from "lucide-react";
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
    formState: { errors },
  } = useForm<CreateSnippetFormValues>({
    resolver: zodResolver(createSnippetFormSchema),
    defaultValues: {
      content: "",
    },
  });

  const onSubmit = async (values: CreateSnippetFormValues) => {
    await onCreate(values.content);
    reset();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-lg border border-border bg-card p-3 transition focus-within:border-emerald-500/60"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-1 select-none font-mono text-sm font-semibold text-emerald-500">
          $
        </span>

        <textarea
          {...register("content")}
          rows={2}
          disabled={isSubmitting}
          placeholder="paste command or snippet..."
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.preventDefault();
              void handleSubmit(onSubmit)();
            }
          }}
          className="w-full resize-y bg-transparent py-1 font-mono text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60 disabled:opacity-60"
        />

        <Button
          type="submit"
          size="sm"
          disabled={isSubmitting}
          className="mt-0.5 h-8 shrink-0 gap-1.5 rounded-md bg-emerald-600 px-3 font-mono text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              saving
            </>
          ) : (
            <>
              <CornerDownLeft className="size-3.5" />
              save
            </>
          )}
        </Button>
      </div>

      {errors.content && (
        <p className="mt-1.5 pl-5 font-mono text-xs text-destructive">
          {errors.content.message}
        </p>
      )}
    </form>
  );
}
