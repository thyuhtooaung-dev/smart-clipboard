const VARIABLE_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_-]*)\s*\}\}/g;

export function extractVariables(content: string): string[] {
  const seen = new Set<string>();
  const matches = content.matchAll(VARIABLE_PATTERN);
  for (const match of matches) {
    const name = match[1]?.trim();
    if (name) seen.add(name);
  }
  return Array.from(seen);
}

export function applyVariables(
  content: string,
  values: Record<string, string>,
): string {
  return content.replace(VARIABLE_PATTERN, (full, rawName: string) => {
    const name = rawName.trim();
    const value = values[name];
    return value && value.length > 0 ? value : full;
  });
}

const SUPPORTED_LANGUAGES = new Set([
  "bash",
  "sh",
  "shell",
  "powershell",
  "sql",
  "typescript",
  "ts",
  "javascript",
  "js",
  "json",
  "yaml",
  "yml",
  "dockerfile",
  "python",
  "go",
  "rust",
  "css",
  "html",
]);

export function detectLanguage(
  content: string,
  explicit?: string | null,
): string {
  if (explicit) {
    const normalized = explicit.trim().toLowerCase();
    if (SUPPORTED_LANGUAGES.has(normalized)) {
      if (normalized === "sh" || normalized === "shell") return "bash";
      if (normalized === "ts") return "typescript";
      if (normalized === "js") return "javascript";
      if (normalized === "yml") return "yaml";
      return normalized;
    }
  }

  const trimmed = content.trim();
  const lower = trimmed.toLowerCase();

  if (
    /\b(select|insert|update|delete|create table|alter table)\b/i.test(lower)
  ) {
    return "sql";
  }
  if (/^(from|run|cmd|entrypoint|workdir|copy|expose)\s+/im.test(trimmed)) {
    return "dockerfile";
  }
  if (
    /\b(import|export|const|let|interface|async function|@Injectable|@Controller)\b/.test(
      trimmed,
    )
  ) {
    return "typescript";
  }
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return "json";
  }
  if (/^\s*(services:|version:|jobs:|on:)/m.test(trimmed)) {
    return "yaml";
  }
  if (/\$[A-Z]|Get-ChildItem|Remove-Item|Test-Path/.test(trimmed)) {
    return "powershell";
  }

  return "bash";
}
