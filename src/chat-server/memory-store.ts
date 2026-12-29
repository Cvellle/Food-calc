import type {ChatMessage} from '../lib/features/chat/types';
import {
  GENERAL,
  HISTORY_SIZE,
  MAX_ROOMS,
  PRESENCE_TTL_MS,
  ROOM_TTL_MS,
  toKey,
  type ChatStore
} from './chat-store';

type Room = {
  name: string;
  expiresAt: number;
  messages: ChatMessage[];
  /** Expiry time by socket id. */
  members: Map<string, number>;
};

/** For local development, where one process serves everybody. */
export function createMemoryStore(): ChatStore {
  const names = new Map<string, {ownerId: string; expiresAt: number}>();
  const rooms = new Map<string, Room>();
  const newRoom = (name: string, expiresAt: number): Room => ({
    name,
    expiresAt,
    messages: [],
    members: new Map()
  });
  rooms.set(GENERAL, newRoom(GENERAL, Infinity));

  function removeExpired(): void {
    const now = Date.now();
    for (const [key, {expiresAt}] of names) {
      if (expiresAt <= now) names.delete(key);
    }
    for (const [id, room] of rooms) {
      if (room.expiresAt <= now) rooms.delete(id);
      for (const [socketId, expiresAt] of room.members) {
        if (expiresAt <= now) room.members.delete(socketId);
      }
    }
  }

  const store: ChatStore = {
    async claimName(name, ownerId) {
      removeExpired();
      const holder = names.get(toKey(name));
      if (holder && holder.ownerId !== ownerId) return false;
      names.set(toKey(name), {
        ownerId,
        expiresAt: Date.now() + PRESENCE_TTL_MS
      });
      return true;
    },
    async createRoom(id, name) {
      removeExpired();
      if (rooms.has(id)) return 'exists';
      if (rooms.size >= MAX_ROOMS) return 'full';
      rooms.set(id, newRoom(name, Date.now() + ROOM_TTL_MS));
      return 'ok';
    },
    async hasRoom(id) {
      removeExpired();
      return rooms.has(id);
    },
    async listRooms() {
      removeExpired();
      return [...rooms].map(([id, {name, members}]) => ({
        id,
        name,
        memberCount: members.size
      }));
    },
    async renewPresence({socketId, roomId, name, ownerId}) {
      await store.claimName(name, ownerId);
      const room = rooms.get(roomId);
      if (!room) return;
      room.members.set(socketId, Date.now() + PRESENCE_TTL_MS);
      if (roomId !== GENERAL) room.expiresAt = Date.now() + ROOM_TTL_MS;
    },
    async leaveRoom(roomId, socketId) {
      rooms.get(roomId)?.members.delete(socketId);
    },
    async addMessage(message) {
      const room = rooms.get(message.roomId);
      if (!room) return;
      room.messages = [...room.messages, message].slice(-HISTORY_SIZE);
    },
    async getMessages(roomId) {
      return rooms.get(roomId)?.messages ?? [];
    }
  };
  return store;
}
