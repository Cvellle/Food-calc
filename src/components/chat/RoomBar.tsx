'use client';

import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {Input} from '@/components/Input';
import {ROOM_NAME_MAX} from '@/lib/features/chat/schemas';
import type {
  ChatActionError,
  ChatResult,
  ChatRoom
} from '@/lib/features/chat/types';

type Props = {
  rooms: ChatRoom[];
  roomId: string;
  disabled: boolean;
  onJoin: (roomId: string) => Promise<ChatResult>;
  onCreate: (name: string) => Promise<ChatResult>;
};

export function RoomBar({rooms, roomId, disabled, onJoin, onCreate}: Props) {
  const t = useTranslations('Chat');
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<ChatActionError | null>(null);

  const handleJoin = async (id: string) => {
    const result = await onJoin(id);
    setError(result.ok ? null : result.error);
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const result = await onCreate(name);
    setError(result.ok ? null : result.error);
    if (result.ok) {
      setName('');
      setIsCreating(false);
    }
  };

  return (
    <div className="border-b border-gray-200 px-3 py-2">
      <div className="flex items-center gap-2">
        <label htmlFor="chat-room" className="text-sm text-gray-700">
          {t('room')}
        </label>
        <select
          id="chat-room"
          value={roomId}
          disabled={disabled}
          onChange={(event) => void handleJoin(event.target.value)}
          className="min-w-0 flex-1 cursor-pointer rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
        >
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name} ({room.memberCount})
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-expanded={isCreating}
          onClick={() => {
            setIsCreating(!isCreating);
            setError(null);
          }}
          className="shrink-0 cursor-pointer rounded-lg px-2 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
        >
          {t(isCreating ? 'cancel' : 'newRoom')}
        </button>
      </div>

      {isCreating && (
        <form onSubmit={handleCreate} className="mt-2 flex gap-2">
          <Input
            autoFocus
            required
            aria-label={t('roomName')}
            placeholder={t('roomName')}
            maxLength={ROOM_NAME_MAX}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button
            type="submit"
            disabled={disabled}
            className="shrink-0 cursor-pointer rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {t('create')}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}
