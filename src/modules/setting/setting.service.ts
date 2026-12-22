import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { AI_GROUPS, PUBLIC_GROUPS, SETTING_DEFINITIONS } from './setting.constant';
import type { SettingView } from './setting.interface';

type Value = string | number | boolean;
const cache = new Map<string, Value>();
const defs = new Map(SETTING_DEFINITIONS.map((d) => [d.key, d]));

const mask = (v: Value) => {
  const s = String(v ?? '');
  return s ? `••••${s.slice(-4)}` : '';
};

const coerce = (key: string, value: Value): Value => {
  const def = defs.get(key);
  if (!def) throw new AppError(400, `Unknown setting ${key}`, 'UNKNOWN_SETTING');
  if (def.type === 'number') {
    const n = Number(value);
    if (!Number.isFinite(n)) throw new AppError(400, `${def.label} must be a number`, 'VALIDATION_ERROR');
    return n;
  }
  if (def.type === 'boolean') return value === true || value === 'true';
  if (def.type === 'select' && def.options && !def.options.includes(String(value))) {
    throw new AppError(400, `${def.label} must be one of ${def.options.join(', ')}`, 'VALIDATION_ERROR');
  }
  return String(value);
};

export const SettingService = {
  /** Insert missing defaults and load every value into memory. */
  async init() {
    const existing = await prisma.setting.findMany();
    const have = new Set(existing.map((s) => s.key));
    const missing = SETTING_DEFINITIONS.filter((d) => !have.has(d.key));
    if (missing.length) {
      await prisma.setting.createMany({
        data: missing.map((d) => ({ key: d.key, value: d.value as Prisma.InputJsonValue, group: d.group, label: d.label, type: d.type, isSecret: d.type === 'secret', description: d.description })),
        skipDuplicates: true,
      });
    }
    await SettingService.reload();
  },

  async reload() {
    const rows = await prisma.setting.findMany();
    cache.clear();
    for (const r of rows) cache.set(r.key, r.value as Value);
  },

  getCached<T extends Value>(key: string, fallback: T): T {
    return (cache.has(key) ? cache.get(key) : (defs.get(key)?.value ?? fallback)) as T;
  },

  values(groups: string[], reveal = false) {
    return SETTING_DEFINITIONS.filter((d) => groups.includes(d.group)).reduce<Record<string, Value>>((acc, d) => {
      const v = SettingService.getCached(d.key, d.value);
      acc[d.key] = d.type === 'secret' && !reveal ? mask(v) : v;
      return acc;
    }, {});
  },

  listAll(): SettingView[] {
    return SETTING_DEFINITIONS.map((d) => {
      const v = SettingService.getCached(d.key, d.value);
      return { ...d, value: d.type === 'secret' ? mask(v) : v, isSecret: d.type === 'secret', isSet: String(v ?? '') !== '' };
    });
  },

  async update(values: Record<string, Value>) {
    for (const [key, raw] of Object.entries(values)) {
      const def = defs.get(key);
      if (!def) throw new AppError(400, `Unknown setting ${key}`, 'UNKNOWN_SETTING');
      if (def.type === 'secret' && typeof raw === 'string' && raw.startsWith('••••')) continue; // unchanged mask
      const value = coerce(key, raw);
      await prisma.setting.upsert({
        where: { key },
        update: { value: value as Prisma.InputJsonValue },
        create: { key, value: value as Prisma.InputJsonValue, group: def.group, label: def.label, type: def.type, isSecret: def.type === 'secret' },
      });
    }
    await SettingService.reload();
    return SettingService.listAll();
  },

  publicValues: () => SettingService.values(PUBLIC_GROUPS),
  aiConfig: () => SettingService.values(AI_GROUPS, true),
};
