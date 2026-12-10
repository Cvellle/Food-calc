# Food Calc — Project Instructions

## Project overview

Food Calc is a meal and nutrient tracking application.

Users can:

- Browse meals.
- View meal details and ingredients.
- View nutritional information.
- Track daily nutrient intake.
- Search and filter meals.
- Monitor nutrient consumption.

## Technology stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Redux Toolkit
- RTK Query
- next-intl
- MDX
- Jest / React Testing Library
- Playwright

## Architecture

Use a `src/` directory.

Organize application code into appropriate folders:

- `app/`
- `components/`
- `features/`
- `hooks/`
- `i18n/`
- `lib/`
- `services/`
- `store/`
- `types/`

Follow existing project conventions.

Do not introduce unnecessary architectural changes.

## Frontend principles

- Prefer Server Components by default.
- Use Client Components when interactivity or browser APIs are required.
- Use `next/navigation` for navigation.
- Keep components small and focused.
- Separate UI from data-fetching logic.
- Prefer reusable components and hooks.
- Follow accessibility best practices.

## State management

Use RTK Query for server state.

RTK Query is responsible for:

- API requests.
- Server-state caching.
- Loading states.
- Error states.
- Mutations.
- Cache invalidation.
- Refetching.

Use Redux Toolkit's store to register the RTK Query API reducer and middleware.

Do not introduce TanStack Query or Zustand.

Do not duplicate RTK Query data in separate Redux slices.

Use React useState or useReducer for local component state.

Use React Context only when shared client-side state genuinely requires it.

Do not introduce traditional Redux slices unless there is a clear requirement for client-owned global state.

## API integration

- Keep API request logic separate from UI components.
- Use RTK Query endpoints.
- Define request and response types.
- Handle loading, success, empty, and error states.
- Use tags for cache invalidation where appropriate.
- Keep API configuration centralized.
- Never expose private API credentials.

## Internationalization

Use next-intl.

Supported locales:

- English
- Italian
- Serbian

Do not hardcode user-facing text that should be translated.

Preserve the current route when switching locales.

## Styling

Use Tailwind CSS v4.

Follow existing design conventions.

Prioritize:

- Responsive layouts.
- Accessibility.
- Consistent spacing.
- Reusable styling patterns.
- Readable typography.

## Performance

- Prefer Server Components.
- Avoid unnecessary client-side JavaScript.
- Minimize unnecessary re-renders.
- Optimize images and assets.
- Avoid unnecessary dependencies.
- Use dynamic imports when appropriate.
- Avoid duplicate API requests.

## Testing

Use existing project testing conventions.

Test:

- Components.
- Hooks.
- RTK Query endpoints.
- User interactions.
- Loading and error states.
- Important user workflows.

Use Playwright for end-to-end testing.

## TypeScript

- Use strict TypeScript.
- Never use `any`.
- Prefer explicit types.
- Avoid unnecessary type assertions.
- Handle nullable values explicitly.
- Reuse existing types and interfaces.

## General rules

- Inspect existing code before making changes.
- Preserve existing functionality.
- Avoid unnecessary dependencies.
- Do not duplicate business logic.
- Do not modify unrelated files.
- Explain significant architectural changes.
