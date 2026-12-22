import { api } from "@/lib/api";
import { clearAuthToken, setAuthToken } from "@/lib/auth-storage";
import {
  type AuthResponse,
  type AuthUser,
  authResponseSchema,
  type LoginFormValues,
  type RegisterFormValues,
  userSchema,
} from "@/schemas/auth.schema";

export const authService = {
  async register(values: RegisterFormValues): Promise<AuthResponse> {
    const { data } = await api.post("/auth/register", values);
    const parsed = authResponseSchema.parse(data);
    setAuthToken(parsed.accessToken);
    return parsed;
  },

  async login(values: LoginFormValues): Promise<AuthResponse> {
    const { data } = await api.post("/auth/login", values);
    const parsed = authResponseSchema.parse(data);
    setAuthToken(parsed.accessToken);
    return parsed;
  },

  async me(): Promise<AuthUser> {
    const { data } = await api.get("/auth/me");
    return userSchema.parse(data);
  },

  logout(): void {
    clearAuthToken();
  },
};
