import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateSnippetDto {
  @ApiProperty({
    description: 'CLI command or code snippet to analyze and store',
    example: 'adb devices',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10_000)
  content: string;
}
