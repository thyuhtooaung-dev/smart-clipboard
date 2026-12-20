export type { Snippet, SnippetSearchResult } from "@/schemas/snippet.schema";

export interface DeleteSnippetResponse {
  deleted: true;
  id: string;
}

export interface UpdateSnippetPayload {
  content?: string;
  title?: string;
  category?: string;
  language?: string;
  tags?: string[];
  explanation_my?: string;
}
