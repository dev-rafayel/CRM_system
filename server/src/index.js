import { env } from './config/env.js';
import {
  connectWithRetry,
  disconnectFromDatabase,
} from './database/connections.js';
import { createApp } from './app.js';

async function createServer() {
  await connectWithRetry();

  const app = createApp();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Server is running at http://localhost:${env.PORT}`);
    // const smtpOk = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS;
    // if (!smtpOk) {
    //   console.warn(
    //     '[startup] SMTP not configured in server/.env — invites will fail until SMTP_HOST, SMTP_USER and SMTP_PASS are set.',
    //   );
    // } else if (
      // env.SMTP_HOST?.includes('gmail') &&
    //   env.SMTP_PASS?.length !== 16
    // ) {
    //   console.warn(
    //     `[startup] SMTP_PASS length is ${env.SMTP_PASS.length} — Google App Passwords are exactly 16 characters. Update server/.env and restart.`,
    //   );
    // }

    const shutdown = async (signal) => {
      try {
        console.log(`\n${signal} recieved. Shutting down...`);
        await disconnectFromDatabase();
        process.exit(0);
      } catch (error) {
        console.error('Failed to disconnect from server', error);
        throw error;
      }
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  });
}

createServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
