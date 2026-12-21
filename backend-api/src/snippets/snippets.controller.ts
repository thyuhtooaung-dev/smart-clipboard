import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { SearchSnippetDto } from './dto/search-snippet.dto.js';
import { UpdateSnippetDto } from './dto/update-snippet.dto.js';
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
  @ApiOperation({
    summary: 'Hybrid search (keyword + semantic) in Burmese or English',
  })
  search(@Query() query: SearchSnippetDto) {
    return this.snippetsService.search(query.q, query.limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single snippet by UUID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update snippet metadata/content and re-embed' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSnippetDto: UpdateSnippetDto,
  ) {
    return this.snippetsService.update(id, updateSnippetDto);
  }

  @Post(':id/reanalyze')
  @ApiOperation({ summary: 'Re-run Ollama analysis and embedding on snippet' })
  reanalyze(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.reanalyze(id);
  }

  @Patch(':id/pin')
  @ApiOperation({ summary: 'Toggle pin status for a snippet' })
  togglePin(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.togglePin(id);
  }

  @Post(':id/copy')
  @ApiOperation({ summary: 'Increment copy count and update last_used_at' })
  recordCopy(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.recordCopy(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a snippet by UUID' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.snippetsService.remove(id);
  }
}
