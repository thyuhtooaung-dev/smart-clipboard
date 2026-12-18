import { Injectable } from '@nestjs/common';
import { CreateSnippetDto } from './dto/create-snippet.dto.js';
import { UpdateSnippetDto } from './dto/update-snippet.dto.js';

@Injectable()
export class SnippetsService {
  create(_createSnippetDto: CreateSnippetDto) {
    return 'This action adds a new snippet';
  }

  findAll() {
    return `This action returns all snippets`;
  }

  findOne(id: number) {
    return `This action returns a #${id} snippet`;
  }

  update(id: number, _updateSnippetDto: UpdateSnippetDto) {
    return `This action updates a #${id} snippet`;
  }

  remove(id: number) {
    return `This action removes a #${id} snippet`;
  }
}
