import { DataSource } from 'typeorm';
import { User } from '../auth/entities/user.entity.js';
import { Snippet } from '../snippets/entities/snippet.entity.js';
import { InitSnippets1734740000000 } from './migrations/1734740000000-InitSnippets.js';
import { AddUsersAndSnippetOwner1734750000000 } from './migrations/1734750000000-AddUsersAndSnippetOwner.js';

const databaseUrl = process.env.DATABASE_URL;
const useSsl = process.env.DB_SSL === 'true' || Boolean(databaseUrl);

export default new DataSource(
  databaseUrl
    ? {
        type: 'postgres',
        url: databaseUrl,
        ssl: useSsl ? { rejectUnauthorized: false } : false,
        entities: [Snippet, User],
        migrations: [
          InitSnippets1734740000000,
          AddUsersAndSnippetOwner1734750000000,
        ],
        synchronize: false,
      }
    : {
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USER ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'password123',
        database: process.env.DB_NAME ?? 'smart_clipboard',
        ssl: useSsl ? { rejectUnauthorized: false } : false,
        entities: [Snippet, User],
        migrations: [
          InitSnippets1734740000000,
          AddUsersAndSnippetOwner1734750000000,
        ],
        synchronize: false,
      },
);
