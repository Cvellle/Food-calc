import type {Redis} from 'ioredis';
import {chatMessageSchema} from '../lib/features/chat/schemas';
import {
  GENERAL,
  HISTORY_SIZE,
  MAX_ROOMS,
  PRESENCE_TTL_MS,
  ROOM_TTL_MS,
  toKey,
  type ChatStore
} from './chat-store';

const CLAIM_SCRIPT = `
local holder = redis.call('GET', KEYS[1])
if holder and holder ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[1], 'PX', ARGV[2])
return 1`;

/** Shares the chat between all instances of the Vercel Function. */
export function createRedisStore(redis: Redis, prefix: string): ChatStore {
  // Room names expire on their own; the index finds those that still exist
  const roomIndexKey = `${prefix}:rooms`;
  const roomKey = (id: string) => `${prefix}:room:${id}`;
  const membersKey = (id: string) => `${prefix}:members:${id}`;
  const messagesKey = (id: string) => `${prefix}:messages:${id}`;
  const nameKey = (name: string) => `${prefix}:name:${toKey(name)}`;

  /** Names by id, without the general room, oldest room first. */
  async function getRoomNames(): Promise<Map<string, string>> {
    const ids = await redis.zrange(roomIndexKey, 0, -1);
    if (ids.length === 0) return new Map();
    const names = await redis.mget(ids.map(roomKey));

    const found = new Map<string, string>();
    const expired: string[] = [];
    ids.forEach((id, index) => {
      const name = names[index];
      if (name) found.set(id, name);
      else expired.push(id);
    });
    if (expired.length > 0) await redis.zrem(roomIndexKey, expired);
    return found;
  }

  const store: ChatStore = {
    async claimName(name, ownerId) {
      const claimed = await redis.eval(
        CLAIM_SCRIPT,
        1,
        nameKey(name),
        ownerId,
        PRESENCE_TTL_MS
      );
      return claimed === 1;
    },
    async createRoom(id, name) {
      if (await store.hasRoom(id)) return 'exists';
      if ((await getRoomNames()).size + 1 >= MAX_ROOMS) return 'full';
      const created = await redis.set(
        roomKey(id),
        name,
        'PX',
        ROOM_TTL_MS,
        'NX'
      );
      if (!created) return 'exists';
      await redis.zadd(roomIndexKey, Date.now(), id);
      return 'ok';
    },
    async hasRoom(id) {
      return id === GENERAL || (await redis.exists(roomKey(id))) === 1;
    },
    async listRooms() {
      const rooms = [[GENERAL, GENERAL] as const, ...(await getRoomNames())];
      const now = Date.now();
      const counts = await Promise.all(
        rooms.map(([id]) => redis.zcount(membersKey(id), now, '+inf'))
      );
      return rooms.map(([id, name], index) => ({
        id,
        name,
        memberCount: counts[index]
      }));
    },
    async renewPresence({socketId, roomId, name, ownerId}) {
      const now = Date.now();
      const members = membersKey(roomId);
      await Promise.all([
        store.claimName(name, ownerId),
        redis.zadd(members, now + PRESENCE_TTL_MS, socketId),
        redis.zremrangebyscore(members, 0, now),
        redis.pexpire(members, ROOM_TTL_MS),
        ...(roomId === GENERAL
          ? []
          : [
              redis.pexpire(roomKey(roomId), ROOM_TTL_MS),
              redis.pexpire(messagesKey(roomId), ROOM_TTL_MS)
            ])
      ]);
    },
    async leaveRoom(roomId, socketId) {
      await redis.zrem(membersKey(roomId), socketId);
    },
    async addMessage(message) {
      const key = messagesKey(message.roomId);
      await Promise.all([
        redis.rpush(key, JSON.stringify(message)),
        redis.ltrim(key, -HISTORY_SIZE, -1),
        ...(message.roomId === GENERAL ? [] : [redis.pexpire(key, ROOM_TTL_MS)])
      ]);
    },
    async getMessages(roomId) {
      const messages = await redis.lrange(messagesKey(roomId), 0, -1);
      return messages.map((json) => chatMessageSchema.parse(JSON.parse(json)));
    }
  };
  return store;
}
