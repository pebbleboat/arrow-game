import {createServer} from 'node:http';
import {env} from './config/env';
import {createApp} from './app';
import {logger} from './lib/logger';

const app = createApp();
const server = createServer(app);

const shutdown = (signal: string) => {
  logger.info('shutdown_signal', {signal});

  const forceTimer = setTimeout(() => {
    logger.error('shutdown_timeout', {timeoutMs: env.shutdownTimeoutMs});
    process.exit(1);
  }, env.shutdownTimeoutMs);

  server.close(err => {
    clearTimeout(forceTimer);
    if (err) {
      logger.error('shutdown_error', {message: err.message});
      process.exit(1);
    }
    logger.info('shutdown_complete');
    process.exit(0);
  });
};

server.listen(env.port, () => {
  logger.info('server_started', {
    port: env.port,
    nodeEnv: env.nodeEnv,
  });
});

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', reason => {
  logger.error('unhandled_rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
  });
});

process.on('uncaughtException', err => {
  logger.error('uncaught_exception', {message: err.message, stack: err.stack});
  shutdown('uncaughtException');
});
