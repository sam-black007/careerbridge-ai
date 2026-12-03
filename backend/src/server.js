import { app } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

async function startServer() {
  await connectDB();

  const server = app.listen(env.PORT, () => {
    logger.info(`CareerBridge AI backend listening on port ${env.PORT}`, {
      env: env.NODE_ENV,
    });
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info(`Received ${signal}, shutting down gracefully`);
    const forceExitTimer = setTimeout(() => {
      logger.error('Graceful shutdown timed out, forcing exit');
      process.exit(1);
    }, 10000);
    forceExitTimer.unref();

    server.close(async () => {
      try {
        await disconnectDB();
        clearTimeout(forceExitTimer);
        process.exit(0);
      } catch (err) {
        logger.error('Error disconnecting MongoDB during shutdown', {
          message: err.message,
        });
        clearTimeout(forceExitTimer);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Failed to start server', { message: err.message });
  process.exit(1);
});
