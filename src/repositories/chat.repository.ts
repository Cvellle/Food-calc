// Vercel compiles this file without a bundler, so it can't use the "@/" alias
import {and, desc, eq, lt, ne, notExists, gte, asc} from 'drizzle-orm';
import {db} from '../lib/db';
import {chatMessages, chatRooms} from '../lib/db/schema';
import type {ChatMessage} from '../lib/features/chat/types';

export type StoredRoom = {id: string; name: string};

/** Oldest room first. */
export async function findRooms(): Promise<StoredRoom[]> {
  return db
    .select({id: chatRooms.id, name: chatRooms.name})
    .from(chatRooms)
    .orderBy(asc(chatRooms.created_at));
}

/** Returns false when the room already exists. */
export async function insertRoom(room: StoredRoom): Promise<boolean> {
  const inserted = await db
    .insert(chatRooms)
    .values(room)
    .onConflictDoNothing()
    .returning({id: chatRooms.id});
  return inserted.length > 0;
}

/** Deletes rooms, with their messages, that nobody has used since `date`. */
export async function deleteRoomsUnusedSince(
  date: Date,
  keepId: string
): Promise<void> {
  const recentMessages = db
    .select({id: chatMessages.id})
    .from(chatMessages)
    .where(
      and(
        eq(chatMessages.room_id, chatRooms.id),
        gte(chatMessages.sent_at, date)
      )
    );
  await db
    .delete(chatRooms)
    .where(
      and(
        ne(chatRooms.id, keepId),
        lt(chatRooms.created_at, date),
        notExists(recentMessages)
      )
    );
}

export async function insertMessage(message: ChatMessage): Promise<void> {
  const {id, roomId, sender, text, sentAt} = message;
  await db.insert(chatMessages).values({
    id,
    room_id: roomId,
    sender_id: sender.id,
    sender_name: sender.name,
    is_guest: sender.isGuest,
    text,
    sent_at: new Date(sentAt)
  });
}

/** The latest messages of a room, oldest first. */
export async function findLatestMessages(
  roomId: string,
  limit: number
): Promise<ChatMessage[]> {
  const rows = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.room_id, roomId))
    .orderBy(desc(chatMessages.sent_at))
    .limit(limit);
  return rows.reverse().map((row) => ({
    id: row.id,
    roomId: row.room_id,
    sender: {id: row.sender_id, name: row.sender_name, isGuest: row.is_guest},
    text: row.text,
    sentAt: row.sent_at.getTime()
  }));
}
