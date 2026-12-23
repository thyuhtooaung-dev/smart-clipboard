import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  and,
  cosineDistance,
  desc,
  eq,
  ilike,
  isNotNull,
  not,
  or,
  sql,
} from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.module.js';
import { type PublicSnippet, snippets } from '../database/models/index.js';
import { OllamaService } from '../ollama/ollama.service.js';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { UpdateSnippetDto } from './dto/update-snippet.dto.js';

export interface SnippetSearchResult extends PublicSnippet {
  similarity: number;
  matchType: 'semantic' | 'keyword' | 'hybrid';
}

const publicColumns = {
  id: snippets.id,
  userId: snippets.userId,
  content: snippets.content,
  title: snippets.title,
  category: snippets.category,
  language: snippets.language,
  tags: snippets.tags,
  explanation_my: snippets.explanation_my,
  isPinned: snippets.isPinned,
  copyCount: snippets.copyCount,
  lastUsedAt: snippets.lastUsedAt,
  createdAt: snippets.createdAt,
};

@Injectable()
export class SnippetsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: DrizzleDB,
    private readonly ollamaService: OllamaService,
  ) {}

  private buildEmbeddingText(params: {
    title: string;
    category: string;
    language: string;
    tags: string[];
    explanation_my: string;
    content: string;
  }): string {
    return [
      params.title,
      `Category: ${params.category}`,
      `Language: ${params.language}`,
      `Tags: ${params.tags.join(', ')}`,
      `Explanation: ${params.explanation_my}`,
      `Code:\n${params.content}`,
    ].join('\n');
  }

  async create(userId: string, dto: CreateSnippetDto): Promise<PublicSnippet> {
    const content = dto.content.trim();
    const analysis = await this.ollamaService.analyzeSnippet(content);
    const language = analysis.language.trim().toLowerCase() || 'bash';

    const embedding = await this.ollamaService.generateEmbedding(
      this.buildEmbeddingText({
        title: analysis.title,
        category: analysis.category,
        language,
        tags: analysis.tags,
        explanation_my: analysis.explanation_my,
        content,
      }),
    );

    const [created] = await this.db
      .insert(snippets)
      .values({
        userId,
        content,
        title: analysis.title,
        category: analysis.category,
        language,
        tags: analysis.tags,
        explanation_my: analysis.explanation_my,
        embedding,
      })
      .returning(publicColumns);

    if (!created) {
      throw new NotFoundException('Failed to create snippet');
    }

    return created;
  }

  async findAll(userId: string, category?: string): Promise<PublicSnippet[]> {
    const trimmedCategory = category?.trim();
    const condition = trimmedCategory
      ? and(eq(snippets.userId, userId), eq(snippets.category, trimmedCategory))
      : eq(snippets.userId, userId);

    return this.db
      .select(publicColumns)
      .from(snippets)
      .where(condition)
      .orderBy(
        desc(snippets.isPinned),
        desc(snippets.copyCount),
        desc(snippets.createdAt),
      );
  }

  async search(
    userId: string,
    query: string,
    limit = 15,
  ): Promise<SnippetSearchResult[]> {
    const trimmed = query.trim();
    const vector = await this.ollamaService.generateEmbedding(trimmed);
    const likePattern = `%${trimmed}%`;

    const semanticScore = sql<number>`(1 - (${cosineDistance(snippets.embedding, vector)}))`;
    const keywordHit = sql<boolean>`(
      ${ilike(snippets.content, likePattern)}
      OR ${ilike(snippets.title, likePattern)}
      OR ${ilike(snippets.category, likePattern)}
      OR ${ilike(snippets.explanation_my, likePattern)}
      OR EXISTS (SELECT 1 FROM unnest(${snippets.tags}) AS tag WHERE tag ILIKE ${likePattern})
    )`;
    const similarity = sql<number>`ROUND(LEAST(1.0, ${semanticScore} + CASE WHEN ${keywordHit} THEN 0.25 ELSE 0 END)::numeric, 4)::float8`;
    const matchType = sql<'semantic' | 'keyword' | 'hybrid'>`CASE
      WHEN ${keywordHit} AND ${semanticScore} >= 0.45 THEN 'hybrid'
      WHEN ${keywordHit} THEN 'keyword'
      ELSE 'semantic'
    END`;

    return this.db
      .select({
        ...publicColumns,
        similarity,
        matchType,
      })
      .from(snippets)
      .where(
        and(
          eq(snippets.userId, userId),
          isNotNull(snippets.embedding),
          or(keywordHit, sql`${semanticScore} >= 0.48`),
        ),
      )
      .orderBy(
        desc(similarity),
        desc(snippets.isPinned),
        desc(snippets.copyCount),
      )
      .limit(limit);
  }

  async findOne(userId: string, id: string): Promise<PublicSnippet> {
    const [snippet] = await this.db
      .select(publicColumns)
      .from(snippets)
      .where(and(eq(snippets.id, id), eq(snippets.userId, userId)))
      .limit(1);

    if (!snippet) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return snippet;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateSnippetDto,
  ): Promise<PublicSnippet> {
    const existing = await this.findOne(userId, id);

    const next = {
      content: dto.content?.trim() ?? existing.content,
      title: dto.title?.trim() ?? existing.title,
      category: dto.category?.trim() ?? existing.category,
      language: dto.language?.trim().toLowerCase() || existing.language,
      tags: dto.tags ?? existing.tags,
      explanation_my: dto.explanation_my?.trim() ?? existing.explanation_my,
    };

    const embedding = await this.ollamaService.generateEmbedding(
      this.buildEmbeddingText(next),
    );

    const [updated] = await this.db
      .update(snippets)
      .set({ ...next, embedding })
      .where(and(eq(snippets.id, id), eq(snippets.userId, userId)))
      .returning(publicColumns);

    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async reanalyze(userId: string, id: string): Promise<PublicSnippet> {
    const existing = await this.findOne(userId, id);
    const analysis = await this.ollamaService.analyzeSnippet(existing.content);
    const language = analysis.language.trim().toLowerCase() || 'bash';

    const embedding = await this.ollamaService.generateEmbedding(
      this.buildEmbeddingText({
        title: analysis.title,
        category: analysis.category,
        language,
        tags: analysis.tags,
        explanation_my: analysis.explanation_my,
        content: existing.content,
      }),
    );

    const [updated] = await this.db
      .update(snippets)
      .set({
        title: analysis.title,
        category: analysis.category,
        language,
        tags: analysis.tags,
        explanation_my: analysis.explanation_my,
        embedding,
      })
      .where(and(eq(snippets.id, id), eq(snippets.userId, userId)))
      .returning(publicColumns);

    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async togglePin(userId: string, id: string): Promise<PublicSnippet> {
    const [updated] = await this.db
      .update(snippets)
      .set({ isPinned: not(snippets.isPinned) })
      .where(and(eq(snippets.id, id), eq(snippets.userId, userId)))
      .returning(publicColumns);

    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async recordCopy(userId: string, id: string): Promise<PublicSnippet> {
    const [updated] = await this.db
      .update(snippets)
      .set({
        copyCount: sql`${snippets.copyCount} + 1`,
        lastUsedAt: sql`now()`,
      })
      .where(and(eq(snippets.id, id), eq(snippets.userId, userId)))
      .returning(publicColumns);

    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async remove(
    userId: string,
    id: string,
  ): Promise<{ deleted: true; id: string }> {
    const [deleted] = await this.db
      .delete(snippets)
      .where(and(eq(snippets.id, id), eq(snippets.userId, userId)))
      .returning({ id: snippets.id });

    if (!deleted) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return { deleted: true, id: deleted.id };
  }
}
