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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { SearchSnippetDto } from './dto/search-snippet.dto.js';
import { UpdateSnippetDto } from './dto/update-snippet.dto.js';
import { SnippetsService } from './snippets.service.js';

@ApiTags('snippets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('snippets')
export class SnippetsController {
  constructor(private readonly snippetsService: SnippetsService) {}

  @Post()
  @ApiOperation({ summary: 'Analyze, embed, and save a new snippet' })
  create(
    @CurrentUser() user: AuthUser,
    @Body() createSnippetDto: CreateSnippetDto,
  ) {
    return this.snippetsService.create(user.sub, createSnippetDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all saved snippets for current user' })
  @ApiQuery({ name: 'category', required: false, type: String })
  findAll(@CurrentUser() user: AuthUser, @Query('category') category?: string) {
    return this.snippetsService.findAll(user.sub, category);
  }

  @Get('search')
  @ApiOperation({
    summary: 'Hybrid search (keyword + semantic) in Burmese or English',
  })
  search(@CurrentUser() user: AuthUser, @Query() query: SearchSnippetDto) {
    return this.snippetsService.search(user.sub, query.q, query.limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single snippet by UUID' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.snippetsService.findOne(user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update snippet metadata/content and re-embed' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSnippetDto: UpdateSnippetDto,
  ) {
    return this.snippetsService.update(user.sub, id, updateSnippetDto);
  }

  @Post(':id/reanalyze')
  @ApiOperation({ summary: 'Re-run AI analysis and embedding on snippet' })
  reanalyze(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.snippetsService.reanalyze(user.sub, id);
  }

  @Patch(':id/pin')
  @ApiOperation({ summary: 'Toggle pin status for a snippet' })
  togglePin(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.snippetsService.togglePin(user.sub, id);
  }

  @Post(':id/copy')
  @ApiOperation({ summary: 'Increment copy count and update last_used_at' })
  recordCopy(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.snippetsService.recordCopy(user.sub, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a snippet by UUID' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.snippetsService.remove(user.sub, id);
  }
}
