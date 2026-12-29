/** @jest-environment node */
import {createServer, type Server as HttpServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {Redis} from 'ioredis';
import {io, type Socket} from 'socket.io-client';
import {signAccessToken} from '@/lib/auth/jwt';
import {signChatToken} from '@/lib/auth/chat-token';
import type {ChatHandshake} from '@/lib/features/chat/schemas';
import type {
  ChatMessage,
  ClientToServerEvents,
  JoinedRoom,
  ServerToClientEvents
} from '@/lib/features/chat/types';
import {CHAT_PATH} from '@/lib/features/chat/chat-endpoint';
import {createChatServer, type ChatBackend} from './create-chat-server';
import {createMemoryStore} from './memory-store';
import {connectBackend} from './persistent-backend';
import type {ChatRepository} from './persistent-store';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

jest.mock('@/lib/auth/jwt', () => {
  process.env.ACCESS_TOKEN_SECRET = 'access-secret';
  return jest.requireActual('@/lib/auth/jwt');
});

// Set to an empty database to also test the Redis store. It gets flushed.
const redisUrl = process.env.TEST_REDIS_URL;

type Server = {http: HttpServer; close: () => Promise<void>};

// Clients alternate between these, like between instances on Vercel
let servers: Server[];
let clients: Client[];
let nextId = 1;

const newClientId = () => String(nextId++).padStart(32, '0');

function open(handshake: Partial<ChatHandshake>): Client {
  const {http} = servers[clients.length % servers.length];
  const {port} = http.address() as AddressInfo;
  const client: Client = io(`http://localhost:${port}`, {
    path: CHAT_PATH,
    addTrailingSlash: false,
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
    auth: {
      clientId: newClientId(),
      token: null,
      nickname: '',
      roomId: null,
      ...handshake
    }
  });
  clients.push(client);
  return client;
}

const nextJoined = (client: Client) =>
  new Promise<JoinedRoom>((resolve) => client.once('joined', resolve));
const nextMessage = (client: Client) =>
  new Promise<ChatMessage>((resolve) => client.once('message', resolve));

async function enter(handshake: Partial<ChatHandshake>) {
  const client = open(handshake);
  return {client, joined: await nextJoined(client)};
}

const rejection = (handshake: Partial<ChatHandshake>) =>
  new Promise<string>((resolve) =>
    open(handshake).once('connect_error', (error) => resolve(error.message))
  );

async function startServer(
  backend: ChatBackend & {close?: () => Promise<void>}
): Promise<Server> {
  const http = createServer();
  const chat = createChatServer(http, backend);
  await new Promise<void>((resolve) => http.listen(0, resolve));
  return {
    http,
    close: async () => {
      await chat.close();
      if (!backend.close) return;
      // Let the disconnected clients leave their rooms first
      await new Promise((resolve) => setTimeout(resolve, 100));
      await backend.close();
    }
  };
}

/** Stands in for the database, which the servers share. */
function createFakeRepository(): ChatRepository {
  const rooms: {id: string; name: string}[] = [];
  const messages: ChatMessage[] = [];
  return {
    findRooms: async () => [...rooms],
    insertRoom: async (room) => {
      if (rooms.some(({id}) => id === room.id)) return false;
      rooms.push(room);
      return true;
    },
    deleteRoomsUnusedSince: async () => {},
    insertMessage: async (message) => {
      messages.push(message);
    },
    findLatestMessages: async (roomId, limit) =>
      messages.filter((message) => message.roomId === roomId).slice(-limit)
  };
}

const setups: [string, () => Promise<Server[]>][] = [
  [
    'one server with a memory store',
    async () => [await startServer({store: createMemoryStore()})]
  ]
];
if (redisUrl) {
  setups.push([
    'two servers sharing Redis',
    async () => {
      const redis = new Redis(redisUrl);
      await redis.flushdb();
      await redis.quit();
      const repository = createFakeRepository();
      return Promise.all([
        startServer(connectBackend(redisUrl, repository)),
        startServer(connectBackend(redisUrl, repository))
      ]);
    }
  ]);
}

describe.each(setups)('chat with %s', (_name, startServers) => {
  beforeEach(async () => {
    process.env.CHAT_TOKEN_SECRET = 'chat-secret';
    clients = [];
    servers = await startServers();
  });
  afterEach(async () => {
    clients.forEach((client) => client.disconnect());
    await Promise.all(servers.map(({close}) => close()));
  });

  it('puts guests and users in the general room, where they can talk', async () => {
    const guest = await enter({nickname: '  Ana  '});
    const user = await enter({token: signChatToken('Marko')});

    expect(guest.joined).toMatchObject({
      roomId: 'general',
      self: {name: 'Ana', isGuest: true}
    });
    expect(user.joined.self).toMatchObject({name: 'Marko', isGuest: false});

    const received = nextMessage(user.client);
    await expect(
      guest.client.emitWithAck('message:send', 'hello')
    ).resolves.toEqual({ok: true});
    await expect(received).resolves.toMatchObject({
      text: 'hello',
      sender: guest.joined.self
    });

    const late = await enter({nickname: 'Late'});
    expect(late.joined.messages.map(({text}) => text)).toEqual(['hello']);
  });

  it("prefers a user's nickname to their name", async () => {
    const {joined} = await enter({
      token: signChatToken('Marko'),
      nickname: 'Chef'
    });
    expect(joined.self).toMatchObject({name: 'Chef', isGuest: false});
  });

  it('refuses missing, invalid and taken nicknames', async () => {
    const clientId = newClientId();
    await enter({clientId, nickname: 'Ana'});

    await expect(rejection({})).resolves.toBe('nicknameRequired');
    await expect(rejection({nickname: 'a\u202Eb'})).resolves.toBe(
      'nicknameInvalid'
    );
    await expect(rejection({nickname: 'x'.repeat(25)})).resolves.toBe(
      'nicknameInvalid'
    );
    await expect(rejection({nickname: 'ANA'})).resolves.toBe('nicknameTaken');
    // The same browser may connect again, such as from a second tab
    await expect(enter({clientId, nickname: 'Ana'})).resolves.toBeDefined();
  });

  it('refuses forged tokens and malformed handshakes', async () => {
    const accessToken = signAccessToken({sub: 1, email: 'a@example.com'});
    await expect(rejection({token: accessToken})).resolves.toBe('unauthorized');
    await expect(rejection({token: ''})).resolves.toBe('unauthorized');
    await expect(rejection({clientId: 'x', nickname: 'Ana'})).resolves.toBe(
      'unauthorized'
    );
  });

  it('lets a user create a room that others join, separate from general', async () => {
    const ana = await enter({nickname: 'Ana'});
    const bob = await enter({nickname: 'Bob'});
    const eve = await enter({nickname: 'Eve'});
    const overheard = jest.fn();
    eve.client.on('message', overheard);

    const created = nextJoined(ana.client);
    await ana.client.emitWithAck('room:create', 'Vegan Food');
    await expect(created).resolves.toMatchObject({roomId: 'vegan food'});
    await expect(
      bob.client.emitWithAck('room:create', 'VEGAN food')
    ).resolves.toEqual({ok: false, error: 'roomExists'});

    const rooms = new Promise((resolve) => eve.client.once('rooms', resolve));
    await bob.client.emitWithAck('room:join', 'vegan food');
    await expect(rooms).resolves.toEqual([
      {id: 'general', name: 'general', memberCount: 1},
      {id: 'vegan food', name: 'Vegan Food', memberCount: 2}
    ]);

    const received = nextMessage(bob.client);
    await ana.client.emitWithAck('message:send', 'tofu');
    await expect(received).resolves.toMatchObject({text: 'tofu'});
    // A round trip on Eve's connection, so a leaked message would have arrived
    await eve.client.emitWithAck('room:join', 'missing');
    expect(overheard).not.toHaveBeenCalled();

    ana.client.disconnect();
    const back = await enter({nickname: 'Ann', roomId: 'vegan food'});
    expect(back.joined.roomId).toBe('vegan food');
  });

  it('refuses bad input and survives a missing acknowledgement', async () => {
    const {client} = await enter({nickname: 'Ana'});
    const raw = client as unknown as {
      emit: (event: string, ...args: unknown[]) => void;
    };
    raw.emit('message:send', {not: 'text'});
    raw.emit('room:join', null, 'not a function');

    await expect(client.emitWithAck('message:send', '   ')).resolves.toEqual({
      ok: false,
      error: 'invalid'
    });
    await expect(client.emitWithAck('room:join', 'missing')).resolves.toEqual({
      ok: false,
      error: 'roomNotFound'
    });
  });

  it('limits how fast one connection can act', async () => {
    const {client} = await enter({nickname: 'Ana'});
    const results = await Promise.all(
      Array.from({length: 9}, () => client.emitWithAck('message:send', 'hi'))
    );
    expect(results.filter(({ok}) => ok)).toHaveLength(8);
    expect(results[8]).toEqual({ok: false, error: 'tooFast'});
  });
});
