import {createHash, randomUUID} from 'node:crypto';
import type {Server as HttpServer} from 'node:http';
import {
  Server,
  type DefaultEventsMap,
  type ServerOptions,
  type Socket
} from 'socket.io';
import {verifyChatToken} from '../lib/auth/chat-token';
import {safeErrorMessage} from '../lib/db/safe-error-message';
import {CHAT_PATH} from '../lib/features/chat/chat-endpoint';
import {
  handshakeSchema,
  messageSchema,
  nicknameSchema,
  roomNameSchema
} from '../lib/features/chat/schemas';
import type {
  ChatIdentity,
  ChatMessage,
  ChatRejection,
  ChatResult,
  ClientToServerEvents,
  ServerToClientEvents
} from '../lib/features/chat/types';
import {GENERAL, HEARTBEAT_MS, toKey, type ChatStore} from './chat-store';

const RATE_LIMIT = {actions: 8, perMs: 5000};

type SocketData = {
  self: ChatIdentity;
  roomId: string;
  recentActions: number[];
  /** Settles when all earlier work for this socket is done. */
  queue: Promise<void>;
};
type ChatServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  DefaultEventsMap,
  SocketData
>;
type ChatSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  DefaultEventsMap,
  SocketData
>;

export type ChatBackend = {
  store: ChatStore;
  /** Needed when several servers share the store. */
  adapter?: ServerOptions['adapter'];
};

function logError(err: unknown): void {
  console.error('[chat]', safeErrorMessage(err));
}

function isRateLimited(socket: ChatSocket): boolean {
  const now = Date.now();
  const recent = socket.data.recentActions.filter(
    (time) => now - time < RATE_LIMIT.perMs
  );
  const isLimited = recent.length >= RATE_LIMIT.actions;
  if (!isLimited) recent.push(now);
  socket.data.recentActions = recent;
  return isLimited;
}

/** Runs a socket's work in order, so quick room switches can't overlap. */
function enqueue(socket: ChatSocket, work: () => Promise<void>): void {
  socket.data.queue = socket.data.queue.then(work).catch(logError);
}

export function createChatServer(
  httpServer: HttpServer,
  {store, adapter}: ChatBackend
): ChatServer {
  const io: ChatServer = new Server(httpServer, {
    path: CHAT_PATH,
    // Vercel serves the function at this exact path only
    addTrailingSlash: false,
    transports: ['websocket'],
    maxHttpBufferSize: 10_000,
    serveClient: false,
    ...(adapter && {adapter})
  });

  const renewPresence = ({id, data: {self, roomId}}: ChatSocket) =>
    store.renewPresence({
      socketId: id,
      roomId,
      name: self.name,
      ownerId: self.id
    });

  async function broadcastRooms(): Promise<void> {
    io.emit('rooms', await store.listRooms());
  }

  async function enterRoom(socket: ChatSocket, roomId: string): Promise<void> {
    const previousId = socket.data.roomId;
    if (previousId !== roomId) {
      await socket.leave(previousId);
      await store.leaveRoom(previousId, socket.id);
    }
    // Joins before reading the history, so no message falls in between
    await socket.join(roomId);
    socket.data.roomId = roomId;
    await renewPresence(socket);
    socket.emit('joined', {
      self: socket.data.self,
      roomId,
      messages: await store.getMessages(roomId)
    });
    await broadcastRooms();
  }

  async function authenticate(
    auth: unknown
  ): Promise<ChatRejection | Pick<SocketData, 'self' | 'roomId'>> {
    const handshake = handshakeSchema.safeParse(auth);
    if (!handshake.success) return 'unauthorized';
    const {clientId, token, nickname, roomId} = handshake.data;

    let accountName: string | null = null;
    if (token !== null) {
      try {
        accountName = verifyChatToken(token).name;
      } catch {
        return 'unauthorized';
      }
    }

    // Others only see the hash, so they can't take over this identity
    const id = createHash('sha256').update(clientId).digest('hex');
    let name = accountName;
    if (nickname.trim()) {
      const parsed = nicknameSchema.safeParse(nickname);
      if (!parsed.success) return 'nicknameInvalid';
      if (!(await store.claimName(parsed.data, id))) return 'nicknameTaken';
      name = parsed.data;
    }
    if (name === null) return 'nicknameRequired';

    return {
      self: {id, name, isGuest: accountName === null},
      roomId:
        roomId !== null && (await store.hasRoom(roomId)) ? roomId : GENERAL
    };
  }

  io.use((socket, next) => {
    authenticate(socket.handshake.auth).then(
      (result) => {
        if (typeof result === 'string') return next(new Error(result));
        socket.data = {...result, recentActions: [], queue: Promise.resolve()};
        next();
      },
      (err: unknown) => {
        logError(err);
        next(new Error('failed'));
      }
    );
  });

  async function joinRoom(
    socket: ChatSocket,
    roomId: unknown
  ): Promise<ChatResult> {
    if (typeof roomId !== 'string' || !(await store.hasRoom(roomId))) {
      return {ok: false, error: 'roomNotFound'};
    }
    await enterRoom(socket, roomId);
    return {ok: true};
  }

  async function createRoom(
    socket: ChatSocket,
    input: unknown
  ): Promise<ChatResult> {
    const name = roomNameSchema.safeParse(input);
    if (!name.success) return {ok: false, error: 'invalid'};
    const roomId = toKey(name.data);
    const result = await store.createRoom(roomId, name.data);
    if (result === 'exists') return {ok: false, error: 'roomExists'};
    if (result === 'full') return {ok: false, error: 'tooManyRooms'};
    await enterRoom(socket, roomId);
    return {ok: true};
  }

  async function sendMessage(
    socket: ChatSocket,
    input: unknown
  ): Promise<ChatResult> {
    const text = messageSchema.safeParse(input);
    if (!text.success) return {ok: false, error: 'invalid'};
    const {roomId, self} = socket.data;
    const message: ChatMessage = {
      id: randomUUID(),
      roomId,
      sender: self,
      text: text.data,
      sentAt: Date.now()
    };
    await store.addMessage(message);
    io.to(roomId).emit('message', message);
    return {ok: true};
  }

  io.on('connection', (socket) => {
    // Clients can send anything, including a missing or fake acknowledgement
    const handle =
      (action: (socket: ChatSocket, input: unknown) => Promise<ChatResult>) =>
      (input: unknown, ack: unknown): void => {
        const reply = (result: ChatResult) => {
          if (typeof ack === 'function') ack(result);
        };
        if (isRateLimited(socket)) return reply({ok: false, error: 'tooFast'});
        enqueue(socket, async () => {
          try {
            reply(await action(socket, input));
          } catch (err) {
            logError(err);
            reply({ok: false, error: 'failed'});
          }
        });
      };

    socket.on('room:join', handle(joinRoom));
    socket.on('room:create', handle(createRoom));
    socket.on('message:send', handle(sendMessage));
    socket.on('disconnect', () =>
      enqueue(socket, async () => {
        await store.leaveRoom(socket.data.roomId, socket.id);
        await broadcastRooms();
      })
    );

    enqueue(socket, () => enterRoom(socket, socket.data.roomId));
  });

  // Also refreshes the counts after another server stopped without notice
  const heartbeat = setInterval(async () => {
    const sockets = [...io.of('/').sockets.values()];
    if (sockets.length === 0) return;
    try {
      await Promise.all(sockets.map(renewPresence));
      io.local.emit('rooms', await store.listRooms());
    } catch (err) {
      logError(err);
    }
  }, HEARTBEAT_MS);
  heartbeat.unref();
  httpServer.once('close', () => clearInterval(heartbeat));

  return io;
}
