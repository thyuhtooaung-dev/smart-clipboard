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

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

interface GeminiEmbedResponse {
  embedding?: {
    values?: number[];
  };
}

const SNIPPET_ANALYSIS_SYSTEM_PROMPT = [
  'You are a senior software engineer writing concise CLI snippet docs for a Myanmar developer.',
  'Analyze the given code snippet or CLI command and return ONLY valid JSON with these exact keys:',
  '- "title": short descriptive English title (max 60 chars)',
  '- "category": single broad category in English (e.g., "Docker", "Git", "Android / ADB", "NestJS", "SQL", "Linux", "PowerShell")',
  '- "language": syntax highlighter id, one of: "bash", "powershell", "sql", "typescript", "javascript", "json", "yaml", "dockerfile", "python", "go", "rust", "css", "html"',
  '- "tags": array of 2 to 5 concise lowercase English keyword tags',
  '- "explanation_my": structured explanation in Burmese (Myanmar language) using these exact markdown section headings:',
  '  ## ဘာလုပ်သလဲ',
  '  ## Flags နှင့် Parameters',
  '  ## ဘယ်အချိန်သုံးမလဲ',
  'Rules for "explanation_my":',
  '- Write in natural everyday developer Burmese (polite style ending with ပါတယ် / နိုင်ပါတယ် / ဖြစ်ပါတယ်).',
  '- Do NOT translate word-for-word from English.',
  '- Keep command names, flags, placeholders like {{container}}, and technical terms in English.',
  '- Under "## ဘာလုပ်သလဲ": 1 to 2 short sentences explaining the overall purpose.',
  '- Under "## Flags နှင့် Parameters": use "- " bullet points for each key flag, argument, or placeholder (if none, write "- သီးသန့် flag မပါပါ။").',
  '- Under "## ဘယ်အချိန်သုံးမလဲ": 1 to 2 short sentences on when to use it plus a practical tip or caution.',
  'Example JSON for "docker logs -f --tail 100 {{container}}":',
  '{"title":"Follow Docker Container Logs","category":"Docker","language":"bash","tags":["docker","logs","debug"],"explanation_my":"## ဘာလုပ်သလဲ\\n{{container}} ရဲ့ runtime logs တွေကို terminal မှာ တိုက်ရိုက် ကြည့်ရှုဖို့ သုံးတဲ့ command ဖြစ်ပါတယ်။\\n\\n## Flags နှင့် Parameters\\n- -f (follow): log အသစ် ထွက်လာသမျှကို real-time ဆက်စောင့်ကြည့်ပေးပါတယ်။\\n- --tail 100: log အဟောင်းတွေ အများကြီး မပြဘဲ နောက်ဆုံး 100 ကြောင်းကနေပဲ စပြပေးပါတယ်။\\n- {{container}}: log ကြည့်ချင်တဲ့ container name သို့မဟုတ် ID ပါ။\\n\\n## ဘယ်အချိန်သုံးမလဲ\\nProduction သို့မဟုတ် local container မှာ app error ရှာတဲ့အခါ အရမ်းအသုံးဝင်ပါတယ်။ ဆက်မကြည့်ချင်တော့ရင် Ctrl+C နှိပ်ပြီး ထွက်နိုင်ပါတယ်။"}',
].join('\n');

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

@Injectable()
export class OllamaService {
  private readonly logger = new Logger(OllamaService.name);
  private readonly provider: 'ollama' | 'gemini';
  private readonly baseUrl: string;
  private readonly chatModel: string;
  private readonly embedModel: string;
  private readonly geminiApiKey?: string;
  private readonly geminiChatModel: string;
  private readonly geminiEmbedModel: string;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {
    this.provider = this.config.get('AI_PROVIDER', { infer: true });
    this.baseUrl = this.config.get('OLLAMA_BASE_URL', { infer: true });
    this.chatModel = this.config.get('OLLAMA_CHAT_MODEL', { infer: true });
    this.embedModel = this.config.get('OLLAMA_EMBED_MODEL', { infer: true });
    this.geminiApiKey = this.config.get('GEMINI_API_KEY', { infer: true });
    this.geminiChatModel = this.config.get('GEMINI_CHAT_MODEL', {
      infer: true,
    });
    this.geminiEmbedModel = this.config.get('GEMINI_EMBED_MODEL', {
      infer: true,
    });
  }

  async analyzeSnippet(content: string): Promise<SnippetAnalysis> {
    const rawContent =
      this.provider === 'gemini'
        ? await this.chatWithGemini(content)
        : await this.chatWithOllama(content);

    return this.parseAndValidateAnalysis(rawContent);
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const vector =
      this.provider === 'gemini'
        ? await this.embedWithGemini(text)
        : await this.embedWithOllama(text);

    if (!Array.isArray(vector) || vector.length !== 768) {
      throw new InternalServerErrorException(
        `Expected 768-dim embedding, got ${vector?.length ?? 0}`,
      );
    }

    return vector;
  }

  private async chatWithOllama(content: string): Promise<string> {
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
            { role: 'system', content: SNIPPET_ANALYSIS_SYSTEM_PROMPT },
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
    return rawContent;
  }

  private async chatWithGemini(content: string): Promise<string> {
    const url = `${GEMINI_API_BASE}/models/${this.geminiChatModel}:generateContent?key=${this.geminiApiKey}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SNIPPET_ANALYSIS_SYSTEM_PROMPT }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: content }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });
    } catch (error) {
      this.logger.error('Failed to reach Gemini generateContent API', error);
      throw new ServiceUnavailableException(
        'Gemini API is unreachable. Check network or API configuration.',
      );
    }

    if (!response.ok) {
      const text = await response.text();
      this.logger.error(`Gemini chat error (${response.status}): ${text}`);
      throw new InternalServerErrorException(
        'Gemini failed to analyze snippet',
      );
    }

    const data = (await response.json()) as GeminiGenerateResponse;
    const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!rawContent) {
      throw new InternalServerErrorException(
        'Gemini returned an empty response',
      );
    }
    return rawContent;
  }

  private async embedWithOllama(text: string): Promise<number[] | undefined> {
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
    return data.embeddings?.[0];
  }

  private async embedWithGemini(text: string): Promise<number[] | undefined> {
    const url = `${GEMINI_API_BASE}/models/${this.geminiEmbedModel}:embedContent?key=${this.geminiApiKey}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({
          content: {
            parts: [{ text }],
          },
          outputDimensionality: 768,
        }),
      });
    } catch (error) {
      this.logger.error('Failed to reach Gemini embedContent API', error);
      throw new ServiceUnavailableException(
        'Gemini API is unreachable. Check network or API configuration.',
      );
    }

    if (!response.ok) {
      const errText = await response.text();
      this.logger.error(`Gemini embed error (${response.status}): ${errText}`);
      throw new InternalServerErrorException(
        'Gemini failed to generate embedding',
      );
    }

    const data = (await response.json()) as GeminiEmbedResponse;
    return data.embedding?.values;
  }

  private parseAndValidateAnalysis(rawContent: string): SnippetAnalysis {
    const cleanedJson = rawContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(cleanedJson);
    } catch {
      this.logger.error(`Invalid JSON from ${this.provider}: ${rawContent}`);
      throw new InternalServerErrorException(
        `${this.provider} returned invalid JSON format`,
      );
    }

    const validated = snippetAnalysisSchema.safeParse(parsedJson);
    if (!validated.success) {
      this.logger.error(`Zod validation failed: ${validated.error.message}`);
      throw new InternalServerErrorException(
        `${this.provider} JSON did not match expected schema`,
      );
    }

    return validated.data;
  }
}
