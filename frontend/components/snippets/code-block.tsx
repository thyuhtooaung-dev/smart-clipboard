"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { codeToHtml } from "shiki";

interface CodeBlockProps {
  code: string;
  language: string;
}

export function CodeBlock({ code, language }: CodeBlockProps) {
  const { resolvedTheme } = useTheme();
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const theme =
      resolvedTheme === "light"
        ? "github-light-default"
        : "github-dark-default";

    codeToHtml(code, {
      lang: language || "bash",
      theme,
    })
      .then((result) => {
        if (active) setHtml(result);
      })
      .catch(() => {
        if (active) setHtml(null);
      });

    return () => {
      active = false;
    };
  }, [code, language, resolvedTheme]);

  if (!html) {
    return (
      <pre className="m-0 overflow-x-auto whitespace-pre-wrap break-words p-4 font-mono text-[13px] leading-relaxed text-foreground">
        <code>{code}</code>
      </pre>
    );
  }

  return (
    <div
      className="shiki-container overflow-x-auto"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: shiki outputs safely escaped HTML
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
