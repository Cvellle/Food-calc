import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import {StrictMode} from 'react';
import {usePathname} from 'next/navigation';
import {authKeys} from '@/lib/features/auth/auth-keys';
import {fetchCurrentUser, loginAsTestUser} from '@/lib/features/auth/auth-api';
import {TestLoginDialog} from './TestLoginDialog';

jest.mock('next-intl', () => ({useTranslations: () => (key: string) => key}));
jest.mock('next/navigation', () => ({usePathname: jest.fn()}));
jest.mock('@/lib/features/auth/auth-api', () => ({
  fetchCurrentUser: jest.fn(),
  loginAsTestUser: jest.fn()
}));

const user = {
  id: 1,
  name: 'Test User',
  email: 'test.user@example.com',
  roles: null,
  profile_image: null
};

function visit(currentUser: typeof user | null = null, path = '/') {
  cleanup();
  jest.mocked(usePathname).mockReturnValue(path);
  const client = new QueryClient();
  client.setQueryData(authKeys.currentUser(), currentUser);
  render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <TestLoginDialog />
      </QueryClientProvider>
    </StrictMode>
  );
  return client;
}

const dialog = () => screen.queryByRole('dialog');

describe('TestLoginDialog', () => {
  beforeAll(() => {
    // jsdom does not implement these
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  });
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    jest.mocked(fetchCurrentUser).mockResolvedValue(user);
  });
  afterEach(() => jest.restoreAllMocks());

  it('shows for guests, again after a plain close', () => {
    visit();
    fireEvent.click(screen.getByRole('button', {name: 'close'}));
    expect(dialog()).toBeNull();

    visit();
    expect(dialog()).toBeInTheDocument();
  });

  it("stays hidden for 5 minutes after don't show again", () => {
    const now = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
    visit();
    fireEvent.click(screen.getByRole('button', {name: 'dontShowAgain'}));
    expect(dialog()).toBeNull();

    clock.mockReturnValue(now + 5 * 60 * 1000 - 1);
    visit();
    expect(dialog()).toBeNull();

    clock.mockReturnValue(now + 5 * 60 * 1000);
    visit();
    expect(dialog()).toBeInTheDocument();
  });

  it('does not show for logged-in users or on the login page', () => {
    visit(user);
    expect(dialog()).toBeNull();

    visit(null, '/sr/login');
    expect(dialog()).toBeNull();
  });

  it('does not pop up after logging out', async () => {
    const client = visit(user);
    client.setQueryData(authKeys.currentUser(), null);

    await waitFor(() =>
      expect(client.getQueryData(authKeys.currentUser())).toBeNull()
    );
    expect(dialog()).toBeNull();
  });

  it('logs in and closes, or shows an error', async () => {
    jest.mocked(loginAsTestUser).mockRejectedValueOnce(new Error('down'));
    const client = visit();

    fireEvent.click(screen.getByRole('button', {name: 'login'}));
    expect(await screen.findByRole('alert')).toHaveTextContent('error');

    fireEvent.click(screen.getByRole('button', {name: 'login'}));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(client.getQueryData(authKeys.currentUser())).toEqual(user);
  });
});
