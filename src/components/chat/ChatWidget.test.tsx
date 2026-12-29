import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {io} from 'socket.io-client';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import type {ChatMessage} from '@/lib/features/chat/types';
import {ChatPanel} from './ChatPanel';
import {ChatWidget} from './ChatWidget';

jest.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string, values?: {name?: string}) =>
    values?.name ? `${key} ${values.name}` : key
}));
jest.mock('next/dynamic', () => () => ChatPanel);
jest.mock('socket.io-client', () => ({io: jest.fn()}));
jest.mock('@/lib/features/auth/use-auth', () => ({useCurrentUser: jest.fn()}));

type Listener = (payload: unknown) => void;

const listeners = new Map<string, Listener>();
const emitWithAck = jest.fn();
const socket = {
  active: true,
  on: (event: string, listener: Listener) => listeners.set(event, listener),
  off: jest.fn(),
  disconnect: jest.fn(),
  timeout: () => ({emitWithAck})
};

const receive = (event: string, payload?: unknown) =>
  act(() => listeners.get(event)?.(payload));

const self = {id: 'me', name: 'Ana', isGuest: true};
const message = (id: string, senderId: string): ChatMessage => ({
  id,
  roomId: 'general',
  sender: {id: senderId, name: senderId, isGuest: true},
  text: `text ${id}`,
  sentAt: 0
});

function setUser(name: string | null) {
  jest.mocked(useCurrentUser).mockReturnValue({
    data: name && {id: 1, name},
    isPending: false
  } as unknown as ReturnType<typeof useCurrentUser>);
}

const chatButton = () => screen.getByRole('button', {name: /^title/});

function join() {
  receive('joined', {self, roomId: 'general', messages: []});
  receive('rooms', [
    {id: 'general', name: 'general', memberCount: 1},
    {id: 'vegan', name: 'Vegan', memberCount: 2}
  ]);
}

describe('ChatWidget', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    socket.active = true;
    jest.mocked(io).mockReturnValue(socket as unknown as ReturnType<typeof io>);
    emitWithAck.mockResolvedValue({ok: true});
    setUser(null);
  });

  it('asks guests for a nickname before connecting', () => {
    render(<ChatWidget />);
    expect(io).not.toHaveBeenCalled();
    fireEvent.click(chatButton());

    fireEvent.click(screen.getByRole('button', {name: 'enter'}));
    expect(screen.getByRole('alert')).toHaveTextContent('nicknameRequired');
    expect(io).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('nickname'), {
      target: {value: 'Ana'}
    });
    fireEvent.click(screen.getByRole('button', {name: 'enter'}));
    expect(io).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('chatNickname')).toBe('Ana');
  });

  it('connects logged-in users right away', () => {
    setUser('Marko');
    render(<ChatWidget />);
    fireEvent.click(chatButton());
    expect(io).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('connecting');
  });

  it('sends messages, keeping the text when that fails', async () => {
    setUser('Marko');
    render(<ChatWidget />);
    fireEvent.click(chatButton());
    join();

    const input = screen.getByRole('textbox', {name: 'message'});
    fireEvent.change(input, {target: {value: 'hello'}});
    emitWithAck.mockResolvedValueOnce({ok: false, error: 'tooFast'});
    fireEvent.click(screen.getByRole('button', {name: 'send'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('tooFast');
    expect(input).toHaveValue('hello');

    fireEvent.click(screen.getByRole('button', {name: 'send'}));
    await waitFor(() => expect(input).toHaveValue(''));
    expect(emitWithAck).toHaveBeenLastCalledWith('message:send', 'hello');
  });

  it('joins and creates rooms', async () => {
    setUser('Marko');
    render(<ChatWidget />);
    fireEvent.click(chatButton());
    join();

    fireEvent.change(screen.getByLabelText('room'), {target: {value: 'vegan'}});
    await waitFor(() =>
      expect(emitWithAck).toHaveBeenCalledWith('room:join', 'vegan')
    );

    fireEvent.click(screen.getByRole('button', {name: 'newRoom'}));
    fireEvent.change(screen.getByLabelText('roomName'), {
      target: {value: 'Soups'}
    });
    fireEvent.click(screen.getByRole('button', {name: 'create'}));
    await waitFor(() => expect(screen.queryByLabelText('roomName')).toBeNull());
    expect(emitWithAck).toHaveBeenLastCalledWith('room:create', 'Soups');
  });

  it("counts others' messages while closed", () => {
    setUser('Marko');
    render(<ChatWidget />);
    fireEvent.click(chatButton());
    join();
    receive('message', message('1', 'bob'));
    expect(screen.getByText('text 1')).toBeVisible();

    fireEvent.keyDown(screen.getByText('text 1'), {key: 'Escape'});
    expect(chatButton()).toHaveFocus();
    receive('message', message('2', 'bob'));
    receive('message', message('3', 'me'));
    expect(chatButton()).toHaveTextContent('1');

    fireEvent.click(chatButton());
    expect(screen.getByText('text 3')).toBeVisible();
    expect(chatButton()).not.toHaveTextContent('1');
  });

  it('shows an unreachable server and a taken nickname', () => {
    setUser('Marko');
    render(<ChatWidget />);
    fireEvent.click(chatButton());
    receive('connect_error', new Error('websocket error'));
    expect(screen.getByRole('status')).toHaveTextContent('unavailable');

    socket.active = false;
    receive('connect_error', new Error('nicknameTaken'));
    expect(screen.getByRole('alert')).toHaveTextContent('nicknameTaken');

    // Submitting again reconnects, even with the same nickname
    fireEvent.click(screen.getByRole('button', {name: 'enter'}));
    expect(io).toHaveBeenCalledTimes(2);
  });
});
