'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {useChat} from '@/lib/features/chat/use-chat';
import {MessageForm} from './MessageForm';
import {MessageList} from './MessageList';
import {NicknameForm} from './NicknameForm';
import {RoomBar} from './RoomBar';

type Props = {
  isOpen: boolean;
  nickname: string;
  accountName?: string;
  /** Also reconnects when called with the current nickname. */
  onNicknameChange: (nickname: string) => void;
  onIncoming: () => void;
};

export function ChatSession({
  isOpen,
  nickname,
  accountName,
  onNicknameChange,
  onIncoming
}: Props) {
  const t = useTranslations('Chat');
  const [isRenaming, setIsRenaming] = useState(false);
  const {status, rejection, room, rooms, ...actions} = useChat(
    nickname,
    onIncoming
  );

  if (rejection === 'unauthorized') {
    return (
      <div className="flex flex-col gap-3 p-4">
        <p role="alert" className="text-red-700">
          {t('errors.unauthorized')}
        </p>
        <button
          type="button"
          onClick={() => onNicknameChange(nickname)}
          className="cursor-pointer rounded-lg bg-emerald-700 py-2 font-semibold text-white transition hover:bg-emerald-800"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  if (rejection || isRenaming) {
    return (
      <NicknameForm
        nickname={nickname}
        accountName={accountName}
        error={rejection ?? undefined}
        onSubmit={onNicknameChange}
        onCancel={rejection ? undefined : () => setIsRenaming(false)}
      />
    );
  }

  const isConnected = status === 'connected';

  return (
    <>
      {!isConnected && (
        <p
          role="status"
          className="bg-amber-50 px-4 py-2 text-sm text-amber-900"
        >
          {t(status === 'unavailable' ? 'unavailable' : 'connecting')}
        </p>
      )}
      {room && (
        <>
          <RoomBar
            rooms={rooms}
            roomId={room.roomId}
            disabled={!isConnected}
            onJoin={actions.joinRoom}
            onCreate={actions.createRoom}
          />
          <MessageList
            key={room.roomId}
            messages={room.messages}
            ownId={room.self.id}
            isVisible={isOpen}
          />
          <MessageForm disabled={!isConnected} onSend={actions.sendMessage} />
          <p className="flex items-center gap-2 px-3 pb-2 text-xs text-gray-600">
            <span className="truncate">
              {t('chattingAs', {name: room.self.name})}
            </span>
            <button
              type="button"
              onClick={() => setIsRenaming(true)}
              className="shrink-0 cursor-pointer py-1 text-emerald-800 underline"
            >
              {t('changeNickname')}
            </button>
          </p>
        </>
      )}
    </>
  );
}
