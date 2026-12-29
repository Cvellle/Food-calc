'use client';

import {useEffect, useEffectEvent, useReducer, useRef} from 'react';
import {io, type Socket} from 'socket.io-client';
import {fetchChatToken} from './chat-api';
import {getClientId, getStoredRoom, storeRoom} from './chat-storage';
import {CHAT_PATH, CHAT_URL} from './chat-endpoint';
import type {ChatHandshake} from './schemas';
import type {
  ChatMessage,
  ChatRejection,
  ChatResult,
  ChatRoom,
  ClientToServerEvents,
  JoinedRoom,
  ServerToClientEvents
} from './types';

const ACK_TIMEOUT_MS = 5000;
const MAX_MESSAGES = 200;

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

type ChatState = {
  /** 'unavailable' keeps retrying on its own, 'rejected' does not. */
  status: 'connecting' | 'connected' | 'unavailable' | 'rejected';
  rejection: ChatRejection | null;
  /** Stays available while reconnecting. */
  room: JoinedRoom | null;
  rooms: ChatRoom[];
};

type ChatAction =
  | {type: 'joined'; room: JoinedRoom}
  | {type: 'message'; message: ChatMessage}
  | {type: 'rooms'; rooms: ChatRoom[]}
  | {type: 'disconnected'}
  | {type: 'unavailable'}
  | {type: 'rejected'; rejection: ChatRejection};

const initialState: ChatState = {
  status: 'connecting',
  rejection: null,
  room: null,
  rooms: []
};

function reducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'joined':
      return {...state, status: 'connected', room: action.room};
    case 'message': {
      const {room} = state;
      if (room?.roomId !== action.message.roomId) return state;
      // May already be part of the history received when joining
      if (room.messages.some(({id}) => id === action.message.id)) return state;
      const messages = [...room.messages, action.message].slice(-MAX_MESSAGES);
      return {...state, room: {...room, messages}};
    }
    case 'rooms':
      return {...state, rooms: action.rooms};
    case 'disconnected':
      return {...state, status: 'connecting'};
    case 'unavailable':
      return {...state, status: 'unavailable'};
    case 'rejected':
      return {...state, status: 'rejected', rejection: action.rejection};
  }
}

function toRejection(message: string): ChatRejection {
  switch (message) {
    case 'nicknameRequired':
    case 'nicknameInvalid':
    case 'nicknameTaken':
      return message;
    default:
      return 'unauthorized';
  }
}

async function createHandshake(nickname: string): Promise<ChatHandshake> {
  return {
    clientId: getClientId(),
    // The server refuses an empty token, so a failed lookup shows an error
    // instead of turning a logged-in user into a guest
    token: await fetchChatToken().catch(() => ''),
    nickname,
    roomId: getStoredRoom()
  };
}

export type Chat = ChatState & {
  joinRoom: (roomId: string) => Promise<ChatResult>;
  createRoom: (name: string) => Promise<ChatResult>;
  sendMessage: (text: string) => Promise<ChatResult>;
};

/** Connects while mounted. Remount to connect as somebody else. */
export function useChat(nickname: string, onIncoming: () => void): Chat {
  const [state, dispatch] = useReducer(reducer, initialState);
  const socketRef = useRef<ChatSocket | null>(null);

  const handleMessage = useEffectEvent((message: ChatMessage) => {
    dispatch({type: 'message', message});
    if (message.sender.id !== state.room?.self.id) onIncoming();
  });

  useEffect(() => {
    const socket: ChatSocket = io(CHAT_URL, {
      path: CHAT_PATH,
      addTrailingSlash: false,
      transports: ['websocket'],
      forceNew: true,
      // Vercel closes connections every few minutes, so return quickly
      reconnectionDelay: 300,
      // Called again on every reconnect, since tokens are short-lived
      auth: (send) => {
        void createHandshake(nickname).then(send);
      }
    });
    socketRef.current = socket;

    socket.on('joined', (room) => {
      storeRoom(room.roomId);
      dispatch({type: 'joined', room});
    });
    socket.on('message', (message) => handleMessage(message));
    socket.on('rooms', (rooms) => dispatch({type: 'rooms', rooms}));
    socket.on('disconnect', () => dispatch({type: 'disconnected'}));
    socket.on('connect_error', (error) => {
      // An active socket failed to reach the server and will try again
      dispatch(
        socket.active
          ? {type: 'unavailable'}
          : {type: 'rejected', rejection: toRejection(error.message)}
      );
    });

    return () => {
      socket.off();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [nickname]);

  async function request(
    event: keyof ClientToServerEvents,
    value: string
  ): Promise<ChatResult> {
    try {
      const socket = socketRef.current;
      if (!socket) return {ok: false, error: 'failed'};
      return await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, value);
    } catch {
      return {ok: false, error: 'failed'};
    }
  }

  return {
    ...state,
    joinRoom: (roomId) => request('room:join', roomId),
    createRoom: (name) => request('room:create', name),
    sendMessage: (text) => request('message:send', text)
  };
}
