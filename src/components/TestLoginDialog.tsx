'use client';

import {useEffect, useRef} from 'react';
import {useTranslations} from 'next-intl';
import {usePathname} from 'next/navigation';
import {useCurrentUser, useTestLogin} from '@/lib/features/auth/use-auth';

const HIDDEN_UNTIL_KEY = 'testLoginHiddenUntil';
const HIDE_MS = 5 * 60 * 1000;

// Browsers can block storage; the dialog then simply shows on every visit
function isHidden(): boolean {
  try {
    return Date.now() < Number(localStorage.getItem(HIDDEN_UNTIL_KEY));
  } catch {
    return false;
  }
}

function hideForAWhile(): void {
  try {
    localStorage.setItem(HIDDEN_UNTIL_KEY, String(Date.now() + HIDE_MS));
  } catch {}
}

/** Offers guests the shared test account when they open the site. */
export function TestLoginDialog() {
  const t = useTranslations('TestLogin');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isDecided = useRef(false);
  const isAuthPage = /\/(login|register)$/.test(usePathname());
  const {data: user} = useCurrentUser();
  const testLogin = useTestLogin();

  // Decided once per page load, so it doesn't pop up after logging out
  useEffect(() => {
    if (user === undefined || isDecided.current) return;
    isDecided.current = true;
    if (user === null && !isAuthPage && !isHidden()) {
      dialogRef.current?.showModal();
    }
  }, [user, isAuthPage]);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="test-login-title"
      aria-describedby="test-login-text"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-xl backdrop:bg-black/50"
    >
      <div className="flex items-start justify-between gap-4">
        <h2
          id="test-login-title"
          className="text-xl font-bold text-emerald-700"
        >
          {t('title')}
        </h2>
        <button
          type="button"
          onClick={close}
          aria-label={t('close')}
          className="-mt-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-2xl text-gray-500 hover:bg-gray-100"
        >
          &times;
        </button>
      </div>
      <p id="test-login-text" className="mt-2 text-gray-600">
        {t('text')}
      </p>

      {testLogin.isError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {t('error')}
        </p>
      )}

      <button
        type="button"
        autoFocus
        disabled={testLogin.isPending}
        onClick={() => testLogin.mutate(undefined, {onSuccess: close})}
        className="mt-5 w-full cursor-pointer rounded-lg bg-emerald-700 py-2 font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
      >
        {t(testLogin.isPending ? 'loggingIn' : 'login')}
      </button>
      <button
        type="button"
        onClick={() => {
          hideForAWhile();
          close();
        }}
        className="mt-3 w-full cursor-pointer rounded-lg py-2 text-sm text-gray-600 underline hover:text-gray-900"
      >
        {t('dontShowAgain')}
      </button>
    </dialog>
  );
}
