# example

This example shows how to use `hono-typegen` with a HonoX app.

## Install

```sh
pnpm install
```

## Generate route types

```sh
pnpm run typegen
```

This writes generated files into `.hono/types`.

## Typecheck

```sh
pnpm run typecheck
```

## Build

```sh
pnpm run build
```

## Run the app

```sh
pnpm run dev
```

Open `/users/42` and check these files:

- `app/routes/users/[id]/index.tsx`
- `app/route-contracts.ts`
- `app/client.ts`

The route file demonstrates:

- `Route.Path`
- `Route.Params`
- `Route.Context`
- `Route.GetCreateRoute`
- `Route.PostCreateRoute`

The contract file demonstrates:

- `Route.PostHandle`

The client file demonstrates:

- `AppType` from `.hono/types/app-contract`
- `hc<AppType>(...)`
