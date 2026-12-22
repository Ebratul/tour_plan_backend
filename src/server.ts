import type { Server } from 'node:http';
import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { logger, logToDb } from './utils/logger';
import { SettingService } from './modules/setting/setting.service';

let server: Server;

const shutdown = (signal: string) => {
  logger.info(`${signal} received, closing server`);
  server?.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};

const pruneLogs = async () => {
  const days = SettingService.getCached<number>('log_retention_days', 30);
  await prisma.log.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - days * 86_400_000) } } }).catch(() => undefined);
};

const main = async () => {
  await prisma.$connect();
  await SettingService.init();
  await pruneLogs();
  setInterval(pruneLogs, 6 * 3600_000).unref();
  setInterval(() => SettingService.reload().catch(() => undefined), 60_000).unref();
  server = app.listen(env.PORT, () => logger.info(`API ready on http://localhost:${env.PORT}`));
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'unhandled rejection');
  logToDb({ level: 'ERROR', message: `Unhandled rejection: ${String(reason)}`, stack: reason instanceof Error ? reason.stack : undefined });
});
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'uncaught exception');
  logToDb({ level: 'ERROR', message: `Uncaught exception: ${err.message}`, stack: err.stack });
  setTimeout(() => process.exit(1), 500);
});

main().catch((err) => {
  logger.fatal({ err }, 'failed to start');
  process.exit(1);
});
