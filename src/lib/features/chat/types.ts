export const MESSAGE_MAX = 500;
export const HISTORY_SIZE = 50;

export type ChatDraft = {name: string; text: string};

export type ChatMessage = ChatDraft & {id: string; sentAt: number};

export type ServerToClientEvents = {
  /** The history after connecting, then each new message. */
  messages: (messages: ChatMessage[]) => void;
};

export type ClientToServerEvents = {
  send: (draft: ChatDraft, ack: (isSent: boolean) => void) => void;
};
