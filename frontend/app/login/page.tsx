"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Moon, Sun, Terminal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getAuthToken } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import {
  type LoginFormValues,
  loginFormSchema,
  type RegisterFormValues,
  registerFormSchema,
} from "@/schemas/auth.schema";
import { authService } from "@/services/auth/auth.service";
import { getErrorMessage } from "@/utils/error-handler";

type AuthMode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (getAuthToken()) {
      router.replace("/");
    }
  }, [router]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const isDark = mounted && resolvedTheme === "dark";

  const handleLogin = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      await authService.login(values);
      toast.success("Signed in");
      router.replace("/");
    } catch (error) {
      toast.error(getErrorMessage(error, "Invalid email or password"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (values: RegisterFormValues) => {
    setIsSubmitting(true);
    try {
      await authService.register(values);
      toast.success("Account created");
      router.replace("/");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create account"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="absolute right-4 top-4">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => setTheme(isDark ? "light" : "dark")}
          className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>

      <div className="w-full max-w-sm overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border bg-sidebar px-4 py-2.5 font-mono">
          <div className="flex items-center gap-2">
            <Terminal className="size-4 text-primary" />
            <span className="text-xs font-semibold tracking-tight text-foreground">
              smart-clipboard
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground">
            {mode === "login" ? "auth/login" : "auth/register"}
          </span>
        </div>

        <div className="p-5">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-md border border-border bg-background p-1 font-mono text-xs">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={cn(
                "rounded py-1.5 transition",
                mode === "login"
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("register")}
              className={cn(
                "rounded py-1.5 transition",
                mode === "register"
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              register
            </button>
          </div>

          {mode === "login" ? (
            <form
              onSubmit={loginForm.handleSubmit(handleLogin)}
              className="space-y-3.5"
            >
              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  email
                </span>
                <input
                  {...loginForm.register("email")}
                  type="email"
                  autoComplete="email"
                  placeholder="you@domain.com"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
                {loginForm.formState.errors.email && (
                  <p className="font-mono text-[11px] text-destructive">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  password
                </span>
                <input
                  {...loginForm.register("password")}
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
                {loginForm.formState.errors.password && (
                  <p className="font-mono text-[11px] text-destructive">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </label>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-9 w-full gap-2 rounded-md font-mono text-xs font-medium"
              >
                {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
                {isSubmitting ? "authenticating..." : "$ sign in"}
              </Button>
            </form>
          ) : (
            <form
              onSubmit={registerForm.handleSubmit(handleRegister)}
              className="space-y-3.5"
            >
              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  name
                </span>
                <input
                  {...registerForm.register("name")}
                  type="text"
                  autoComplete="name"
                  placeholder="dev"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
                {registerForm.formState.errors.name && (
                  <p className="font-mono text-[11px] text-destructive">
                    {registerForm.formState.errors.name.message}
                  </p>
                )}
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  email
                </span>
                <input
                  {...registerForm.register("email")}
                  type="email"
                  autoComplete="email"
                  placeholder="you@domain.com"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
                {registerForm.formState.errors.email && (
                  <p className="font-mono text-[11px] text-destructive">
                    {registerForm.formState.errors.email.message}
                  </p>
                )}
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[11px] text-muted-foreground">
                  password
                </span>
                <input
                  {...registerForm.register("password")}
                  type="password"
                  autoComplete="new-password"
                  placeholder="min 8 chars"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground outline-none transition focus:border-ring focus:ring-1 focus:ring-ring/30"
                />
                {registerForm.formState.errors.password && (
                  <p className="font-mono text-[11px] text-destructive">
                    {registerForm.formState.errors.password.message}
                  </p>
                )}
              </label>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 h-9 w-full gap-2 rounded-md font-mono text-xs font-medium"
              >
                {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
                {isSubmitting ? "creating..." : "$ create account"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
