import {
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '../config/env.validation.js';
import { SnippetAnalysis, snippetAnalysisSchema } from './ollama.schemas.js';

interface OllamaChatResponse {
  message?: {
    content?: string;
  };
}

interface OllamaEmbedResponse {
  embeddings?: number[][];
}

@Injectable()
export class OllamaService {
  private readonly logger = new Logger(OllamaService.name);
  private readonly baseUrl: string;
  private readonly chatModel: string;
  private readonly embedModel: string;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {
    this.baseUrl = this.config.get('OLLAMA_BASE_URL', { infer: true });
    this.chatModel = this.config.get('OLLAMA_CHAT_MODEL', { infer: true });
    this.embedModel = this.config.get('OLLAMA_EMBED_MODEL', { infer: true });
  }

  async analyzeSnippet(content: string): Promise<SnippetAnalysis> {
    const systemPrompt = [
      'You are a senior software engineer writing concise CLI snippet docs for a Myanmar developer.',
      'Analyze the given code snippet or CLI command and return ONLY valid JSON with these exact keys:',
      '- "title": short descriptive English title (max 60 chars)',
      '- "category": single broad category in English (e.g., "Docker", "Git", "Android / ADB", "NestJS", "SQL", "Linux", "PowerShell")',
      '- "language": syntax highlighter id, one of: "bash", "powershell", "sql", "typescript", "javascript", "json", "yaml", "dockerfile", "python", "go", "rust", "css", "html"',
      '- "tags": array of 2 to 5 concise lowercase English keyword tags',
      '- "explanation_my": 1 to 3 short, natural sentences in Burmese (Myanmar language).',
      'Rules for "explanation_my":',
      '- Write in natural everyday developer Burmese (polite style ending with ပါတယ် / နိုင်ပါတယ် / ဖြစ်ပါတယ်).',
      '- Do NOT translate word-for-word from English.',
      '- Keep command names, flags, placeholders like {{container}}, and technical terms in English.',
      '- Focus on WHAT it does and WHEN to use it.',
      'Example JSON for "docker logs -f --tail 100 {{container}}":',
      '{"title":"Follow Docker Container Logs","category":"Docker","language":"bash","tags":["docker","logs","debug"],"explanation_my":"{{container}} ရဲ့ နောက်ဆုံး log 100 ကြောင်းကို ကြည့်ပြီး အသစ်တက်လာသမျှကို real-time (-f) ဆက်စောင့်ကြည့်တဲ့ command ဖြစ်ပါတယ်။ App error ရှာတဲ့အခါ အသုံးဝင်ပါတယ်။"}',
    ].join('\n');

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({
          model: this.chatModel,
          stream: false,
          format: 'json',
          think: false,
          keep_alive: '5m',
          options: {
            temperature: 0.2,
          },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content },
          ],
        }),
      });
    } catch (error) {
      this.logger.error('Failed to reach Ollama /api/chat', error);
      throw new ServiceUnavailableException(
        'Local Ollama service is unreachable. Make sure Ollama is running.',
      );
    }

    if (!response.ok) {
      const text = await response.text();
      this.logger.error(`Ollama chat error (${response.status}): ${text}`);
      throw new InternalServerErrorException(
        'Ollama failed to analyze snippet',
      );
    }

    const data = (await response.json()) as OllamaChatResponse;
    const rawContent = data.message?.content?.trim();
    if (!rawContent) {
      throw new InternalServerErrorException(
        'Ollama returned an empty response',
      );
    }

    const cleanedJson = rawContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(cleanedJson);
    } catch {
      this.logger.error(`Invalid JSON from Ollama: ${rawContent}`);
      throw new InternalServerErrorException(
        'Ollama returned invalid JSON format',
      );
    }

    const validated = snippetAnalysisSchema.safeParse(parsedJson);
    if (!validated.success) {
      this.logger.error(`Zod validation failed: ${validated.error.message}`);
      throw new InternalServerErrorException(
        'Ollama JSON did not match expected schema',
      );
    }
    return validated.data;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          model: this.embedModel,
          input: text,
          keep_alive: '5m',
        }),
      });
    } catch (error) {
      this.logger.error('Failed to reach Ollama /api/embed', error);
      throw new ServiceUnavailableException(
        'Local Ollama service is unreachable. Make sure Ollama is running.',
      );
    }

    if (!response.ok) {
      const errText = await response.text();
      this.logger.error(`Ollama embed error (${response.status}): ${errText}`);
      throw new InternalServerErrorException(
        'Ollama failed to generate embedding',
      );
    }

    const data = (await response.json()) as OllamaEmbedResponse;
    const vector = data.embeddings?.[0];

    if (!Array.isArray(vector) || vector.length !== 768) {
      throw new InternalServerErrorException(
        `Expected 768-dim embedding, got ${vector?.length ?? 0}`,
      );
    }

    return vector;
  }
}
