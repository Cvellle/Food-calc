import {createServer} from 'node:http';
import * as chatRepository from '../repositories/chat.repository';
import {CHAT_DEV_PORT} from '../lib/features/chat/chat-endpoint';
import {createChatServer} from './create-chat-server';
import {createMemoryStore} from './memory-store';
import {connectBackend} from './persistent-backend';

/** Serves the chat next to `next dev`. Vercel runs api/socket-io.ts instead. */
export function startDevServer(): void {
  const redisUrl = process.env.REDIS_URL;
  const httpServer = createServer((_req, res) => {
    res.end('ok');
  });
  createChatServer(
    httpServer,
    redisUrl
      ? connectBackend(redisUrl, chatRepository)
      : {store: createMemoryStore()}
  );

  // The app itself should still run, such as when the port is in use
  httpServer.on('error', (err) => {
    console.error('[chat] could not start:', err.message);
  });
  httpServer.listen(CHAT_DEV_PORT, () => {
    console.log(
      `[chat] listening on port ${CHAT_DEV_PORT}, using ${redisUrl ? 'Redis and the database' : 'memory'}`
    );
  });
}
