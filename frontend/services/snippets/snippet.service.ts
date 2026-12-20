import { z } from "zod";
import { api } from "@/lib/api";
import {
  snippetSchema,
  snippetSearchResultSchema,
} from "@/schemas/snippet.schema";
import type {
  DeleteSnippetResponse,
  Snippet,
  SnippetSearchResult,
  UpdateSnippetPayload,
} from "./snippet.types";

export const snippetService = {
  async findAll(category?: string): Promise<Snippet[]> {
    const { data } = await api.get("/snippets", {
      params: category ? { category } : undefined,
    });
    return z.array(snippetSchema).parse(data);
  },

  async search(query: string, limit = 15): Promise<SnippetSearchResult[]> {
    const { data } = await api.get("/snippets/search", {
      params: { q: query, limit },
    });
    return z.array(snippetSearchResultSchema).parse(data);
  },

  async create(content: string): Promise<Snippet> {
    const { data } = await api.post("/snippets", { content });
    return snippetSchema.parse(data);
  },

  async update(id: string, payload: UpdateSnippetPayload): Promise<Snippet> {
    const { data } = await api.patch(`/snippets/${id}`, payload);
    return snippetSchema.parse(data);
  },

  async reanalyze(id: string): Promise<Snippet> {
    const { data } = await api.post(`/snippets/${id}/reanalyze`);
    return snippetSchema.parse(data);
  },

  async togglePin(id: string): Promise<Snippet> {
    const { data } = await api.patch(`/snippets/${id}/pin`);
    return snippetSchema.parse(data);
  },

  async recordCopy(id: string): Promise<Snippet> {
    const { data } = await api.post(`/snippets/${id}/copy`);
    return snippetSchema.parse(data);
  },

  async remove(id: string): Promise<DeleteSnippetResponse> {
    const { data } = await api.delete(`/snippets/${id}`);
    return data as DeleteSnippetResponse;
  },
};
