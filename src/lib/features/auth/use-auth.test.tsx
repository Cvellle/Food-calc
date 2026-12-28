import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {act, renderHook, waitFor} from '@testing-library/react';
import type {ReactNode} from 'react';
import type {CurrentUser} from './types';
import {useCurrentUser, useLogout} from './use-auth';

const user: CurrentUser = {
  id: 1,
  name: 'Test',
  email: 'test@example.com',
  roles: null,
  profile_image: null
};
const originalFetch = global.fetch;

function setup(
  responses: {status: number; body?: unknown}[],
  initialUser?: CurrentUser | null
) {
  const fetchMock = jest.fn();
  for (const {status, body} of responses) {
    fetchMock.mockResolvedValueOnce({
      status,
      ok: status < 400,
      json: async () => body
    });
  }
  global.fetch = fetchMock;

  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  const wrapper = ({children}: {children: ReactNode}) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(
    () => ({current: useCurrentUser(initialUser), logout: useLogout()}),
    {wrapper}
  );
  return {urls: () => fetchMock.mock.calls.map(([url]) => url), ...view};
}

describe('auth hooks', () => {
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('renews an expired access token and loads the user', async () => {
    const {result, urls} = setup([
      {status: 401},
      {status: 200},
      {status: 200, body: user}
    ]);

    await waitFor(() => expect(result.current.current.data).toEqual(user));
    expect(urls()).toEqual([
      '/api/auth/me',
      '/api/auth/refresh',
      '/api/auth/me'
    ]);
  });

  it('treats the visitor as a guest when the refresh is rejected', async () => {
    const {result} = setup([{status: 401}, {status: 401}]);

    await waitFor(() => expect(result.current.current.data).toBeNull());
  });

  it('makes no request for a guest known from server rendering', async () => {
    const {result, urls} = setup([], null);

    expect(result.current.current.data).toBeNull();
    await act(async () => {});
    expect(urls()).toEqual([]);
  });

  it('keeps showing the user when the server has a temporary error', async () => {
    const {result} = setup([{status: 500}], user);

    await waitFor(() => expect(result.current.current.isError).toBe(true));
    expect(result.current.current.data).toEqual(user);
  });

  it('clears the user after logout and does not refetch', async () => {
    const {result, urls} = setup(
      [{status: 200, body: user}, {status: 200}],
      user
    );
    await waitFor(() => expect(result.current.current.isFetching).toBe(false));

    await act(() => result.current.logout.mutateAsync());

    await waitFor(() => expect(result.current.current.data).toBeNull());
    expect(urls()).toEqual(['/api/auth/me', '/api/auth/logout']);
  });
});
