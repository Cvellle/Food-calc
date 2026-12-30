import {act, fireEvent, render, screen} from '@testing-library/react';
import {NextIntlClientProvider} from 'next-intl';
import messages from '../../../messages/en.json';
import {useChat, type Chat} from '@/lib/features/chat/use-chat';
import {ChatWidget} from './ChatWidget';

jest.mock('@/lib/features/chat/use-chat');
jest.mock('@/lib/features/auth/use-auth', () => ({
  useCurrentUser: () => ({data: {name: 'Ana'}})
}));

const send = jest.fn<Promise<boolean>, Parameters<Chat['send']>>();

async function openChat(chat: Partial<Chat> = {}) {
  jest
    .mocked(useChat)
    .mockReturnValue({isConnected: true, messages: [], send, ...chat});
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ChatWidget />
    </NextIntlClientProvider>
  );
  fireEvent.click(screen.getByRole('button', {name: 'Chat'}));
  await screen.findByRole('log');
}

async function submit(text: string) {
  fireEvent.change(screen.getByRole('textbox'), {target: {value: text}});
  await act(async () => {
    fireEvent.click(screen.getByRole('button', {name: 'Send'}));
  });
}

beforeEach(() => send.mockReset());

it('shows messages', async () => {
  await openChat({messages: [{id: '1', name: 'Marko', text: 'Hi', sentAt: 1}]});
  expect(screen.getByRole('log')).toHaveTextContent('Marko: Hi');
});

it('sends under the account name and clears the input', async () => {
  send.mockResolvedValue(true);
  await openChat();
  await submit('Hello');
  expect(send).toHaveBeenCalledWith({name: 'Ana', text: 'Hello'});
  expect(screen.getByRole('textbox')).toHaveValue('');
});

it('keeps the text when sending fails', async () => {
  send.mockResolvedValue(false);
  await openChat();
  await submit('Hello');
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(screen.getByRole('textbox')).toHaveValue('Hello');
});

it('disables sending while connecting', async () => {
  await openChat({isConnected: false});
  expect(screen.getByRole('status')).toHaveTextContent('Connecting');
  expect(screen.getByRole('button', {name: 'Send'})).toBeDisabled();
});
