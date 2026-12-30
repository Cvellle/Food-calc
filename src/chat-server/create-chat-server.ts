import {randomUUID} from 'node:crypto';
import type {Server as HttpServer} from 'node:http';
import {Redis} from 'ioredis';
import {Server} from 'socket.io';
import {z} from 'zod';
import {CHAT_PATH} from '../lib/features/chat/chat-endpoint';
import {
  HISTORY_SIZE,
  MESSAGE_MAX,
  type ChatMessage,
  type ClientToServerEvents,
  type ServerToClientEvents
} from '../lib/features/chat/types';

const draftSchema = z.object({
  name: z.string().trim().min(1).max(100),
  text: z.string().trim().min(1).max(MESSAGE_MAX)
});

type Channel = {
  getHistory: () => Promise<ChatMessage[]>;
  publish: (message: ChatMessage) => Promise<void>;
};
type OnMessage = (message: ChatMessage) => void;

function logError(err: unknown): void {
  console.error('[chat]', err instanceof Error ? err.message : err);
}

/** Enough for a single server. Messages are lost when it stops. */
function createMemoryChannel(onMessage: OnMessage): Channel {
  let history: ChatMessage[] = [];
  return {
    getHistory: async () => history,
    publish: async (message) => {
      history = [...history, message].slice(-HISTORY_SIZE);
      onMessage(message);
    }
  };
}

/** Shares messages between all servers that use the same Redis database. */
function createRedisChannel(
  url: string,
  httpServer: HttpServer,
  onMessage: OnMessage
): Channel {
  // Keeps preview deployments apart from production
  const key = `simple-chat:${process.env.VERCEL_ENV ?? 'local'}`;
  const redis = new Redis(url);
  // A subscribed connection can't run other commands
  const subscriber = redis.duplicate();
  redis.on('error', logError);
  subscriber.on('error', logError);
  subscriber.on('message', (_channel, json) => onMessage(JSON.parse(json)));
  subscriber.subscribe(key).catch(logError);
  httpServer.once('close', () => {
    redis.disconnect();
    subscriber.disconnect();
  });

  return {
    getHistory: async () =>
      (await redis.lrange(key, 0, -1)).map((json) => JSON.parse(json)),
    publish: async (message) => {
      const json = JSON.stringify(message);
      await redis.rpush(key, json);
      await redis.ltrim(key, -HISTORY_SIZE, -1);
      await redis.publish(key, json);
    }
  };
}

export function createChatServer(
  httpServer: HttpServer,
  redisUrl?: string
): void {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(
    httpServer,
    {
      path: CHAT_PATH,
      // Vercel serves the function at this exact path only
      addTrailingSlash: false,
      transports: ['websocket'],
      maxHttpBufferSize: 10_000,
      serveClient: false
    }
  );
  const onMessage: OnMessage = (message) => io.emit('messages', [message]);
  const channel = redisUrl
    ? createRedisChannel(redisUrl, httpServer, onMessage)
    : createMemoryChannel(onMessage);

  io.on('connection', (socket) => {
    channel
      .getHistory()
      .then((history) => socket.emit('messages', history))
      .catch(logError);

    // Clients can send anything, so neither argument can be trusted
    socket.on('send', async (input: unknown, ack: unknown) => {
      const reply = (isSent: boolean) => {
        if (typeof ack === 'function') ack(isSent);
      };
      const draft = draftSchema.safeParse(input);
      if (!draft.success) return reply(false);
      try {
        await channel.publish({
          ...draft.data,
          id: randomUUID(),
          sentAt: Date.now()
        });
        reply(true);
      } catch (err) {
        logError(err);
        reply(false);
      }
    });
  });
}
