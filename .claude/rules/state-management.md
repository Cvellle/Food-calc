# State Management Rules

## General

Use RTK Query as the primary solution for server-state management.

Do not introduce:

- Traditional Redux state management.
- Redux slices for application state.
- Zustand.
- TanStack Query.
- Additional state-management libraries.

Do not introduce a separate global state solution unless explicitly required.

## RTK Query

Use RTK Query for server data:

- Fetching API data.
- Caching API responses.
- Loading states.
- Error states.
- Mutations.
- Cache invalidation.
- Refetching.
- Optimistic updates when appropriate.

Use RTK Query's generated hooks in React components.

Examples:

- `useGetMealsQuery()`
- `useGetMealByIdQuery(id)`
- `useCreateMealMutation()`
- `useUpdateMealMutation()`

Follow the existing API service structure.

## API caching

Use RTK Query's built-in caching.

Configure where appropriate:

- `keepUnusedDataFor`
- `refetchOnMountOrArgChange`
- `refetchOnFocus`
- `refetchOnReconnect`
- `providesTags`
- `invalidatesTags`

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

Keep temporary form values separate from RTK Query server data.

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

Use RTK Query.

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

- Do not duplicate RTK Query cache data.
- Do not introduce another server-state library.
- Prefer simple React state for local interactions.
- Preserve the existing RTK Query implementation.
- Inspect existing code before changing state-management architecture.
