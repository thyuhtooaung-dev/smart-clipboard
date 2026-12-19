import { z } from "zod";

export const snippetSchema = z.object({
  id: z.string(),
  content: z.string(),
  title: z.string(),
  category: z.string(),
  tags: z.array(z.string()),
  explanation_my: z.string(),
  createdAt: z.string(),
});

export const snippetSearchResultSchema = snippetSchema.extend({
  similarity: z.number(),
});

export const createSnippetFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Snippet သို့မဟုတ် command တစ်ခုခု ထည့်ပါ")
    .max(10_000, "စာလုံးအရေအတွက် 10,000 ထက် မကျော်ရပါ"),
});

export type Snippet = z.infer<typeof snippetSchema>;
export type SnippetSearchResult = z.infer<typeof snippetSearchResultSchema>;
export type CreateSnippetFormValues = z.infer<typeof createSnippetFormSchema>;
