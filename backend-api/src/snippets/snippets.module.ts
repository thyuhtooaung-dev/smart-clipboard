import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OllamaModule } from '../ollama/ollama.module.js';
import { Snippet } from './entities/snippet.entity.js';
import { SnippetsController } from './snippets.controller.js';
import { SnippetsService } from './snippets.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Snippet]), OllamaModule],
  controllers: [SnippetsController],
  providers: [SnippetsService],
})
export class SnippetsModule {}
