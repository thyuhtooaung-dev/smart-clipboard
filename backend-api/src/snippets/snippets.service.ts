import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { OllamaService } from '../ollama/ollama.service.js';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { Snippet } from './entities/snippet.entity.js';
export interface SnippetSearchResult extends Snippet {
  similarity: number;
}
@Injectable()
export class SnippetsService {
  constructor(
    @InjectRepository(Snippet)
    private readonly snippetRepo: Repository<Snippet>,
    private readonly dataSource: DataSource,
    private readonly ollamaService: OllamaService,
  ) {}

  async create(dto: CreateSnippetDto): Promise<Snippet> {
    const content = dto.content.trim();
    const analysis = await this.ollamaService.analyzeSnippet(content);

    const embeddingText = [
      analysis.title,
      `Category: ${analysis.category}`,
      `Tags: ${analysis.tags.join(', ')}`,
      `Explanation: ${analysis.explanation_my}`,
      `Code:\n${content}`,
    ].join('\n');

    const vector = await this.ollamaService.generateEmbedding(embeddingText);
    const vectorLiteral = `[${vector.join(',')}]`;

    const rows = (await this.dataSource.query(
      `
      INSERT INTO snippets (content, title, category, tags, explanation_my, embedding)
      VALUES ($1, $2, $3, $4, $5, $6::vector)
      RETURNING id, content, title, category, tags, explanation_my, created_at AS "createdAt"
      `,
      [
        content,
        analysis.title,
        analysis.category,
        analysis.tags,
        analysis.explanation_my,
        vectorLiteral,
      ],
    )) as Snippet[];

    return rows[0];
  }

  async findAll(category?: string): Promise<Snippet[]> {
    if (category?.trim()) {
      return this.snippetRepo.find({
        where: { category: category.trim() },
        order: { createdAt: 'DESC' },
      });
    }

    return this.snippetRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  async search(query: string, limit = 10): Promise<SnippetSearchResult[]> {
    const vector = await this.ollamaService.generateEmbedding(query.trim());
    const vectorLiteral = `[${vector.join(',')}]`;

    const rows = (await this.dataSource.query(
      `
      SELECT
        id,
        content,
        title,
        category,
        tags,
        explanation_my,
        created_at AS "createdAt",
        ROUND((1 - (embedding <=> $1::vector))::numeric, 4)::float8 AS similarity
      FROM snippets
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> $1::vector ASC
      LIMIT $2
      `,
      [vectorLiteral, limit],
    )) as SnippetSearchResult[];

    return rows;
  }

  async findOne(id: string): Promise<Snippet> {
    const snippet = await this.snippetRepo.findOne({ where: { id } });
    if (!snippet) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }
    return snippet;
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    const result = await this.snippetRepo.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`Snippet with id "${id}" not found`);
    }

    return { deleted: true, id };
  }
}
