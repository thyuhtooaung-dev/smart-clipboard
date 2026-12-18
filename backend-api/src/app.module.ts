import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { SnippetsModule } from './snippets/snippets.module.js';

@Module({
  imports: [SnippetsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
