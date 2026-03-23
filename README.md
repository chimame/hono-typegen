# hono-typegen

`hono-typegen` is a prototype route-type generator for Hono and HonoX.

This repository currently includes a HonoX-oriented implementation.

## Status

This package is intentionally scoped as an initial HonoX-focused prototype.

- separate library, not a Hono/HonoX core change
- generated files live under `.hono/types`
- generated files are expected to stay out of git
- current focus is route metadata and route-local helper types

## What it generates

Given a HonoX routes directory, the generator writes:

- `.hono/types/route-manifest.d.ts`
- `.hono/types/app-contract.d.ts`
- `.hono/types/client-contract.d.ts`
- `.hono/types/<routes-dir>/**/route-types/<file>.d.ts`

The generated route type files are intended to be imported from route modules as:

```ts
import type { Route } from './route-types/[id]'
```

while the generated file itself lives in:

```txt
.hono/types/app/routes/users/route-types/[id].d.ts
```

via `rootDirs`.

Add `.hono/` to your root `.gitignore` if it is not already ignored.

## CLI

```sh
hono-typegen honox --project ./my-app --routes app/routes --out .hono/types
```

Watch mode:

```sh
hono-typegen honox --project ./my-app --watch
```

## tsconfig

```json
{
  "include": [".hono/types/**/*"],
  "compilerOptions": {
    "rootDirs": [".", "./.hono/types"]
  }
}
```

## Route module example

```ts
// app/routes/_middleware.ts
import { createFactory } from 'hono/factory'

type RootEnv = {
  Variables: {
    requestId: string
  }
}

const factory = createFactory<RootEnv>()

export default factory.createHandlers(async (c, next) => {
  c.set('requestId', crypto.randomUUID())
  await next()
})
```

```ts
// app/routes/users/_middleware.ts
import { createFactory } from 'hono/factory'

type UserEnv = {
  Variables: {
    userRole: 'admin' | 'member'
  }
}

const factory = createFactory<UserEnv>()

export default factory.createHandlers(async (c, next) => {
  c.set('userRole', 'admin')
  await next()
})
```

```ts
// app/routes/users/[id]/index.tsx
import { createRoute } from 'honox/factory'
import type { Route } from './route-types/index'

const getRoute = createRoute as Route.GetCreateRoute
const postRoute = createRoute as Route.PostCreateRoute

export default getRoute((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  const _requestId = c.get('requestId')

  return c.render(
    <section>
      <h1>User {id}</h1>
      <dl>
        <dt>requestId</dt>
        <dd>{requestId}</dd>
        <dt>userRole</dt>
        <dd>{userRole}</dd>
      </dl>
      <p>Check this file for generated route type usage.</p>
      <p data-request-id={_requestId} />
    </section>,
    {
      title: `User ${id}`,
    }
  )
})

export const POST = postRoute((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.text(`${id}:${requestId}:${userRole}`, 201)
})
```

```ts
// app/route-contracts.ts
import type { Route as UserRoute } from './routes/users/[id]/route-types/index'

export const validateUserPostHandle = (handler: UserRoute.PostHandle) => handler

export const exampleUserPostHandle = validateUserPostHandle((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.text(`${id}:${requestId}:${userRole}`, 201)
})
```

In this example:

- `Route.Path` is generated from the file path
- `Route.Params` is generated from the route path
- `Route.Context` reflects the route path and inherited `_middleware.ts`
- `Route.PostHandle` can be used from another module to validate a handler against the generated route contract
- `Route.GetCreateRoute` and `Route.PostCreateRoute` give `createRoute(...)` a route-specific path and inherited `Env`
- `c.get('requestId')` and `c.get('userRole')` are available because `_middleware.ts` is included in the generated route type

## Hono client / RPC example

```ts
// client.ts
import { hc } from 'hono/client'
import type { AppType } from './.hono/types/app-contract'

const client = hc<AppType>('http://localhost')

export const createUser = async (id: string): Promise<string> => {
  const response = await client.users[':id'].$post({
    param: {
      id,
    },
  })

  return response.text()
}
```

In this example:

- `AppType` is generated without relying on `typeof app`
- `hc<AppType>(...)` can use the generated contract instead of the server app type

## Current scope

This is an initial implementation focused on:

- HonoX file-based routing
- inherited `_middleware.ts` discovery
- route path generation compatible with HonoX file conventions
- generated route metadata and observed method types
- Vite integration through `honoxTypegen()`

The generated types currently expose:

- `Route.Path`
- `Route.Params`
- `Route.Context`
- `Route.BaseContext`
- `Route.BaseEnv`
- `Route.BaseInput`
- `Route.GetHandle`
- `Route.PostHandle`
- `Route.GetSchema`
- `Route.PostSchema`
- `Route.ContractSchema`
- `Route.GetObservedContext`
- `Route.GetObservedResponse`
- `Route.PostObservedContext`
- `Route.PostObservedResponse`
- `Route.GetCreateRoute`
- `Route.PostCreateRoute`
- `AppType`
- `AppSchema`
- `RpcClient`

`Route.*CreateRoute` is intentionally included as a migration helper for HonoX route modules.

## Current limitations

- `_renderer.tsx`, `_error.tsx`, and `_404.tsx` are discovered but not yet reflected into generated route types
- app-level middleware added from `createApp({ init })` is out of scope
- `Route.*CreateRoute` can carry inherited `Env`, but not all accumulated `Input` details from middleware
- plain function default exports and nested Hono apps are only observed shallowly compared to `createRoute(...)`

## Vite plugin

```ts
import { defineConfig } from 'vite'
import honox from 'honox/vite'
import { honoxTypegen } from 'hono-typegen/honox'

export default defineConfig({
  plugins: [honox(), honoxTypegen()],
})
```
