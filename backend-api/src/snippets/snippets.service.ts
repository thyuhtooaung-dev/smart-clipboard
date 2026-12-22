import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { OllamaService } from '../ollama/ollama.service.js';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { UpdateSnippetDto } from './dto/update-snippet.dto.js';
import { Snippet } from './entities/snippet.entity.js';

export interface SnippetSearchResult extends Snippet {
  similarity: number;
  matchType: 'semantic' | 'keyword' | 'hybrid';
}

const SNIPPET_RETURNING = `
  id,
  content,
  title,
  category,
  language,
  tags,
  explanation_my,
  is_pinned AS "isPinned",
  copy_count AS "copyCount",
  last_used_at AS "lastUsedAt",
  created_at AS "createdAt"
`;

@Injectable()
export class SnippetsService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepo: Repository<Snippet>,
    private readonly dataSource: DataSource,
    private readonly ollamaService: OllamaService,
  ) {}

  private extractFirstRow<T>(result: unknown): T | undefined {
    if (!Array.isArray(result)) return undefined;
    const first = result[0];
    if (Array.isArray(first)) {
      return first[0] as T | undefined;
    }
    return first as T | undefined;
  }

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

  async create(userId: string, dto: CreateSnippetDto): Promise<Snippet> {
    const content = dto.content.trim();
    const analysis = await this.ollamaService.analyzeSnippet(content);
    const language = analysis.language.trim().toLowerCase() || 'bash';

    const embeddingText = this.buildEmbeddingText({
      title: analysis.title,
      category: analysis.category,
      language,
      tags: analysis.tags,
      explanation_my: analysis.explanation_my,
      content,
    });

    const vector = await this.ollamaService.generateEmbedding(embeddingText);
    const vectorLiteral = `[${vector.join(',')}]`;

    const result = await this.dataSource.query(
      `
      INSERT INTO snippets (user_id, content, title, category, language, tags, explanation_my, embedding)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector)
      RETURNING ${SNIPPET_RETURNING}
      `,
      [
        userId,
        content,
        analysis.title,
        analysis.category,
        language,
        analysis.tags,
        analysis.explanation_my,
        vectorLiteral,
      ],
    );

    const created = this.extractFirstRow<Snippet>(result);
    if (!created) {
      throw new NotFoundException('Failed to create snippet');
    }
    return created;
  }

  async findAll(userId: string, category?: string): Promise<Snippet[]> {
    if (category?.trim()) {
      return this.snippetRepo.find({
        where: { userId, category: category.trim() },
        order: { isPinned: 'DESC', copyCount: 'DESC', createdAt: 'DESC' },
      });
    }

    return this.snippetRepo.find({
      where: { userId },
      order: { isPinned: 'DESC', copyCount: 'DESC', createdAt: 'DESC' },
    });
  }

  async search(
    userId: string,
    query: string,
    limit = 15,
  ): Promise<SnippetSearchResult[]> {
    const trimmed = query.trim();
    const vector = await this.ollamaService.generateEmbedding(trimmed);
    const vectorLiteral = `[${vector.join(',')}]`;
    const likePattern = `%${trimmed}%`;

    const rows = (await this.dataSource.query(
      `
      WITH scored AS (
        SELECT
          ${SNIPPET_RETURNING},
          (1 - (embedding <=> $1::vector)) AS semantic_score,
          (
            content ILIKE $2
            OR title ILIKE $2
            OR category ILIKE $2
            OR explanation_my ILIKE $2
            OR EXISTS (
              SELECT 1 FROM unnest(tags) AS tag WHERE tag ILIKE $2
            )
          ) AS keyword_hit
        FROM snippets
        WHERE user_id = $4 AND embedding IS NOT NULL
      )
      SELECT
        id,
        content,
        title,
        category,
        language,
        tags,
        explanation_my,
        "isPinned",
        "copyCount",
        "lastUsedAt",
        "createdAt",
        ROUND(
          LEAST(1.0, semantic_score + CASE WHEN keyword_hit THEN 0.25 ELSE 0 END)::numeric,
          4
        )::float8 AS similarity,
        CASE
          WHEN keyword_hit AND semantic_score >= 0.45 THEN 'hybrid'
          WHEN keyword_hit THEN 'keyword'
          ELSE 'semantic'
        END AS "matchType"
      FROM scored
      WHERE keyword_hit OR semantic_score >= 0.48
      ORDER BY similarity DESC, "isPinned" DESC, "copyCount" DESC
      LIMIT $3
      `,
      [vectorLiteral, likePattern, limit, userId],
    )) as SnippetSearchResult[];

    return rows;
  }

  async findOne(userId: string, id: string): Promise<Snippet> {
    const snippet = await this.snippetRepo.findOne({ where: { id, userId } });
    if (!snippet) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return snippet;
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateSnippetDto,
  ): Promise<Snippet> {
    const existing = await this.findOne(userId, id);

    const next = {
      content: dto.content?.trim() ?? existing.content,
      title: dto.title?.trim() ?? existing.title,
      category: dto.category?.trim() ?? existing.category,
      language: dto.language?.trim().toLowerCase() || existing.language,
      tags: dto.tags ?? existing.tags,
      explanation_my: dto.explanation_my?.trim() ?? existing.explanation_my,
    };

    const embeddingText = this.buildEmbeddingText(next);
    const vector = await this.ollamaService.generateEmbedding(embeddingText);
    const vectorLiteral = `[${vector.join(',')}]`;

    const result = await this.dataSource.query(
      `
      UPDATE snippets
      SET
        content = $1,
        title = $2,
        category = $3,
        language = $4,
        tags = $5,
        explanation_my = $6,
        embedding = $7::vector
      WHERE id = $8 AND user_id = $9
      RETURNING ${SNIPPET_RETURNING}
      `,
      [
        next.content,
        next.title,
        next.category,
        next.language,
        next.tags,
        next.explanation_my,
        vectorLiteral,
        id,
        userId,
      ],
    );

    const updated = this.extractFirstRow<Snippet>(result);
    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async reanalyze(userId: string, id: string): Promise<Snippet> {
    const existing = await this.findOne(userId, id);
    const analysis = await this.ollamaService.analyzeSnippet(existing.content);
    const language = analysis.language.trim().toLowerCase() || 'bash';

    const embeddingText = this.buildEmbeddingText({
      title: analysis.title,
      category: analysis.category,
      language,
      tags: analysis.tags,
      explanation_my: analysis.explanation_my,
      content: existing.content,
    });

    const vector = await this.ollamaService.generateEmbedding(embeddingText);
    const vectorLiteral = `[${vector.join(',')}]`;

    const result = await this.dataSource.query(
      `
      UPDATE snippets
      SET
        title = $1,
        category = $2,
        language = $3,
        tags = $4,
        explanation_my = $5,
        embedding = $6::vector
      WHERE id = $7 AND user_id = $8
      RETURNING ${SNIPPET_RETURNING}
      `,
      [
        analysis.title,
        analysis.category,
        language,
        analysis.tags,
        analysis.explanation_my,
        vectorLiteral,
        id,
        userId,
      ],
    );

    const updated = this.extractFirstRow<Snippet>(result);
    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async togglePin(userId: string, id: string): Promise<Snippet> {
    const result = await this.dataSource.query(
      `
      UPDATE snippets
      SET is_pinned = NOT is_pinned
      WHERE id = $1 AND user_id = $2
      RETURNING ${SNIPPET_RETURNING}
      `,
      [id, userId],
    );

    const updated = this.extractFirstRow<Snippet>(result);
    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async recordCopy(userId: string, id: string): Promise<Snippet> {
    const result = await this.dataSource.query(
      `
      UPDATE snippets
      SET copy_count = copy_count + 1, last_used_at = now()
      WHERE id = $1 AND user_id = $2
      RETURNING ${SNIPPET_RETURNING}
      `,
      [id, userId],
    );

    const updated = this.extractFirstRow<Snippet>(result);
    if (!updated) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return updated;
  }

  async remove(
    userId: string,
    id: string,
  ): Promise<{ deleted: true; id: string }> {
    const result = await this.snippetRepo.delete({ id, userId });
    if (!result.affected) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return { deleted: true, id };
  }
}
