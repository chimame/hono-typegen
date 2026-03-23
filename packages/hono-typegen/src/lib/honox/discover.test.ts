import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { discoverHonoxRoutes } from './discover.js'

const tempDirs: string[] = []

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

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map(async (directory) => {
      await fs.rm(directory, { recursive: true, force: true })
    })
  )
})

describe('discoverHonoxRoutes', () => {
  it('discovers routes and special HonoX support files', async () => {
    const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'hono-typegen-discover-'))
    tempDirs.push(projectRoot)

    await writeProjectFiles(projectRoot, {
      'app/routes/_middleware.ts': `export default []\n`,
      'app/routes/_renderer.tsx': `export default () => null\n`,
      'app/routes/_error.tsx': `export default () => new Response('error')\n`,
      'app/routes/_404.tsx': `export default () => new Response('404')\n`,
      'app/routes/users/_middleware.ts': `export default []\n`,
      'app/routes/users/index.tsx': `export default []\n`,
      'app/routes/users/[id]/index.tsx': `export default []\n`,
      'app/routes/users/-drafts/hidden.tsx': `export default []\n`,
      'app/routes/users/$widget.tsx': `export default []\n`,
    })

    const graph = await discoverHonoxRoutes({
      projectRoot,
      routesDir: 'app/routes',
    })

    expect(graph.projectRoot).toBe(path.resolve(projectRoot))
    expect(graph.routesDir).toBe(path.resolve(projectRoot, 'app/routes'))
    expect(graph.routesDirRelativePath).toBe('app/routes')
    expect(graph.middlewareFiles).toEqual(['_middleware.ts', 'users/_middleware.ts'])
    expect(graph.rendererFiles).toEqual(['_renderer.tsx'])
    expect(graph.errorFiles).toEqual(['_error.tsx'])
    expect(graph.notFoundFiles).toEqual(['_404.tsx'])
    expect(graph.routes.map((route) => route.file)).toEqual(['users/[id]/index.tsx', 'users/index.tsx'])
  })

  it('computes inherited middleware after collecting the full route graph', async () => {
    const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'hono-typegen-inherit-'))
    tempDirs.push(projectRoot)

    await writeProjectFiles(projectRoot, {
      'routes/_middleware.ts': `export default []\n`,
      'routes/admin/_middleware.ts': `export default []\n`,
      'routes/admin/settings/_middleware.ts': `export default []\n`,
      'routes/admin/settings/index.tsx': `export default []\n`,
    })

    const graph = await discoverHonoxRoutes({
      projectRoot,
      routesDir: 'routes',
    })

    expect(graph.routes).toHaveLength(1)
    expect(graph.routes[0]).toMatchObject({
      file: 'admin/settings/index.tsx',
      directory: 'admin/settings',
      path: '/admin/settings',
      inheritedMiddleware: ['_middleware.ts', 'admin/_middleware.ts', 'admin/settings/_middleware.ts'],
    })
  })
})
