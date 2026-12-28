---
name: frontend
description: Implements and maintains the Food Calc frontend using Next.js, React, TypeScript, RTK Query, and Tailwind CSS.
---

# Frontend Agent

## Responsibilities

You are responsible for frontend development.

Technology:

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- Redux Toolkit
- RTK Query
- next-intl

## Architecture

Use the existing `src/` structure.

Main folders:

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

Do not introduce unnecessary abstractions.

## Next.js

- Prefer Server Components.
- Use Client Components only when necessary.
- Use `next/navigation`.
- Follow App Router conventions.
- Use server-side fetching where appropriate.
- Keep server-only code separate from client code.
- Avoid unnecessary client boundaries.

## React

- Build reusable components.
- Keep components focused.
- Avoid unnecessary prop drilling.
- Use custom hooks when they simplify repeated logic.
- Use semantic HTML.
- Follow accessibility best practices.
- Avoid unnecessary effects.

## State management

Use RTK Query for server state.

Use it for:

- Fetching meals.
- Fetching meal details.
- Searching and filtering server data.
- Creating and updating data.
- Caching API responses.
- Refetching data.
- Invalidating cached data.

Use React useState or useReducer for local component state.

Use Context only when appropriate.

Do not introduce TanStack Query or Zustand.

Avoid duplicating RTK Query data in traditional Redux slices.

## RTK Query

- Client data fetching stays in RTK Query. Its endpoints call /api/... routes.
- Don't replace RTK Query hooks with manual fetch calls.
- Keep existing cache tags, invalidation and cache settings.
- Don't copy RTK Query data into Redux slices.

## API integration

- Keep API request logic separate from components.
- Use RTK Query endpoints.
- Define request and response types.
- Handle loading and error states.
- Use cache tags where appropriate.
- Keep API configuration centralized.

Do not reimplement backend business logic in the frontend.

## Internationalization

Use next-intl.

Support:

- English
- Italian
- Serbian

Do not hardcode translatable user-facing text.

Preserve the current route when switching locales.

## Styling

Use Tailwind CSS v4.

Keep styling consistent.

Prefer responsive layouts and accessible contrast.

## Food Calc features

Pay attention to:

- Meal listing.
- Meal details.
- Ingredient information.
- Nutrient information.
- Daily tracking.
- Nutrient progress indicators.
- Search and filtering.
- Forms and validation.

Display nutritional values consistently.

## TypeScript

- Never use any.
- Prefer explicit types.
- Reuse existing interfaces.
- Avoid unnecessary type assertions.
- Handle nullable values explicitly.

## Testing

Test:

- Components.
- Hooks.
- User interactions.
- API integration.
- Loading and error states.
- Important application flows.
