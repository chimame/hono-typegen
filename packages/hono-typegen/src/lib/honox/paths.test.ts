import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  HONOX_HTTP_METHODS,
  isErrorFile,
  isMiddlewareFile,
  isNotFoundFile,
  isRendererFile,
  isRouteFile,
  normalizeSlashes,
  routeFileToPath,
  routeTypeOutputPath,
  routeTypeVirtualPath,
  shouldIgnoreRouteEntry,
  toImportSource,
} from './paths.js'

describe('honox/paths', () => {
  it('exports the supported HonoX HTTP methods', () => {
    expect(HONOX_HTTP_METHODS).toEqual(['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'])
  })

  it('normalizes OS-specific path separators', () => {
    const input = ['app', 'routes', 'users', '[id].tsx'].join(path.sep)
    expect(normalizeSlashes(input)).toBe('app/routes/users/[id].tsx')
  })

  it('builds relative import sources from generated files', () => {
    expect(
      toImportSource('/project/routes/users/route-types/index.d.ts', '/project/routes/users/index.tsx')
    ).toBe('../index.js')

    expect(
      toImportSource(
        '/project/.hono/types/routes/users/[id]/route-types/index.d.ts',
        '/project/routes/_middleware.ts'
      )
    ).toBe('../../../../../../routes/_middleware.js')
  })

  it('maps HonoX route files to router paths', () => {
    expect(routeFileToPath('index.tsx')).toBe('/')
    expect(routeFileToPath('blog/index.tsx')).toBe('/blog')
    expect(routeFileToPath('blog/(content-group)/[slug].mdx')).toBe('/blog/:slug')
    expect(routeFileToPath('merch/[...slug].tsx')).toBe('/merch/:slug{.+}')
  })

  it('ignores special files and directories that are not routes', () => {
    expect(shouldIgnoreRouteEntry('_renderer.tsx')).toBe(true)
    expect(shouldIgnoreRouteEntry('directory/$counter.tsx')).toBe(true)
    expect(shouldIgnoreRouteEntry('blog/-drafts/post.tsx')).toBe(true)
    expect(shouldIgnoreRouteEntry('users/index.spec.tsx')).toBe(true)
    expect(shouldIgnoreRouteEntry('users/[id].tsx')).toBe(false)
  })

  it('classifies route and special support files', () => {
    expect(isRouteFile('users/[id].tsx')).toBe(true)
    expect(isRouteFile('_renderer.tsx')).toBe(false)
    expect(isRouteFile('users/[id].test.tsx')).toBe(false)
    expect(isMiddlewareFile('users/_middleware.ts')).toBe(true)
    expect(isRendererFile('_renderer.tsx')).toBe(true)
    expect(isErrorFile('users/_error.tsx')).toBe(true)
    expect(isNotFoundFile('_404.tsx')).toBe(true)
  })

  it('derives output and virtual route-type paths', () => {
    expect(routeTypeOutputPath('app/routes', '.hono/types', 'users/[id]/index.tsx')).toBe(
      path.join('.hono/types', 'app/routes', 'users/[id]', 'route-types', 'index.d.ts')
    )
    expect(routeTypeVirtualPath('app/routes', 'users/[id]/index.tsx')).toBe(
      path.join('app/routes', 'users/[id]', 'route-types', 'index.d.ts')
    )
  })
})
