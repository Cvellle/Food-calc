import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {renderHook, waitFor} from '@testing-library/react';
import type {ReactNode} from 'react';
import {useItems} from './use-items';

const originalFetch = global.fetch;

function setup(response: {ok: boolean; body: unknown}) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: response.ok,
    json: async () => response.body
  });
  global.fetch = fetchMock;

  const queryClient = new QueryClient({
    defaultOptions: {queries: {retry: false}}
  });
  const wrapper = ({children}: {children: ReactNode}) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return {fetchMock, ...renderHook(() => useItems(), {wrapper})};
}

describe('useItems', () => {
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('loads items from the items route', async () => {
    const items = [{id: 1, name: 'Apple'}];

    const {fetchMock, result} = setup({ok: true, body: items});

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchMock).toHaveBeenCalledWith('/api/items');
    expect(result.current.data).toEqual(items);
  });

  it('reports an error when the route fails', async () => {
    const {result} = setup({ok: false, body: {error: 'Failed'}});

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
  });
});
