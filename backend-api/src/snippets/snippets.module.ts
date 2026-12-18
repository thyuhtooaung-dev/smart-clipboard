import { Module } from '@nestjs/common';
import { SnippetsController } from './snippets.controller.js';
import { SnippetsService } from './snippets.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Snippet } from './entities/snippet.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Snippet])],
  controllers: [SnippetsController],
  providers: [SnippetsService],
})
export class SnippetsModule {}
