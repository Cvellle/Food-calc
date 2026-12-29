'use client';

import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {SendHorizontal} from 'lucide-react';
import {Input} from '@/components/Input';
import {MESSAGE_MAX} from '@/lib/features/chat/schemas';
import type {ChatActionError, ChatResult} from '@/lib/features/chat/types';

type Props = {
  disabled: boolean;
  onSend: (text: string) => Promise<ChatResult>;
};

export function MessageForm({disabled, onSend}: Props) {
  const t = useTranslations('Chat');
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<ChatActionError | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (disabled || isSending || !text.trim()) return;
    setIsSending(true);
    const result = await onSend(text);
    setIsSending(false);
    setError(result.ok ? null : result.error);
    if (result.ok) setText('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-gray-200 px-3 pt-3 pb-1"
    >
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          {t(`errors.${error}`)}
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
          disabled={disabled || isSending}
          aria-label={t('send')}
          className="flex w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:opacity-50"
        >
          <SendHorizontal aria-hidden className="h-5 w-5" />
        </button>
      </div>
    </form>
  );
}
