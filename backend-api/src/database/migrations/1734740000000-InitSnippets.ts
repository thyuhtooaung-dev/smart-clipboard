import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSnippets1734740000000 implements MigrationInterface {
  name = 'InitSnippets1734740000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS vector;');
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS pgcrypto;');

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS snippets (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        content TEXT NOT NULL,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL DEFAULT 'General',
        language VARCHAR(40) NOT NULL DEFAULT 'bash',
        tags TEXT[] NOT NULL DEFAULT '{}',
        explanation_my TEXT NOT NULL,
        is_pinned BOOLEAN NOT NULL DEFAULT false,
        copy_count INTEGER NOT NULL DEFAULT 0,
        last_used_at TIMESTAMPTZ NULL,
        embedding vector(768),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS snippets_embedding_hnsw_idx ON snippets USING hnsw (embedding vector_cosine_ops);',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS snippets_embedding_hnsw_idx;',
    );
    await queryRunner.query('DROP TABLE IF EXISTS snippets;');
  }
}
