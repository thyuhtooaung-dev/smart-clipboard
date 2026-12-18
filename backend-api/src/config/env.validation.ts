import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().default(8000),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().default(5432),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),
  OLLAMA_BASE_URL: z.string().url().default('http://localhost:11434'),
  OLLAMA_CHAT_MODEL: z.string().default('qwen3.5:4b'),
  OLLAMA_EMBED_MODEL: z.string().default('nomic-embed-text'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(`Invalid enviroment variables: ${parsed.error.message}`);
  }
  return parsed.data;
}
