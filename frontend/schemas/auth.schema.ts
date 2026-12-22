import { z } from "zod";

export const userSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  createdAt: z.string(),
});

export const authResponseSchema = z.object({
  accessToken: z.string(),
  user: userSchema,
});

export const loginFormSchema = z.object({
  email: z.email("Valid email required"),
  password: z.string().min(1, "Password required"),
});

export const registerFormSchema = z.object({
  name: z.string().trim().min(1, "Name required").max(120),
  email: z.email("Valid email required"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export type AuthUser = z.infer<typeof userSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type RegisterFormValues = z.infer<typeof registerFormSchema>;
