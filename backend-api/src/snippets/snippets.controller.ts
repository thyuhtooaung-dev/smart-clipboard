import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { SearchSnippetDto } from './dto/search-snippet.dto.js';
import { SnippetsService } from './snippets.service.js';

@ApiTags('snippets')
@Controller('snippets')
export class SnippetsController {
  constructor(private readonly snippetsService: SnippetsService) {}

  @Post()
  @ApiOperation({ summary: 'Analyze, embed, and save a new snippet' })
  create(@Body() createSnippetDto: CreateSnippetDto) {
    return this.snippetsService.create(createSnippetDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all saved snippets' })
  @ApiQuery({ name: 'category', required: false, type: String })
  findAll(@Query('category') category?: string) {
    return this.snippetsService.findAll(category);
  }

  @Get('search')
  @ApiOperation({ summary: 'Semantic search snippets in Burmese or English' })
  search(@Query() query: SearchSnippetDto) {
    return this.snippetsService.search(query.q, query.limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single snippet by UUID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a snippet by UUID' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.remove(id);
  }
}
