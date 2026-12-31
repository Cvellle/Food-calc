'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {MessageCircle} from 'lucide-react';
import {io, type Socket} from 'socket.io-client';
import {Input} from '@/components/Input';

const CHAT_URL =
  process.env.NODE_ENV === 'development' ? 'http://localhost:3002' : '/';

export function ChatWidget() {
  const t = useTranslations('Chat');
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [text, setText] = useState('');
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const socket = io(CHAT_URL, {
      path: '/api/socket-io',
      addTrailingSlash: false,
      transports: ['websocket']
    });
    socketRef.current = socket;
    socket.on('message', (message: string) =>
      setMessages((current) => [...current, message])
    );
    return () => {
      socket.disconnect();
    };
  }, [isOpen]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    socketRef.current?.emit('message', text);
    setText('');
  }

  return (
    <>
      {isOpen && (
        <section
          aria-label={t('title')}
          className="fixed right-4 bottom-24 z-40 flex h-96 max-h-[calc(100dvh-8rem)] w-80 max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-gray-200 bg-white p-3 text-gray-900 shadow-xl"
        >
          <ul
            role="log"
            tabIndex={0}
            className="mb-3 flex-1 overflow-y-auto wrap-anywhere"
          >
            {messages.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              aria-label={t('message')}
              maxLength={500}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <button className="cursor-pointer rounded-lg bg-emerald-700 px-4 text-white">
              {t('send')}
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={t('title')}
        className="fixed right-4 bottom-4 z-40 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg"
      >
        <MessageCircle aria-hidden className="h-7 w-7" />
      </button>
    </>
  );
}
