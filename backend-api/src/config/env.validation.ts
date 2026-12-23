import { z } from 'zod';

export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    PORT: z.coerce.number().default(8000),
    DATABASE_URL: z.string().min(1).optional(),
    DB_SSL: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
    DB_HOST: z.string().min(1).optional(),
    DB_PORT: z.coerce.number().default(5432),
    DB_USER: z.string().min(1).optional(),
    DB_PASSWORD: z.string().min(1).optional(),
    DB_NAME: z.string().min(1).optional(),
    CORS_ORIGIN: z.string().default('http://localhost:3000'),
    APP_API_KEY: z.string().optional(),
    JWT_SECRET: z.string().min(16).optional(),
    JWT_EXPIRES_IN_SECONDS: z.coerce.number().default(60 * 60 * 24 * 7),
    AI_PROVIDER: z.enum(['ollama', 'gemini']).default('ollama'),
    OLLAMA_BASE_URL: z.url().default('http://localhost:11434'),
    OLLAMA_CHAT_MODEL: z.string().default('qwen3.5:4b'),
    OLLAMA_EMBED_MODEL: z.string().default('nomic-embed-text'),
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_CHAT_MODEL: z.string().default('gemini-3.5-flash-lite'),
    GEMINI_EMBED_MODEL: z.string().default('gemini-embedding-001'),
  })
  .refine(
    (data) =>
      Boolean(data.DATABASE_URL) ||
      Boolean(data.DB_HOST && data.DB_USER && data.DB_PASSWORD && data.DB_NAME),
    {
      message:
        'Provide either DATABASE_URL or all of DB_HOST, DB_USER, DB_PASSWORD, DB_NAME',
    },
  )
  .refine(
    (data) => data.AI_PROVIDER !== 'gemini' || Boolean(data.GEMINI_API_KEY),
    {
      message: 'GEMINI_API_KEY is required when AI_PROVIDER=gemini',
    },
  )
  .refine(
    (data) => data.NODE_ENV !== 'production' || Boolean(data.JWT_SECRET),
    {
      message: 'JWT_SECRET (min 16 chars) is required when NODE_ENV=production',
    },
  )
  .transform((data) => ({
    ...data,
    JWT_SECRET: data.JWT_SECRET ?? 'dev-only-jwt-secret-change-me',
  }));

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(`Invalid environment variables: ${parsed.error.message}`);
  }
  return parsed.data;
}
