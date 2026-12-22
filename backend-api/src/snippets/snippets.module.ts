import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { OllamaModule } from '../ollama/ollama.module.js';
import { Snippet } from './entities/snippet.entity.js';
import { SnippetsController } from './snippets.controller.js';
import { SnippetsService } from './snippets.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Snippet]), OllamaModule, AuthModule],
  controllers: [SnippetsController],
  providers: [SnippetsService],
})
export class SnippetsModule {}
