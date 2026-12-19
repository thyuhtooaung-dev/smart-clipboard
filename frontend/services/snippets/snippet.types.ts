export type { Snippet, SnippetSearchResult } from "@/schemas";

export interface DeleteSnippetResponse {
  deleted: true;
  id: string;
}
