import {Server} from 'socket.io';

// Local chat, started by "npm run dev". The production chat is in api/socket-io.mjs.
const io = new Server(3002, {
  path: '/api/socket-io',
  addTrailingSlash: false,
  transports: ['websocket']
});

io.on('connection', (socket) => {
  socket.on('message', (text) => io.emit('message', text));
});
