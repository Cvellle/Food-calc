import {Server} from 'socket.io';

// Local chat, started by "npm run dev". The production chat is in api/socket-io.mjs.
const io = new Server(3002, {
  path: '/api/socket-io',
  addTrailingSlash: false,
  transports: ['websocket']
});

// The last 50 messages, lost on restart
let history = [];

io.on('connection', (socket) => {
  socket.emit('history', history);
  socket.on('message', (message) => {
    history = [...history, message].slice(-50);
    io.emit('message', message);
  });
});
