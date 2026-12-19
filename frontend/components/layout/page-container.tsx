import type { ReactNode } from "react";
import { cn } from "@/lib";

interface PageContainerProps {
  children: ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <main
      className={cn(
        "mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6",
        className,
      )}
    >
      {children}
    </main>
  );
}
