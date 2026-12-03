import { config, isOssEnabled } from './config.js';
import { runSeed } from './db/seed.js';
import { closeDb } from './db/knex.js';
import { createApp } from './app.js';

async function bootstrap() {
  // Ensure schema exists and initial data is seeded idempotently
  await runSeed({ force: false });

  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    console.log(
      `[xinchen-server] Listening on http://${config.host}:${config.port} ` +
      `(env=${config.nodeEnv}, db=${config.db.client}, oss=${isOssEnabled() ? 'aliyun-oss' : 'local'}, ` +
      `smtp=${config.smtp.dryRun ? 'dry-run' : config.smtp.host || 'unconfigured'})`
    );
  });

  const shutdown = async sig => {
    console.log(`[xinchen-server] Received ${sig}, shutting down gracefully...`);
    server.close(async () => {
      await closeDb();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch(err => {
  console.error('[xinchen-server] Startup failed:', err);
  process.exit(1);
});
