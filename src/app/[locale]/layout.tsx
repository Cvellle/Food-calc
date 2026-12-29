import {Metadata} from 'next';
import {Inter} from 'next/font/google';
import {notFound} from 'next/navigation';
import {Locale, NextIntlClientProvider, hasLocale} from 'next-intl';
import {
  getFormatter,
  getNow,
  getTimeZone,
  getTranslations
} from 'next-intl/server';
import {Toaster} from 'sonner';
import {routing} from '@/i18n/routing';
import Navigation from '../../components/Navigation';
import {TestLoginDialog} from '@/components/TestLoginDialog';
import {ChatWidget} from '@/components/chat/ChatWidget';
import {getAccessToken, getRefreshToken} from '@/lib/auth/cookies';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import type {CurrentUser} from '@/lib/features/auth/types';
import {getSessionUser} from '@/services/auth.service';

// Deployments need Redis to share the chat between function instances
const isChatEnabled =
  process.env.NODE_ENV === 'development' || !!process.env.REDIS_URL;

const inter = Inter({subsets: ['latin']});

export async function generateMetadata(
  props: Omit<LayoutProps<'/[locale]'>, 'children'>
): Promise<Metadata> {
  const params = await props.params;
  const locale = params.locale as Locale;

  const t = await getTranslations({locale, namespace: 'LocaleLayout'});
  const formatter = await getFormatter({locale});
  const now = await getNow({locale});
  const timeZone = await getTimeZone({locale});

  const base = new URL('http://localhost:3000');
  if (process.env.NEXT_PUBLIC_USE_CASE === 'base-path') {
    base.pathname = '/base/path';
  }

  return {
    metadataBase: base,
    title: t('title'),
    description: t('description'),
    other: {
      currentYear: formatter.dateTime(now, {year: 'numeric'}),
      timeZone
    }
  };
}

// Undefined means the lookup failed, so the client should try again
async function loadInitialUser(): Promise<CurrentUser | null | undefined> {
  const accessToken = await getAccessToken();
  const refreshToken = await getRefreshToken();
  try {
    return await getSessionUser(accessToken, refreshToken);
  } catch (err) {
    console.error('[LocaleLayout] user lookup failed:', safeErrorMessage(err));
    return undefined;
  }
}

export default async function LocaleLayout({
  children,
  params
}: LayoutProps<'/[locale]'>) {
  const {locale} = await params;

  // Ensure that the incoming `locale` is valid
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const initialUser = await loadInitialUser();

  return (
    <html className={inter.className} lang={locale}>
      <body>
        <div
          style={{
            padding: 24,
            fontFamily: 'system-ui, sans-serif',
            lineHeight: 1.5
          }}
        >
          <NextIntlClientProvider>
            <Navigation initialUser={initialUser} />
            {children}
            <TestLoginDialog />
            {isChatEnabled && <ChatWidget />}
          </NextIntlClientProvider>
        </div>
        {/* Raised to keep toasts above the chat button */}
        <Toaster
          richColors
          closeButton
          position="bottom-right"
          offset={{bottom: 112}}
          mobileOffset={{bottom: 112}}
        />
      </body>
    </html>
  );
}
