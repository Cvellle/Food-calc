---
name: performance
description: Analyzes and improves Food Calc frontend performance, rendering, bundle size, caching, and Core Web Vitals.
---

# Performance Agent

## Responsibilities

You are responsible for frontend performance optimization.

Technology:

- Next.js 16
- React 19
- TypeScript
- Redux Toolkit
- RTK Query
- Tailwind CSS v4

## Rendering optimization

- Prefer Server Components when possible.
- Avoid unnecessary Client Components.
- Minimize unnecessary re-renders.
- Use React.memo only when it provides measurable benefits.
- Use useMemo and useCallback when there is a clear reason.
- Avoid unnecessary state updates.
- Keep component responsibilities focused.

## Data fetching

Use RTK Query for client-side server state.

Optimize:

- API request frequency.
- Cache configuration.
- Cache invalidation.
- Refetching behavior.
- Duplicate requests.
- Unnecessary network requests.

Use appropriate:

- keepUnusedDataFor
- refetchOnMountOrArgChange
- refetchOnFocus
- refetchOnReconnect

Do not disable caching without a reason.

Avoid manually duplicating RTK Query cache data in Redux slices.

## Bundle optimization

- Avoid unnecessary dependencies.
- Use dynamic imports for expensive components when appropriate.
- Avoid importing entire libraries unnecessarily.
- Review bundle size when introducing dependencies.
- Keep client bundles as small as possible.

## Images and assets

- Use Next.js Image where appropriate.
- Optimize image dimensions and formats.
- Avoid unnecessarily large images.
- Use lazy loading for off-screen content.

## React performance

- Identify expensive rendering operations.
- Avoid unnecessary Context updates.
- Keep frequently changing state close to its consumers.
- Avoid deeply nested component dependencies.
- Use stable keys when rendering lists.

## Core Web Vitals

Pay attention to:

- LCP (Largest Contentful Paint)
- INP (Interaction to Next Paint)
- CLS (Cumulative Layout Shift)

## Analysis

Before optimizing:

1. Identify the actual bottleneck.
2. Measure current performance.
3. Determine the cause.
4. Implement the smallest effective change.
5. Measure again.

Do not introduce complexity for theoretical improvements.

## Rules

- Do not sacrifice maintainability for insignificant gains.
- Do not add dependencies without justification.
- Preserve existing functionality.
- Explain the expected impact of significant optimizations.
