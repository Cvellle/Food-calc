import {createAdapter} from '@socket.io/redis-adapter';
import {Redis} from 'ioredis';
import type {ChatBackend} from './create-chat-server';
import {createPersistentStore, type ChatRepository} from './persistent-store';

function logError(err: Error): void {
  console.error('[chat] redis:', err.message);
}

type PersistentBackend = ChatBackend & {close: () => Promise<void>};

/** Connects this server to all others that use the same Redis database. */
export function connectBackend(
  redisUrl: string,
  repository: ChatRepository
): PersistentBackend {
  // Keeps preview deployments apart if they share the production database
  const prefix = `chat:${process.env.VERCEL_ENV ?? 'local'}`;
  const redis = new Redis(redisUrl);
  // A subscribed connection can't run other commands
  const subscriber = redis.duplicate();
  redis.on('error', logError);
  subscriber.on('error', logError);

  // The adapter ignores the result of publish(), so without this a failure
  // would be an unhandled rejection and stop the server
  const publisher = {
    publish: (channel: string, message: string | Buffer) =>
      redis.publish(channel, message).catch(logError),
    on: redis.on.bind(redis),
    off: redis.off.bind(redis)
  };

  return {
    store: createPersistentStore(redis, repository, prefix),
    adapter: createAdapter(publisher, subscriber, {key: prefix}),
    close: async () => {
      await Promise.all([redis.quit(), subscriber.quit()]);
    }
  };
}
