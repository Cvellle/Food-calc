/** @jest-environment node */
import {createServer, type Server as HttpServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {io, type Socket} from 'socket.io-client';
import {CHAT_PATH} from '@/lib/features/chat/chat-endpoint';
import type {
  ChatMessage,
  ClientToServerEvents,
  ServerToClientEvents
} from '@/lib/features/chat/types';
import {createChatServer} from './create-chat-server';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

// Set to also test two servers that share a Redis database
const redisUrl = process.env.TEST_REDIS_URL;

let servers: HttpServer[] = [];
let clients: Client[] = [];

async function startServer(url?: string): Promise<HttpServer> {
  const server = createServer();
  createChatServer(server, url);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  return server;
}

const nextMessages = (client: Client) =>
  new Promise<ChatMessage[]>((resolve) => client.once('messages', resolve));

/** Resolves once the client has received the history. */
async function connect(server: HttpServer) {
  const {port} = server.address() as AddressInfo;
  const client: Client = io(`http://localhost:${port}`, {
    path: CHAT_PATH,
    addTrailingSlash: false,
    transports: ['websocket'],
    forceNew: true
  });
  clients.push(client);
  return {client, history: await nextMessages(client)};
}

afterEach(async () => {
  clients.forEach((client) => client.disconnect());
  await Promise.all(
    servers.map((server) => new Promise((resolve) => server.close(resolve)))
  );
  clients = [];
  servers = [];
});

it('delivers a message to everyone and to later visitors', async () => {
  const server = await startServer();
  const {client: ana} = await connect(server);
  const {client: marko} = await connect(server);
  const received = nextMessages(marko);

  const isSent = await ana.emitWithAck('send', {name: 'Ana', text: ' Hi '});

  expect(isSent).toBe(true);
  const expected = [expect.objectContaining({name: 'Ana', text: 'Hi'})];
  expect(await received).toEqual(expected);
  expect((await connect(server)).history).toEqual(expected);
});

it.each([
  ['empty', '  '],
  ['too long', 'a'.repeat(501)]
])('refuses a message that is %s', async (_case, text) => {
  const server = await startServer();
  const {client} = await connect(server);

  expect(await client.emitWithAck('send', {name: 'Ana', text})).toBe(false);
  expect((await connect(server)).history).toEqual([]);
});

(redisUrl ? it : it.skip)('shares messages between servers', async () => {
  const [first, second] = [
    await startServer(redisUrl),
    await startServer(redisUrl)
  ];
  const {client: ana} = await connect(first);
  const {client: marko} = await connect(second);
  const received = nextMessages(marko);

  await ana.emitWithAck('send', {name: 'Ana', text: 'Hi'});

  const [message] = await received;
  expect(message).toMatchObject({name: 'Ana', text: 'Hi'});
  expect((await connect(second)).history).toContainEqual(message);
});
