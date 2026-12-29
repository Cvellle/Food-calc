const CLIENT_ID_KEY = 'chatClientId';
const NICKNAME_KEY = 'chatNickname';
const ROOM_KEY = 'chatRoom';

// Browsers can block storage; the chat then forgets these after a reload
function read(getStorage: () => Storage, key: string): string | null {
  try {
    return getStorage().getItem(key);
  } catch {
    return null;
  }
}

function write(getStorage: () => Storage, key: string, value: string): void {
  try {
    getStorage().setItem(key, value);
  } catch {}
}

const local = () => localStorage;
// Each tab can be in its own room
const session = () => sessionStorage;

let clientId: string | null = null;

/** Secret random id that lets this browser reconnect under the same name. */
export function getClientId(): string {
  clientId ??= read(local, CLIENT_ID_KEY);
  if (!clientId) {
    // randomUUID() is missing on plain HTTP hosts other than localhost
    clientId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('');
    write(local, CLIENT_ID_KEY, clientId);
  }
  return clientId;
}

export const getStoredNickname = () => read(local, NICKNAME_KEY) ?? '';
export const storeNickname = (name: string) => write(local, NICKNAME_KEY, name);
export const getStoredRoom = () => read(session, ROOM_KEY);
export const storeRoom = (roomId: string) => write(session, ROOM_KEY, roomId);
