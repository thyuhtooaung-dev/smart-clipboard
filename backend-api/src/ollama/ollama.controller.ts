import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CreateOllamaDto } from './dto/create-ollama.dto.js';
import { UpdateOllamaDto } from './dto/update-ollama.dto.js';
import { OllamaService } from './ollama.service.js';

@Controller('ollama')
export class OllamaController {
  constructor(private readonly ollamaService: OllamaService) {}

  @Post()
  create(@Body() createOllamaDto: CreateOllamaDto) {
    return this.ollamaService.create(createOllamaDto);
  }

  @Get()
  findAll() {
    return this.ollamaService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ollamaService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateOllamaDto: UpdateOllamaDto) {
    return this.ollamaService.update(+id, updateOllamaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.ollamaService.remove(+id);
  }
}
