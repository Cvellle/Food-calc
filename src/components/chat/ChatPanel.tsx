'use client';

import {useEffect, useRef, useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {SendHorizontal} from 'lucide-react';
import {Input} from '@/components/Input';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {MESSAGE_MAX} from '@/lib/features/chat/types';
import {useChat} from '@/lib/features/chat/use-chat';

export function ChatPanel() {
  const t = useTranslations('Chat');
  const {data: user} = useCurrentUser();
  const {isConnected, messages, send} = useChat();
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSending || !text.trim()) return;
    setIsSending(true);
    const isSent = await send({name: user?.name ?? t('guest'), text});
    setIsSending(false);
    setHasFailed(!isSent);
    if (isSent) setText('');
  };

  return (
    <section
      aria-label={t('title')}
      className="fixed right-4 bottom-24 left-4 z-40 flex h-96 max-h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl sm:left-auto sm:w-80"
    >
      <div
        ref={listRef}
        role="log"
        aria-label={t('messages')}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 text-sm text-gray-900"
      >
        {messages.map((message) => (
          <p key={message.id} className="wrap-anywhere">
            <span className="font-semibold text-emerald-800">
              {message.name}:
            </span>{' '}
            {message.text}
          </p>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-gray-200 p-3">
        {!isConnected && (
          <p role="status" className="mb-2 text-sm text-gray-600">
            {t('connecting')}
          </p>
        )}
        {hasFailed && (
          <p role="alert" className="mb-2 text-sm text-red-700">
            {t('failed')}
          </p>
        )}
        <div className="flex gap-2">
          <Input
            aria-label={t('message')}
            placeholder={t('message')}
            autoComplete="off"
            maxLength={MESSAGE_MAX}
            readOnly={isSending}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button
            type="submit"
            disabled={!isConnected || isSending}
            aria-label={t('send')}
            className="flex w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            <SendHorizontal aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </form>
    </section>
  );
}
