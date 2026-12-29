import type {ChatMessage, ChatRoom} from '../lib/features/chat/types';

export const GENERAL = 'general';
export const HISTORY_SIZE = 50;
export const MAX_ROOMS = 100;

/**
 * Servers can stop without notice, so presence expires unless it is renewed
 * every HEARTBEAT_MS.
 */
export const HEARTBEAT_MS = 25_000;
export const PRESENCE_TTL_MS = 60_000;
/** Lets the last member reload the page without losing the room. */
export const ROOM_TTL_MS = 5 * 60_000;

export type Presence = {
  socketId: string;
  roomId: string;
  name: string;
  /** Public id of the browser. */
  ownerId: string;
};

export type ChatStore = {
  /** Reserves or renews a name. False when another browser holds it. */
  claimName: (name: string, ownerId: string) => Promise<boolean>;
  createRoom: (id: string, name: string) => Promise<'ok' | 'exists' | 'full'>;
  hasRoom: (id: string) => Promise<boolean>;
  listRooms: () => Promise<ChatRoom[]>;
  /** Counts the member and keeps the room and the name from expiring. */
  renewPresence: (presence: Presence) => Promise<void>;
  leaveRoom: (roomId: string, socketId: string) => Promise<void>;
  addMessage: (message: ChatMessage) => Promise<void>;
  getMessages: (roomId: string) => Promise<ChatMessage[]>;
};

export const toKey = (name: string): string => name.toLowerCase();
