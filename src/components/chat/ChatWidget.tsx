'use client';

import dynamic from 'next/dynamic';
import {useState} from 'react';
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

  return (
    <>
      {isOpen && <ChatPanel />}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={t('title')}
        className="fixed right-4 bottom-4 z-40 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
      >
        <MessageCircle aria-hidden className="h-7 w-7" />
      </button>
    </>
  );
}
