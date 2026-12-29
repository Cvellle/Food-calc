'use client';

import {useEffect, useRef} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import type {ChatMessage} from '@/lib/features/chat/types';

const BOTTOM_TOLERANCE_PX = 40;

type Props = {
  messages: ChatMessage[];
  ownId: string;
  isVisible: boolean;
};

export function MessageList({messages, ownId, isVisible}: Props) {
  const t = useTranslations('Chat');
  // Not next-intl's formatter, which uses the time zone of the server
  const timeFormat = new Intl.DateTimeFormat(useLocale(), {
    hour: '2-digit',
    minute: '2-digit'
  });
  const listRef = useRef<HTMLDivElement>(null);
  const isAtBottom = useRef(true);

  // Follows new messages, unless the reader scrolled up to older ones
  useEffect(() => {
    const list = listRef.current;
    if (list && isVisible && isAtBottom.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, isVisible]);

  return (
    <div
      ref={listRef}
      role="log"
      aria-label={t('messages')}
      tabIndex={0}
      onScroll={({currentTarget: list}) => {
        if (!isVisible) return;
        isAtBottom.current =
          list.scrollHeight - list.scrollTop - list.clientHeight <
          BOTTOM_TOLERANCE_PX;
      }}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3"
    >
      {messages.length === 0 && (
        <p className="m-auto text-sm text-gray-600">{t('empty')}</p>
      )}
      {messages.map(({id, sender, text, sentAt}) => {
        const isOwn = sender.id === ownId;
        return (
          <div
            key={id}
            className={`flex max-w-[85%] flex-col ${isOwn ? 'items-end self-end' : 'items-start self-start'}`}
          >
            <p className="text-xs text-gray-600">
              <span className="font-semibold">{sender.name}</span>
              {sender.isGuest && ` (${t('guest')})`}{' '}
              <time dateTime={new Date(sentAt).toISOString()}>
                {timeFormat.format(sentAt)}
              </time>
            </p>
            <p
              className={`mt-0.5 rounded-2xl px-3 py-2 text-sm wrap-anywhere whitespace-pre-wrap ${isOwn ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-900'}`}
            >
              {text}
            </p>
          </div>
        );
      })}
    </div>
  );
}
