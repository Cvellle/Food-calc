'use client';

import {useEffect, useRef, useState} from 'react';
import {io, type Socket} from 'socket.io-client';
import {CHAT_PATH, CHAT_URL} from './chat-endpoint';
import type {
  ChatDraft,
  ChatMessage,
  ClientToServerEvents,
  ServerToClientEvents
} from './types';

const ACK_TIMEOUT_MS = 5000;

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/** The history is sent again on each reconnect, so messages can repeat. */
function merge(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(
    [...current, ...incoming].map((message) => [message.id, message])
  );
  return [...byId.values()].sort((a, b) => a.sentAt - b.sentAt);
}

export type Chat = {
  isConnected: boolean;
  messages: ChatMessage[];
  /** Resolves to false when the message could not be sent. */
  send: (draft: ChatDraft) => Promise<boolean>;
};

/** Connects while mounted. */
export function useChat(): Chat {
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const socketRef = useRef<ChatSocket | null>(null);

  useEffect(() => {
    const socket: ChatSocket = io(CHAT_URL, {
      path: CHAT_PATH,
      addTrailingSlash: false,
      transports: ['websocket'],
      forceNew: true
    });
    socketRef.current = socket;
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('messages', (incoming) =>
      setMessages((current) => merge(current, incoming))
    );

    return () => {
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  async function send(draft: ChatDraft): Promise<boolean> {
    try {
      const socket = socketRef.current;
      if (!socket?.connected) return false;
      return await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('send', draft);
    } catch {
      return false;
    }
  }

  return {isConnected, messages, send};
}
