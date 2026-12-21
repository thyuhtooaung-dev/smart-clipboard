import { z } from 'zod';

export const snippetAnalysisSchema = z.object({
  title: z.string().min(1).max(255),
  category: z.string().min(1).max(100).default('General'),
  language: z.string().min(1).max(40).default('bash'),
  tags: z.array(z.string().min(1)).default([]),
  explanation_my: z.string().min(1),
});

export type SnippetAnalysis = z.infer<typeof snippetAnalysisSchema>;
