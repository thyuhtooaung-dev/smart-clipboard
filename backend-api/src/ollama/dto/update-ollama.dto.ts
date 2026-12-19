import { PartialType } from '@nestjs/swagger';
import { CreateOllamaDto } from './create-ollama.dto.js';

export class UpdateOllamaDto extends PartialType(CreateOllamaDto) {}
