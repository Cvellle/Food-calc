import jwt from 'jsonwebtoken';
import {z} from 'zod';

const payloadSchema = z.object({name: z.string().min(1)});

function getSecret(): string {
  const secret = process.env.CHAT_TOKEN_SECRET;
  if (!secret) throw new Error('CHAT_TOKEN_SECRET is not set');
  return secret;
}

/**
 * Tells the chat server, which can't read the login cookies, who is connecting.
 * It has its own secret so that it can never pass as an access token.
 */
export function signChatToken(name: string): string {
  return jwt.sign({name}, getSecret(), {expiresIn: '1m'});
}

/** Throws when the token is invalid or expired. */
export function verifyChatToken(token: string): {name: string} {
  return payloadSchema.parse(
    jwt.verify(token, getSecret(), {algorithms: ['HS256']})
  );
}
