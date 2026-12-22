import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ApiKeyGuard } from './common/guards/api-key.guard.js';
import { EnvConfig, validateEnv } from './config/env.validation.js';
import { InitSnippets1734740000000 } from './database/migrations/1734740000000-InitSnippets.js';
import { AddUsersAndSnippetOwner1734750000000 } from './database/migrations/1734750000000-AddUsersAndSnippetOwner.js';
import { HealthController } from './health/health.controller.js';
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
      useFactory: (config: ConfigService<EnvConfig, true>) => {
        const databaseUrl = config.get('DATABASE_URL', { infer: true });
        const dbSsl = config.get('DB_SSL', { infer: true });
        const useSsl = Boolean(dbSsl || databaseUrl);

        if (databaseUrl) {
          return {
            type: 'postgres',
            url: databaseUrl,
            ssl: useSsl ? { rejectUnauthorized: false } : false,
            autoLoadEntities: true,
            migrations: [
              InitSnippets1734740000000,
              AddUsersAndSnippetOwner1734750000000,
            ],
            migrationsRun: true,
            synchronize: false,
          };
        }

        return {
          type: 'postgres',
          host: config.get('DB_HOST', { infer: true }),
          port: config.get('DB_PORT', { infer: true }),
          username: config.get('DB_USER', { infer: true }),
          password: config.get('DB_PASSWORD', { infer: true }),
          database: config.get('DB_NAME', { infer: true }),
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          autoLoadEntities: true,
          migrations: [
            InitSnippets1734740000000,
            AddUsersAndSnippetOwner1734750000000,
          ],
          migrationsRun: true,
          synchronize: false,
        };
      },
    }),
    AuthModule,
    SnippetsModule,
    OllamaModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ApiKeyGuard,
    },
  ],
})
export class AppModule {}
