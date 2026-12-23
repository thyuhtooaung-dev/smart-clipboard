import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { OllamaModule } from '../ollama/ollama.module.js';
import { SnippetsController } from './snippets.controller.js';
import { SnippetsService } from './snippets.service.js';

@Module({
  imports: [OllamaModule, AuthModule],
  controllers: [SnippetsController],
  providers: [SnippetsService],
})
export class SnippetsModule {}
