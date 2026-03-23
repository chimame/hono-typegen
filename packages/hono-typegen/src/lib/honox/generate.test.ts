import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it } from 'vitest'
import { generateHonoxTypes, honoxTypegen, watchHonoxTypes } from './generate.js'

const workspaceRoot = path.resolve(import.meta.dirname, '..', '..', '..', '..')
const packageRoot = path.resolve(import.meta.dirname, '..', '..', '..')

const normalizeSlashes = (value: string): string => value.split(path.sep).join('/')

const writeProjectFiles = async (
  root: string,
  files: Record<string, string>
): Promise<void> => {
  await Promise.all(
    Object.entries(files).map(async ([relativePath, content]) => {
      const filename = path.join(root, relativePath)
      await fs.mkdir(path.dirname(filename), { recursive: true })
      await fs.writeFile(filename, content)
    })
  )
}

const readFile = async (root: string, relativePath: string): Promise<string> =>
  fs.readFile(path.join(root, relativePath), 'utf8')

const waitFor = async (
  check: () => Promise<boolean>,
  timeoutMs = 3000,
  intervalMs = 50
): Promise<void> => {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await check()) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
  throw new Error('Timed out waiting for expected output')
}

const tempDirs: string[] = []

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map(async (directory) => {
      await fs.rm(directory, { recursive: true, force: true })
    })
  )
})

describe('generateHonoxTypes', () => {
  it('writes the route manifest, route type files, and .gitignore', async () => {
    const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'hono-typegen-generate-'))
    tempDirs.push(projectRoot)

    await writeProjectFiles(projectRoot, {
      'routes/_middleware.ts': `export default [async (_c, next) => { await next() }]\n`,
      'routes/users/_middleware.ts': `export default [async (_c, next) => { await next() }]\n`,
      'routes/users/[id]/index.ts': `export default [async (c) => c.text(c.req.param('id'))]\n`,
      'routes/users/new.tsx': `export default [async (c) => c.text('new')]\n`,
    })

    const result = await generateHonoxTypes({
      projectRoot,
      routesDir: 'routes',
      outDir: '.hono/types',
    })

    expect(result.routeCount).toBe(2)
    expect(result.routes.map((route) => route.file)).toEqual(['users/[id]/index.ts', 'users/new.tsx'])

    const manifest = await readFile(projectRoot, '.hono/types/route-manifest.d.ts')
    const routeTypes = await readFile(
      projectRoot,
      '.hono/types/routes/users/[id]/route-types/index.d.ts'
    )
    const appContract = await readFile(projectRoot, '.hono/types/app-contract.d.ts')
    const clientContract = await readFile(projectRoot, '.hono/types/client-contract.d.ts')
    const gitignore = await readFile(projectRoot, '.hono/.gitignore')

    expect(manifest).toContain(`'users/[id]/index.ts': { path: '/users/:id'`)
    expect(manifest).toContain(`middleware: '_middleware.ts' | 'users/_middleware.ts'`)
    expect(routeTypes).toContain(`export type Path = '/users/:id'`)
    expect(routeTypes).toContain(`export type Context = BaseContext`)
    expect(routeTypes).toContain(`export type GetHandle = HandleFor<Path, GETFullHandlers>`)
    expect(routeTypes).toContain(`export type GetSchema = SchemaForMethod<'GET', Path, GETFullHandlers>`)
    expect(routeTypes).toContain(`export type ContractSchema = GetSchema & PostSchema & PutSchema & DeleteSchema & OptionsSchema & PatchSchema`)
    expect(routeTypes).toContain(
      `type InheritedMiddlewareModules = [typeof import('../../../_middleware.js'), typeof import('../../_middleware.js')]`
    )
    expect(routeTypes).toContain(`export type GetCreateRoute = CreateRouteFor<Path, BaseEnv>`)
    expect(appContract).toContain(`export type AppType = Hono<AppEnv, AppSchema, '/'>`)
    expect(appContract).toContain(`import type { Route as Route0 } from './routes/users/[id]/route-types/index'`)
    expect(clientContract).toContain(`export type RpcClient<Prefix extends string = string> = ClientType<Prefix>`)
    expect(gitignore).toBe('*\n!.gitignore\n')
  })
})

describe('watchHonoxTypes', () => {
  it('regenerates route type output after file changes', async () => {
    const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'hono-typegen-watch-'))
    tempDirs.push(projectRoot)

    await writeProjectFiles(projectRoot, {
      'routes/index.ts': `export default [async (c) => c.text('before')]\n`,
    })

    const watcher = await watchHonoxTypes({
      projectRoot,
      routesDir: 'routes',
      outDir: '.hono/types',
    })

    try {
      await fs.writeFile(
        path.join(projectRoot, 'routes/index.ts'),
        `export default [async (c) => c.text('after')]\nexport const POST = [async (c) => c.text('created')]\n`
      )

      await waitFor(async () => {
        const routeTypes = await readFile(projectRoot, '.hono/types/routes/route-types/index.d.ts')
        return routeTypes.includes(
          `export type PostHandlers = ExtractHonoxMethodHandlers<Module, 'POST'>`
        )
      })

      expect(watcher.routeCount).toBe(1)
    } finally {
      await watcher.close()
    }
  })
})

describe('honoxTypegen', () => {
  it('exposes Vite-style hooks that generate and watch route types', async () => {
    const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'hono-typegen-plugin-'))
    tempDirs.push(projectRoot)

    await writeProjectFiles(projectRoot, {
      'routes/index.ts': `export default [async (c) => c.text('hello')]\n`,
    })

    const plugin = honoxTypegen({
      projectRoot,
      routesDir: 'routes',
      outDir: '.hono/types',
    })

    expect(plugin.name).toBe('hono-typegen-honox')

    await plugin.buildStart()
    expect(await readFile(projectRoot, '.hono/types/route-manifest.d.ts')).toContain(`'index.ts':`)

    await plugin.configureServer()
    try {
      await fs.writeFile(
        path.join(projectRoot, 'routes/index.ts'),
        `export default [async (c) => c.text('hello')]\nexport const POST = [async (c) => c.text('created')]\n`
      )

      await waitFor(async () => {
        const routeTypes = await readFile(projectRoot, '.hono/types/routes/route-types/index.d.ts')
        return routeTypes.includes(
          `export type PostHandlers = ExtractHonoxMethodHandlers<Module, 'POST'>`
        )
      })
    } finally {
      await plugin.closeBundle()
    }
  })
})

describe('generated route type files', () => {
  it('type-checks route helpers and inherited middleware context', async () => {
    const projectRoot = await fs.mkdtemp(path.join(packageRoot, '.tmp-typecheck-'))
    tempDirs.push(projectRoot)

    await writeProjectFiles(projectRoot, {
      'routes/_middleware.ts': `
import { createFactory } from 'hono/factory'

type RootEnv = {
  Variables: {
    requestId: string
  }
}

const factory = createFactory<RootEnv>()

export default factory.createHandlers(async (c, next) => {
  c.set('requestId', 'req-1')
  await next()
})
`,
      'routes/users/_middleware.ts': `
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
`,
      'routes/users/[id]/index.ts': `
import { createRoute } from 'honox/factory'
import type { Route } from './route-types/index'

type Assert<T extends true> = T
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? true
    : false

type _Path = Assert<Equal<Route.Path, '/users/:id'>>
type _Params = Assert<Equal<Route.Params, { id: string }>>

const getRoute = createRoute as Route.GetCreateRoute
const postRoute = createRoute as Route.PostCreateRoute
const useContext = (c: Route.Context) => [c.req.param('id'), c.get('requestId')]
const usePostHandle = ((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.text(\`\${id}:\${requestId}:\${userRole}\`, 201)
}) satisfies Route.PostHandle

export default getRoute((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.json({ id, requestId, userRole })
})

export const POST = postRoute((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.text(\`\${id}:\${requestId}:\${userRole}\`, 201)
})

type _GetResponse = Assert<Route.GetObservedResponse extends Response ? true : false>
type _PostResponse = Assert<Route.PostObservedResponse extends Response ? true : false>
`,
      'client.ts': `
import { hc } from 'hono/client'
import type { InferResponseType } from 'hono/client'
import type { AppType } from './.hono/types/app-contract'
import type { RpcClient } from './.hono/types/client-contract'

type Assert<T extends true> = T
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? true
    : false

const client = hc<AppType>('http://localhost')
const typedClient: RpcClient<'http://localhost'> = client

const post = client.users[':id'].$post
type PostResponse = InferResponseType<typeof post, 201>
type _PostResponse = Assert<Equal<PostResponse, string>>

const run = async () => {
  const response = await typedClient.users[':id'].$post({
    param: {
      id: '123',
    },
  })

  const text = await response.text()
  const _text: string = text
  return _text
}

void run
`,
    })

    await generateHonoxTypes({
      projectRoot,
      routesDir: 'routes',
      outDir: '.hono/types',
      packageName: 'hono-typegen',
    })

    const typecheckConfig = {
      compilerOptions: {
        target: 'ES2022',
        module: 'ES2022',
        moduleResolution: 'Bundler',
        strict: true,
        skipLibCheck: true,
        baseUrl: '.',
        rootDirs: ['.', './.hono/types'],
        paths: {
          hono: [
            normalizeSlashes(path.relative(projectRoot, path.join(workspaceRoot, 'hono/src/index.ts'))),
          ],
          'hono/factory': [
            normalizeSlashes(
              path.relative(projectRoot, path.join(workspaceRoot, 'hono/src/helper/factory/index.ts'))
            ),
          ],
          'hono/types': [
            normalizeSlashes(path.relative(projectRoot, path.join(workspaceRoot, 'hono/src/types.ts'))),
          ],
          'hono/client': [
            normalizeSlashes(path.relative(projectRoot, path.join(workspaceRoot, 'hono/src/client/index.ts'))),
          ],
          'hono/client/types': [
            normalizeSlashes(path.relative(projectRoot, path.join(workspaceRoot, 'hono/src/client/types.ts'))),
          ],
          'hono/*': [
            normalizeSlashes(path.relative(projectRoot, path.join(workspaceRoot, 'hono/src/*'))),
          ],
          'honox/factory': [
            normalizeSlashes(
              path.relative(projectRoot, path.join(workspaceRoot, 'honox/src/factory/index.ts'))
            ),
          ],
          'hono-typegen': [
            normalizeSlashes(path.relative(projectRoot, path.join(packageRoot, 'src/index.ts'))),
          ],
          'hono-typegen/honox': [
            normalizeSlashes(path.relative(projectRoot, path.join(packageRoot, 'src/honox.ts'))),
          ],
        },
      },
      include: ['routes/**/*', '.hono/types/**/*'],
    }

    await fs.writeFile(
      path.join(projectRoot, 'tsconfig.json'),
      JSON.stringify(typecheckConfig, null, 2) + '\n'
    )

    const tscBin = path.join(packageRoot, 'node_modules/typescript/bin/tsc')
    const typecheck = spawnSync(
      process.execPath,
      [tscBin, '--noEmit', '-p', path.join(projectRoot, 'tsconfig.json')],
      {
        cwd: packageRoot,
        encoding: 'utf8',
      }
    )

    expect(typecheck.status, `${typecheck.stdout}\n${typecheck.stderr}`).toBe(0)
  })
})
