/** @jest-environment node */
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {renderToString} from 'react-dom/server';
import type {CurrentUser} from '@/lib/features/auth/types';
import Navigation from './Navigation';

jest.mock('next-intl', () => ({useTranslations: () => (key: string) => key}));
jest.mock('./LocaleSwitcher', () => ({__esModule: true, default: () => null}));

// The HTML the browser shows before any JavaScript runs
function firstHtml(initialUser?: CurrentUser | null): string {
  return renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <Navigation initialUser={initialUser} />
    </QueryClientProvider>
  );
}

describe('Navigation first render', () => {
  it('shows the user and no login link when logged in', () => {
    const html = firstHtml({
      id: 1,
      name: 'Testina',
      email: 'test@example.com',
      roles: null,
      profile_image: null
    });

    expect(html).toContain('Testina');
    expect(html).not.toContain('href="/login"');
    expect(html).toContain('href="/my-meals"');
    expect(html).toContain('href="/my-profile"');
    expect(html).toContain('>myProfile<'); // The menu item, not the avatar link
  });

  it('shows guests the login link but not My meals or My profile', () => {
    const html = firstHtml(null);

    expect(html).toContain('href="/login"');
    expect(html).not.toContain('href="/my-meals"');
    expect(html).not.toContain('href="/my-profile"');
  });

  it('shows neither while the user is unknown', () => {
    const html = firstHtml();

    expect(html).not.toContain('href="/login"');
    expect(html).not.toContain('Log out');
  });
});
