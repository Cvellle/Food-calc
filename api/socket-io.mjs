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
sub.on('message', (_channel, message) =>
  io.emit('message', JSON.parse(message))
);

io.on('connection', (socket) => {
  socket.on('message', (message) => {
    const name = message?.name;
    const text = message?.text;
    // Anyone can send anything, so only accept short text
    if (typeof name !== 'string' || name.length > 100) return;
    if (typeof text !== 'string' || text.length > 500) return;
    const json = JSON.stringify({name, text});
    pub
      .multi()
      .rpush('chat:history', json)
      .ltrim('chat:history', -50, -1)
      .publish('chat', json)
      .exec()
      .catch(console.error);
  });

  // Show new visitors the last 50 messages
  pub
    .lrange('chat:history', 0, -1)
    .then((history) =>
      socket.emit(
        'history',
        history.map((json) => JSON.parse(json))
      )
    )
    .catch(console.error);
});

export default server;
