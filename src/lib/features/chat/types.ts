export type ChatIdentity = {
  /** Public id of the browser. Never the secret client id itself. */
  id: string;
  name: string;
  isGuest: boolean;
};

export type ChatMessage = {
  id: string;
  roomId: string;
  sender: ChatIdentity;
  text: string;
  sentAt: number;
};

export type ChatRoom = {id: string; name: string; memberCount: number};

/** Everything a client needs to show a room it just entered. */
export type JoinedRoom = {
  self: ChatIdentity;
  roomId: string;
  messages: ChatMessage[];
};

export type ChatActionError =
  | 'invalid'
  | 'tooFast'
  | 'roomExists'
  | 'roomNotFound'
  | 'tooManyRooms'
  | 'failed';

export type ChatResult = {ok: true} | {ok: false; error: ChatActionError};

export type NicknameError =
  'nicknameRequired' | 'nicknameInvalid' | 'nicknameTaken';

/** Reasons the server refuses a connection, sent as the error message. */
export type ChatRejection = NicknameError | 'unauthorized';

type Ack = (result: ChatResult) => void;

export type ServerToClientEvents = {
  joined: (room: JoinedRoom) => void;
  message: (message: ChatMessage) => void;
  rooms: (rooms: ChatRoom[]) => void;
};

export type ClientToServerEvents = {
  'room:join': (roomId: string, ack: Ack) => void;
  'room:create': (name: string, ack: Ack) => void;
  'message:send': (text: string, ack: Ack) => void;
};
