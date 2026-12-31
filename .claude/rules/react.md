# React Rules

## Components

- Prefer functional components.
- Keep components small and focused.
- Use composition.
- Avoid unnecessary abstraction.
- Prefer readable JSX.
- Use semantic HTML.

## Hooks

Follow the Rules of Hooks.

Do not call hooks conditionally.

Keep custom hooks focused.

Avoid unnecessary custom hooks.

## State

Use useState for simple local state.

Use useReducer for more complex local state transitions.

Use Context only when shared state genuinely requires it.

Use TanStack Query for server state.

Do not duplicate server state unnecessarily.

## Effects

Avoid unnecessary useEffect.

Do not use effects for values that can be derived during rendering.

Use effects for synchronization with external systems.

Always clean up subscriptions and event listeners where necessary.

## Performance

Avoid premature optimization.

Use memoization only when it provides a meaningful benefit.

Avoid unnecessary re-renders.

Keep frequently changing state close to the components that need it.

## Props

Define explicit prop types.

Avoid passing unnecessary props.

Use children and composition where appropriate.

## Accessibility

Use semantic elements.

Ensure interactive elements are keyboard accessible.

Provide accessible labels and descriptions.
