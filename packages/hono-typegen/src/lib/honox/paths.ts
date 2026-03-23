import path from 'node:path'

export const HONOX_HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'] as const

export const normalizeSlashes = (value: string): string => value.split(path.sep).join('/')

export const toImportSource = (fromFile: string, toFile: string): string => {
  let relative = normalizeSlashes(path.relative(path.dirname(fromFile), toFile))
  relative = relative.replace(/\.(tsx?|mdx?)$/i, '.js')
  if (!relative.startsWith('../')) {
    relative = './' + relative
  }
  return relative
}

export const routeFileToPath = (relativeFilePath: string): string => {
  let filePath = normalizeSlashes(relativeFilePath)
  filePath = filePath
    .replace(/\.tsx?$/g, '')
    .replace(/\.mdx?$/g, '')
    .replace(/^\/?index$/, '/')
    .replace(/\/index$/, '')
    .replace(/\[\.{3}(.+?)\]/g, ':$1{.+}')
    .replace(/\((.+?)\)/g, '')
    .replace(/\[(.+?)\]/g, ':$1')
    .replace(/\/\/+/g, '/')

  return filePath.startsWith('/') ? filePath : '/' + filePath
}

export const shouldIgnoreRouteEntry = (relativePath: string): boolean => {
  const normalized = normalizeSlashes(relativePath)
  const parts = normalized.split('/')
  const fileName = parts.at(-1) ?? ''

  if (/\.(test|spec)\.(tsx?|mdx?)$/i.test(fileName)) {
    return true
  }

  if (/^[_$-]/.test(fileName)) {
    return true
  }

  return parts.some((part, index) => {
    if (index === parts.length - 1) {
      return false
    }
    return part.startsWith('-')
  })
}

export const isRouteFile = (relativePath: string): boolean => {
  if (!/\.(tsx?|mdx?)$/i.test(relativePath)) {
    return false
  }
  return !shouldIgnoreRouteEntry(relativePath)
}

export const isMiddlewareFile = (relativePath: string): boolean =>
  /(^|\/)_middleware\.(ts|tsx)$/i.test(relativePath)

export const isRendererFile = (relativePath: string): boolean =>
  /(^|\/)_renderer\.(ts|tsx)$/i.test(relativePath)

export const isErrorFile = (relativePath: string): boolean =>
  /(^|\/)_error\.(ts|tsx)$/i.test(relativePath)

export const isNotFoundFile = (relativePath: string): boolean =>
  /(^|\/)_404\.(ts|tsx)$/i.test(relativePath)

export const routeTypeOutputPath = (
  routesDirRelativePath: string,
  outDir: string,
  routeRelativePath: string
): string => {
  const dirname = path.dirname(routeRelativePath)
  const basename = path.basename(routeRelativePath).replace(/\.(tsx?|mdx?)$/i, '.d.ts')
  return path.join(outDir, routesDirRelativePath, dirname, 'route-types', basename)
}

export const routeTypeVirtualPath = (
  routesDirRelativePath: string,
  routeRelativePath: string
): string => {
  const dirname = path.dirname(routeRelativePath)
  const basename = path.basename(routeRelativePath).replace(/\.(tsx?|mdx?)$/i, '.d.ts')
  return path.join(routesDirRelativePath, dirname, 'route-types', basename)
}
