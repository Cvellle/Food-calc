# Architecture Rules

## General

Keep the application modular and maintainable.

Separate responsibilities between:

- Pages and layouts.
- UI components.
- Feature-specific logic.
- API integration.
- State management.
- Shared utilities.

Avoid unnecessary abstractions and duplicated logic.

## Next.js

- Use App Router conventions.
- Prefer Server Components.
- Use Client Components only when necessary.
- Keep server-only code separate from client code.
- Use next/navigation for navigation.
- Avoid unnecessary client-side JavaScript.

## Components

- Keep components focused.
- Prefer composition over complex components.
- Extract reusable UI.
- Separate presentation from data-fetching logic.
- Avoid unnecessary prop drilling.

## Features

Organize feature-specific functionality inside appropriate feature folders.

Avoid putting all application logic into global components or hooks.

## API integration

Use TanStack Query for server-state management.

Keep request functions, query keys and hooks organized by feature.

Use typed request and response structures.

Avoid copying API data into local state or Context.

## State management

Use TanStack Query for server state.

Use React local state for component-specific state.

Use Context only when shared client state requires it.

Do not introduce additional state-management libraries without a clear reason.

## Internationalization

Use next-intl.

Keep translations organized by locale.

Avoid hardcoded translatable text.

## General rules

- Reuse existing architecture.
- Avoid unnecessary dependencies.
- Avoid circular dependencies.
- Keep imports organized.
- Do not modify unrelated features.
