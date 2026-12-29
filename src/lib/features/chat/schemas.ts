import {z} from 'zod';
import type {ChatMessage} from './types';

export const NICKNAME_MAX = 24;
export const ROOM_NAME_MAX = 30;
export const MESSAGE_MAX = 500;

// Rejects control and invisible characters, which could disguise a name
const name = (max: number) =>
  z
    .string()
    .transform((value) => value.normalize('NFKC').trim().replace(/\s+/g, ' '))
    .pipe(
      z
        .string()
        .min(1)
        .max(max)
        .regex(/^\P{C}+$/u)
    );

export const nicknameSchema = name(NICKNAME_MAX);
export const roomNameSchema = name(ROOM_NAME_MAX);
export const messageSchema = z.string().trim().min(1).max(MESSAGE_MAX);

export const chatMessageSchema: z.ZodType<ChatMessage> = z.object({
  id: z.string(),
  roomId: z.string(),
  sender: z.object({id: z.string(), name: z.string(), isGuest: z.boolean()}),
  text: z.string(),
  sentAt: z.number()
});

export const handshakeSchema = z.object({
  clientId: z.string().regex(/^[0-9a-f]{32}$/),
  /** Null for guests. */
  token: z.string().nullable(),
  nickname: z.string(),
  roomId: z.string().nullable()
});

export const chatTokenResponseSchema = z.object({
  token: z.string().nullable()
});

export type ChatHandshake = z.infer<typeof handshakeSchema>;
export type ChatTokenResponse = z.infer<typeof chatTokenResponseSchema>;
