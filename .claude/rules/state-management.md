# State Management Rules

## General

Use TanStack Query as the primary solution for server-state management.

Do not introduce:

- Additional state-management libraries.
- Additional server-state libraries.

Do not introduce a separate global state solution unless explicitly required.

## TanStack Query

Use TanStack Query for server data:

- Fetching API data.
- Caching API responses.
- Loading states.
- Error states.
- Mutations.
- Cache invalidation.
- Refetching.
- Optimistic updates when appropriate.

Use the feature hooks in React components instead of calling `useQuery` directly.

Examples:

- `useMeals()`
- `useMealById(id)`
- `useCreateMeal()`
- `useUpdateMeal(mealId)`

Follow the existing API service structure.

## API caching

Use TanStack Query's built-in caching.

Configure where appropriate:

- `staleTime`
- `gcTime`
- `refetchOnMount`
- `refetchOnWindowFocus`
- `refetchOnReconnect`
- `queryKey`
- `invalidateQueries`

Avoid unnecessary API requests.

Prefer automatic cache invalidation over manually maintaining duplicated data.

## Local component state

Use React `useState` for simple component-specific state.

Examples:

- Modal visibility.
- Dropdown visibility.
- Input values.
- Selected tabs.
- Temporary UI states.
- Form interactions.

Keep local state close to the components that use it.

## Derived state

Do not store values that can be calculated from existing state.

Use derived values instead.

Examples:

- Filtered meals.
- Total displayed nutrients.
- Selected item information.
- Progress percentages.
- Form validation results.

Use `useMemo` only when calculations are sufficiently expensive or memoization provides a clear benefit.

## React Context

Use React Context only when multiple components need access to the same client-side state.

Examples:

- Theme.
- Shared UI preferences.
- Application-wide client settings.

Do not introduce Context unnecessarily.

## Forms

Use local component state or the existing form library.

Keep temporary form values separate from TanStack Query server data.

Handle:

- Validation.
- Submission.
- Loading.
- Success.
- Error states.

## Important distinctions

Server state:

- Meals fetched from the API.
- Meal details.
- Ingredients.
- Nutrient information returned by the API.

Use TanStack Query.

Local UI state:

- Open modal.
- Selected tab.
- Dropdown visibility.
- Temporary input values.

Use React `useState` or `useReducer`.

Derived state:

- Filtered results.
- Calculated display values.
- Progress percentages.

Calculate from existing data instead of duplicating state.

## Rules

- Do not duplicate TanStack Query cache data.
- Do not introduce another server-state library.
- Prefer simple React state for local interactions.
- Preserve the existing TanStack Query implementation.
- Inspect existing code before changing state-management architecture.
