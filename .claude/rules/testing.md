# Testing Rules

## General

Write tests for important application behavior.

Prefer testing observable behavior over implementation details.

Tests must be deterministic and isolated.

Follow existing testing conventions.

## Unit tests

Test:

- Utility functions.
- Custom hooks.
- Formatting functions.
- Validation schemas.
- Data transformation functions.

## Component tests

Test:

- Component rendering.
- User interactions.
- Forms.
- Loading states.
- Error states.
- Empty states.
- Accessibility.

Use React Testing Library.

## RTK Query tests

Test:

- Query endpoints.
- Mutation endpoints.
- Loading states.
- Error states.
- Successful responses.
- Cache invalidation.
- Refetching behavior.

Use mocked API responses where appropriate.

## Redux tests

Test:

- Store configuration.
- RTK Query reducer registration.
- RTK Query middleware registration.
- Custom reducers and selectors when present.

Avoid testing implementation details unnecessarily.

## End-to-end tests

Use Playwright for important user journeys.

Prioritize:

- Browsing meals.
- Searching meals.
- Opening meal details.
- Viewing ingredients and nutrients.
- Adding meals to daily tracking.
- Viewing updated nutrient totals.
- Switching locales.
- Handling API errors.

## Test structure

Use descriptive test names.

Follow Arrange, Act, Assert.

Keep test data reusable where appropriate.

Avoid unnecessary mocking.

## Accessibility

Check:

- Keyboard navigation.
- Accessible names.
- Form labels.
- Focus behavior.
- Semantic HTML.

## Rules

- Do not depend on production APIs unless explicitly required.
- Keep tests independent.
- Avoid flaky tests.
- Do not introduce unnecessary test dependencies.
