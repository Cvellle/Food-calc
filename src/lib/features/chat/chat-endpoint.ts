/** Matches the location of the Vercel Function in `api/socket-io.ts`. */
export const CHAT_PATH = '/api/socket-io';

// `next dev` can't serve WebSockets itself, so the chat gets its own port
export const CHAT_DEV_PORT = 3001;

export const CHAT_URL =
  process.env.NODE_ENV === 'development'
    ? `http://localhost:${CHAT_DEV_PORT}`
    : '/';
