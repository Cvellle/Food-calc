import {createServer} from 'node:http';
import {Redis} from 'ioredis';
import {Server} from 'socket.io';

// Production chat. Vercel runs this file at /api/socket-io.
// The local chat is in chat-server.mjs.
const server = createServer();
const io = new Server(server, {
  path: '/api/socket-io',
  addTrailingSlash: false,
  transports: ['websocket']
});

// Vercel can run several servers. Redis passes each message to all of them.
const pub = new Redis(process.env.REDIS_URL);
const sub = new Redis(process.env.REDIS_URL);
sub.subscribe('chat').catch(console.error);
sub.on('message', (_channel, text) => io.emit('message', text));

io.on('connection', (socket) => {
  socket.on('message', (text) => {
    // Anyone can send anything, so only accept short text
    if (typeof text !== 'string' || text.length > 500) return;
    pub.publish('chat', text).catch(console.error);
  });
});

export default server;
