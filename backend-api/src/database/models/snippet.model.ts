import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
  vector,
} from 'drizzle-orm/pg-core';
import { users } from './user.model.js';

export const snippets = pgTable(
  'snippets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    category: varchar('category', { length: 100 }).default('General').notNull(),
    language: varchar('language', { length: 40 }).default('bash').notNull(),
    tags: text('tags').array().default([]).notNull(),
    explanation_my: text('explanation_my').notNull(),
    isPinned: boolean('is_pinned').default(false).notNull(),
    copyCount: integer('copy_count').default(0).notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    embedding: vector('embedding', { dimensions: 768 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('snippets_user_id_idx').on(table.userId),
    index('snippets_embedding_hnsw_idx').using(
      'hnsw',
      table.embedding.op('vector_cosine_ops'),
    ),
  ],
);

export type SnippetRow = typeof snippets.$inferSelect;
export type PublicSnippet = Omit<SnippetRow, 'embedding'>;
