import type { Role } from '@prisma/client';

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: Exclude<Role, 'ADMIN'>;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: { id: string; name: string; email: string; role: Role; avatarUrl: string | null; preferredLanguage: string };
}
