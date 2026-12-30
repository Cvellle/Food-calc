import {createServer} from 'node:http';
import {CHAT_DEV_PORT} from '../lib/features/chat/chat-endpoint';
import {createChatServer} from './create-chat-server';

/** Serves the chat next to `next dev`. Vercel runs api/socket-io.ts instead. */
export function startDevServer(): void {
  const httpServer = createServer((_req, res) => {
    res.end('ok');
  });
  createChatServer(httpServer, process.env.REDIS_URL);

  // The app itself should still run, such as when the port is in use
  httpServer.on('error', (err) => {
    console.error('[chat] could not start:', err.message);
  });
  httpServer.listen(CHAT_DEV_PORT);
}
