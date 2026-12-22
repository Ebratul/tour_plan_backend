import type { Role } from '@prisma/client';
import type { LocalizedText } from '../../types/common';

export interface NotifyInput {
  type: string;
  title: LocalizedText;
  body: LocalizedText;
  href?: string;
}

export interface BroadcastInput extends NotifyInput {
  audience: 'ALL' | Role;
}
