'use client';

import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {Input} from '@/components/Input';
import {NICKNAME_MAX, nicknameSchema} from '@/lib/features/chat/schemas';
import type {NicknameError} from '@/lib/features/chat/types';

type Props = {
  nickname: string;
  /** Used when the nickname is left empty. Guests don't have one. */
  accountName?: string;
  error?: NicknameError;
  onSubmit: (nickname: string) => void;
  onCancel?: () => void;
};

export function NicknameForm({
  nickname,
  accountName,
  error: serverError,
  onSubmit,
  onCancel
}: Props) {
  const t = useTranslations('Chat');
  const [value, setValue] = useState(nickname);
  const [error, setError] = useState(serverError);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) {
      if (accountName) onSubmit('');
      else setError('nicknameRequired');
      return;
    }
    const parsed = nicknameSchema.safeParse(value);
    if (parsed.success) onSubmit(parsed.data);
    else setError('nicknameInvalid');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-4">
      <label htmlFor="chat-nickname" className="font-semibold text-gray-800">
        {t('nickname')}
      </label>
      <Input
        id="chat-nickname"
        value={value}
        maxLength={NICKNAME_MAX}
        autoComplete="nickname"
        placeholder={accountName}
        aria-invalid={!!error}
        aria-describedby="chat-nickname-hint"
        onChange={(event) => setValue(event.target.value)}
      />
      <p id="chat-nickname-hint" className="text-sm text-gray-600">
        {accountName
          ? t('nicknameHintUser', {name: accountName})
          : t('nicknameHintGuest')}
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {t(`errors.${error}`)}
        </p>
      )}
      <button
        type="submit"
        className="cursor-pointer rounded-lg bg-emerald-700 py-2 font-semibold text-white transition hover:bg-emerald-800"
      >
        {t('enter')}
      </button>
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-lg py-2 text-sm text-gray-600 underline hover:text-gray-900"
        >
          {t('cancel')}
        </button>
      )}
    </form>
  );
}
