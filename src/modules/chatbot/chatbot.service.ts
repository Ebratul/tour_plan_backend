import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { logToDb } from '../../utils/logger';
import type { AuthUser } from '../../types/express';
import { SettingService } from '../setting/setting.service';
import type { ChatInput, ChatReply } from './chatbot.interface';

const callAgent = async <T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? 90_000);
  try {
    const res = await fetch(`${env.RAG_AGENT_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { 'content-type': 'application/json', 'x-internal-key': env.INTERNAL_API_KEY, ...(init.headers ?? {}) },
    });
    const body = (await res.json().catch(() => ({}))) as { detail?: string; message?: string } & T;
    if (!res.ok) throw new AppError(res.status === 422 ? 400 : 503, body.detail ?? body.message ?? 'The assistant could not answer', 'ASSISTANT_ERROR');
    return body;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logToDb({ level: 'ERROR', message: `rag_agent unreachable at ${path}`, path, stack: err instanceof Error ? err.stack : String(err) });
    throw new AppError(503, 'The assistant is offline right now. You can still search and book from the menu', 'ASSISTANT_UNAVAILABLE');
  } finally {
    clearTimeout(timer);
  }
};

export const ChatbotService = {
  async message(input: ChatInput, user?: AuthUser): Promise<ChatReply> {
    if (!SettingService.getCached<boolean>('ai_enabled', true)) throw new AppError(503, 'The assistant is turned off', 'ASSISTANT_DISABLED');
    const max = SettingService.getCached<number>('ai_max_input_chars', 4000);
    if (input.message.length > max) throw new AppError(400, `Message is too long. Keep it under ${max} characters`, 'MESSAGE_TOO_LONG');
    return callAgent<ChatReply>('/chat', {
      method: 'POST',
      body: JSON.stringify({ message: input.message, session_id: input.sessionId, locale: input.locale, user: user ? { id: user.id, name: user.name, role: user.role } : null }),
    });
  },
  reindex: () => callAgent<{ chunks: number; documents: number }>('/ingest', { method: 'POST', timeoutMs: 600_000 }),
  status: () => callAgent<Record<string, unknown>>('/health', { timeoutMs: 10_000 }),
};
