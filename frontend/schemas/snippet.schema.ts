import { z } from "zod";

export const snippetSchema = z.object({
  id: z.string(),
  content: z.string(),
  title: z.string(),
  category: z.string(),
  tags: z.array(z.string()),
  explanation_my: z.string(),
  createdAt: z.string(),
  language: z.string().nullable().optional(),
  isPinned: z.boolean().optional().default(false),
  copyCount: z.number().optional().default(0),
  lastUsedAt: z.string().nullable().optional(),
});

export const snippetSearchResultSchema = snippetSchema.extend({
  similarity: z.number(),
  matchType: z.enum(["semantic", "keyword", "hybrid"]).optional(),
});

export const createSnippetFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Snippet သို့မဟုတ် command တစ်ခုခု ထည့်ပါ")
    .max(10_000, "စာလုံးအရေအတွက် 10,000 ထက် မကျော်ရပါ"),
});

export const updateSnippetFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Snippet သို့မဟုတ် command တစ်ခုခု ထည့်ပါ")
    .max(10_000, "စာလုံးအရေအတွက် 10,000 ထက် မကျော်ရပါ"),
  title: z.string().trim().min(1, "Title လိုအပ်ပါတယ်").max(255),
  category: z.string().trim().min(1, "Category လိုအပ်ပါတယ်").max(100),
  language: z.string().trim().max(40).optional(),
  tags: z.string(),
  explanation_my: z.string().trim().min(1, "Explanation လိုအပ်ပါတယ်"),
});

export type Snippet = z.infer<typeof snippetSchema>;
export type SnippetSearchResult = z.infer<typeof snippetSearchResultSchema>;
export type CreateSnippetFormValues = z.infer<typeof createSnippetFormSchema>;
export type UpdateSnippetFormValues = z.infer<typeof updateSnippetFormSchema>;
