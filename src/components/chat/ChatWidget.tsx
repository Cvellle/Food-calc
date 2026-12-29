'use client';

import dynamic from 'next/dynamic';
import {useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {MessageCircle} from 'lucide-react';

// Loaded on first open, so other visitors don't download Socket.io
const ChatPanel = dynamic(
  () => import('./ChatPanel').then((mod) => mod.ChatPanel),
  {ssr: false}
);

export function ChatWidget() {
  const t = useTranslations('Chat');
  const [isOpen, setIsOpen] = useState(false);
  // The panel stays mounted after closing, to keep receiving messages
  const [wasOpened, setWasOpened] = useState(false);
  const [unread, setUnread] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    setIsOpen(!isOpen);
    setWasOpened(true);
    setUnread(0);
  };

  return (
    <>
      {wasOpened && (
        <ChatPanel
          isOpen={isOpen}
          onClose={() => {
            setIsOpen(false);
            buttonRef.current?.focus();
          }}
          onIncoming={() => {
            if (!isOpen) setUnread((count) => count + 1);
          }}
        />
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className="group fixed right-4 bottom-4 z-40 flex cursor-pointer flex-col items-center gap-1 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
      >
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg transition-colors group-hover:bg-emerald-800">
          <MessageCircle aria-hidden className="h-7 w-7" />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold"
            >
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </span>
        <span className="rounded-full bg-white px-2 text-sm font-semibold text-emerald-800 shadow-sm">
          {t('title')}
        </span>
        {unread > 0 && (
          <span className="sr-only">{t('unread', {count: unread})}</span>
        )}
      </button>
    </>
  );
}
