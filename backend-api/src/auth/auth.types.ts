export interface AuthUser {
  sub: string;
  email: string;
  name: string;
}

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface AuthResponse {
  accessToken: string;
  user: SafeUser;
}
