import { Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { EnvConfig, validateEnv } from './config/env.validation.js';
import { OllamaModule } from './ollama/ollama.module.js';
import { SnippetsModule } from './snippets/snippets.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvConfig, true>) => ({
        type: 'postgres',
        host: config.get('DB_HOST', { infer: true }),
        port: config.get('DB_PORT', { infer: true }),
        username: config.get('DB_USER', { infer: true }),
        password: config.get('DB_PASSWORD', { infer: true }),
        database: config.get('DB_NAME', { infer: true }),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),
    SnippetsModule,
    OllamaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements OnModuleInit {
  constructor(private readonly dataSource: DataSource) {}

  async onModuleInit() {
    await this.dataSource.query('CREATE EXTENSION IF NOT EXISTS vector;');
    await this.dataSource.query(
      'ALTER TABLE snippets ADD COLUMN IF NOT EXISTS embedding vector(768);',
    );
    await this.dataSource.query(
      'CREATE INDEX IF NOT EXISTS snippets_embedding_hnsw_idx ON snippets USING hnsw (embedding vector_cosine_ops);',
    );
  }
}
