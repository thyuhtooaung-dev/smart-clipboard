# Smart Clipboard

A terminal-inspired CLI command and snippet manager that automatically organizes pasted commands with AI and lets you find them using hybrid semantic search in Burmese or English.

## What It Does

- **Paste & Auto-Organize:** Save any CLI command or code snippet; an LLM automatically generates the `title`, `category`, `language`, `tags`, and a structured Burmese explanation (`explanation_my`).
- **Hybrid Search:** Combines `pgvector` cosine similarity (`<=>`) with keyword matching so natural-language queries in Burmese or English surface the exact command you need.
- **Template Placeholders:** Detects `{{variable}}` placeholders and lets you fill values inline before copying.
- **Per-User Accounts:** Email/password authentication keeps each user's snippets isolated.
- **Keyboard-First UI:** Split-pane obsidian terminal interface with Shiki syntax highlighting, pinning, usage tracking, edit/re-analyze, and a `Ctrl+K` quick finder.

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS v4, shadcn/ui, SWR, Shiki, cmdk
- **Backend:** NestJS 12, Drizzle ORM, PostgreSQL 16 + `pgvector`, Zod
- **AI:** Ollama (`qwen3.5:4b` + `nomic-embed-text`) locally · Gemini API (`gemini-3.5-flash-lite` + `gemini-embedding-001`) in production
- **Tooling:** Biome, Vitest, GitHub Actions CI/CD
