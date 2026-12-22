import { timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { EnvConfig } from '../../config/env.validation.js';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const apiKey = this.config.get('APP_API_KEY', { infer: true });
    if (!apiKey) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    if (
      request.path === '/health' ||
      request.path === '/' ||
      request.path.startsWith('/auth')
    ) {
      return true;
    }

    const provided = request.header('x-api-key');
    if (!provided) {
      throw new UnauthorizedException('Missing x-api-key header');
    }

    const expectedBuf = Buffer.from(apiKey);
    const providedBuf = Buffer.from(provided);
    if (
      expectedBuf.length !== providedBuf.length ||
      !timingSafeEqual(expectedBuf, providedBuf)
    ) {
      throw new UnauthorizedException('Invalid API key');
    }

    return true;
  }
}
