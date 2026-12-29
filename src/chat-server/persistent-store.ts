import type {Redis} from 'ioredis';
import {z} from 'zod';
import type * as chatRepository from '../repositories/chat.repository';
import type {StoredRoom} from '../repositories/chat.repository';
import {
  GENERAL,
  HISTORY_SIZE,
  MAX_ROOMS,
  PRESENCE_TTL_MS,
  toKey,
  type ChatStore
} from './chat-store';

const ROOMS_CACHE_MS = 60 * 60_000;
const UNUSED_ROOM_MS = 30 * 24 * 60 * 60_000;

const roomsSchema = z.array(z.object({id: z.string(), name: z.string()}));

const CLAIM_SCRIPT = `
local holder = redis.call('GET', KEYS[1])
if holder and holder ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[1], 'PX', ARGV[2])
return 1`;

export type ChatRepository = typeof chatRepository;

/**
 * Keeps rooms and messages in the database, and who is online in Redis. The
 * room list is cached in Redis, because the regular presence updates need it
 * and would otherwise keep the database awake.
 */
export function createPersistentStore(
  redis: Redis,
  repository: ChatRepository,
  prefix: string
): ChatStore {
  const roomsKey = `${prefix}:room-list`;
  const membersKey = (id: string) => `${prefix}:members:${id}`;
  const nameKey = (name: string) => `${prefix}:name:${toKey(name)}`;

  async function reloadRooms(): Promise<StoredRoom[]> {
    let rooms = await repository.findRooms();
    if (!rooms.some(({id}) => id === GENERAL)) {
      await repository.insertRoom({id: GENERAL, name: GENERAL});
      rooms = await repository.findRooms();
    }
    await redis.set(roomsKey, JSON.stringify(rooms), 'PX', ROOMS_CACHE_MS);
    return rooms;
  }

  async function getRooms(): Promise<StoredRoom[]> {
    const cached = await redis.get(roomsKey);
    return cached ? roomsSchema.parse(JSON.parse(cached)) : reloadRooms();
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
      if ((await getRooms()).length >= MAX_ROOMS) {
        const unusedSince = new Date(Date.now() - UNUSED_ROOM_MS);
        await repository.deleteRoomsUnusedSince(unusedSince, GENERAL);
        if ((await reloadRooms()).length >= MAX_ROOMS) return 'full';
      }
      const isNew = await repository.insertRoom({id, name});
      await reloadRooms();
      return isNew ? 'ok' : 'exists';
    },
    async hasRoom(id) {
      return (await getRooms()).some((room) => room.id === id);
    },
    async listRooms() {
      const rooms = await getRooms();
      const now = Date.now();
      const counts = await Promise.all(
        rooms.map(({id}) => redis.zcount(membersKey(id), now, '+inf'))
      );
      return rooms.map((room, index) => ({
        ...room,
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
        redis.pexpire(members, PRESENCE_TTL_MS)
      ]);
    },
    async leaveRoom(roomId, socketId) {
      await redis.zrem(membersKey(roomId), socketId);
    },
    addMessage: (message) => repository.insertMessage(message),
    getMessages: (roomId) => repository.findLatestMessages(roomId, HISTORY_SIZE)
  };
  return store;
}
