'use client';

import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {X} from 'lucide-react';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {
  getStoredNickname,
  storeNickname
} from '@/lib/features/chat/chat-storage';
import {ChatSession} from './ChatSession';
import {NicknameForm} from './NicknameForm';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  /** Called for each message from somebody else. */
  onIncoming: () => void;
};

export function ChatPanel({isOpen, onClose, onIncoming}: Props) {
  const t = useTranslations('Chat');
  const panelRef = useRef<HTMLElement>(null);
  const {data: user, isPending} = useCurrentUser();
  // A new attempt reconnects, even under the same nickname
  const [{nickname, attempt}, setLogin] = useState(() => ({
    nickname: getStoredNickname(),
    attempt: 0
  }));

  const connectAs = (name: string) => {
    storeNickname(name);
    setLogin({nickname: name, attempt: attempt + 1});
  };

  useEffect(() => {
    if (isOpen) panelRef.current?.focus();
  }, [isOpen]);

  return (
    <section
      ref={panelRef}
      hidden={!isOpen}
      tabIndex={-1}
      aria-labelledby="chat-title"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      className="fixed right-4 bottom-28 left-4 z-40 flex h-[32rem] max-h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl outline-none sm:left-auto sm:w-96"
    >
      <header className="flex items-center justify-between bg-emerald-700 py-2 pr-2 pl-4 text-white">
        <h2 id="chat-title" className="text-lg font-bold">
          {t('title')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-emerald-800"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      </header>

      {isPending ? (
        <p role="status" className="p-4 text-gray-600">
          {t('connecting')}
        </p>
      ) : !user && !nickname ? (
        <NicknameForm nickname="" onSubmit={connectAs} />
      ) : (
        <ChatSession
          key={`${attempt}:${user?.id}:${user?.name}`}
          isOpen={isOpen}
          nickname={nickname}
          accountName={user?.name}
          onNicknameChange={connectAs}
          onIncoming={onIncoming}
        />
      )}
    </section>
  );
}
