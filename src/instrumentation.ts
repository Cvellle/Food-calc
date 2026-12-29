/** Called by Next.js once when the server starts. */
export async function register(): Promise<void> {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    process.env.NODE_ENV === 'development'
  ) {
    const {startDevServer} = await import('./chat-server/start-dev-server');
    startDevServer();
  }
}
