import { z } from "zod";
import { api } from "@/lib";
import { snippetSchema, snippetSearchResultSchema } from "@/schemas";
import type {
  DeleteSnippetResponse,
  Snippet,
  SnippetSearchResult,
} from "./snippet.types";

export const snippetService = {
  async findAll(category?: string): Promise<Snippet[]> {
    const { data } = await api.get("/snippets", {
      params: category ? { category } : undefined,
    });
    return z.array(snippetSchema).parse(data);
  },

  async search(query: string, limit = 10): Promise<SnippetSearchResult[]> {
    const { data } = await api.get("/snippets/search", {
      params: { q: query, limit },
    });
    return z.array(snippetSearchResultSchema).parse(data);
  },

  async create(content: string): Promise<Snippet> {
    const { data } = await api.post("/snippets", { content });
    return snippetSchema.parse(data);
  },

  async remove(id: string): Promise<DeleteSnippetResponse> {
    const { data } = await api.delete(`/snippets/${id}`);
    return data as DeleteSnippetResponse;
  },
};
