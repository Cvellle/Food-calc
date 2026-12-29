import {createServer} from 'node:http';
import {createChatServer} from '../src/chat-server/create-chat-server';
import {connectRedis} from '../src/chat-server/redis';

// Lives outside src/app because Next.js route handlers can't serve Socket.io.
// See https://vercel.com/docs/functions/websockets
const url = process.env.REDIS_URL;
if (!url) throw new Error('REDIS_URL is not set');

const server = createServer((_req, res) => {
  res.end('ok');
});
createChatServer(server, connectRedis(url));

export default server;
