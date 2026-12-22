import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsersAndSnippetOwner1734750000000
  implements MigrationInterface
{
  name = 'AddUsersAndSnippetOwner1734750000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(120) NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      ALTER TABLE snippets
      ADD COLUMN IF NOT EXISTS user_id UUID NULL
      REFERENCES users(id) ON DELETE CASCADE;
    `);

    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS snippets_user_id_idx ON snippets(user_id);',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS snippets_user_id_idx;');
    await queryRunner.query(
      'ALTER TABLE snippets DROP COLUMN IF EXISTS user_id;',
    );
    await queryRunner.query('DROP TABLE IF EXISTS users;');
  }
}
