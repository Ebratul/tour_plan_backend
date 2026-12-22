import type { Role, UserStatus } from '@prisma/client';

export interface UpdateMeInput {
  name?: string;
  phone?: string;
  avatarUrl?: string;
  preferredLanguage?: 'en' | 'bn';
}

export interface AdminUserInput {
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role: Role;
  status?: UserStatus;
}
