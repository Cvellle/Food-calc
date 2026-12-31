# TypeScript Rules

## General

Use strict TypeScript.

Never use any.

Prefer explicit types and interfaces.

Avoid unnecessary type assertions.

## Runtime validation

TypeScript types do not validate runtime data.

Validate external data where appropriate.

Use existing validation libraries and project conventions.

## Types

- Define reusable domain types.
- Define API request and response types.
- Reuse shared types where appropriate.
- Handle null and undefined explicitly.
- Avoid duplicated type definitions.

## TanStack Query

Define explicit types for:

- Query arguments.
- Query responses.
- Mutation arguments.
- Mutation responses.

Prefer typed request functions, so hooks infer their types.

Avoid untyped API responses.

## Functions

- Use explicit return types for important functions.
- Keep functions focused.
- Avoid overly complex function signatures.
- Prefer small composable functions.

## Async code

Use async/await where appropriate.

Handle rejected promises.

Avoid silently swallowing errors.

## React and Next.js

Use appropriate Server and Client Component boundaries.

Do not import server-only modules into client components.

Keep client-side state types explicit.
