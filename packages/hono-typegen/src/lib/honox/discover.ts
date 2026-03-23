import fs from 'node:fs/promises'
import path from 'node:path'
import type { GeneratedHonoxRoute } from '../../honox.js'
import {
  isErrorFile,
  isMiddlewareFile,
  isNotFoundFile,
  isRendererFile,
  isRouteFile,
  normalizeSlashes,
  routeFileToPath,
} from './paths.js'

export interface HonoxRouteGraph {
  projectRoot: string
  routesDir: string
  routesDirRelativePath: string
  routes: GeneratedHonoxRoute[]
  middlewareFiles: string[]
  rendererFiles: string[]
  errorFiles: string[]
  notFoundFiles: string[]
}

const walk = async (dir: string): Promise<string[]> => {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files: string[] = []

  for (const entry of entries) {
    const absolute = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(absolute)))
      continue
    }
    files.push(absolute)
  }

  return files
}

export const discoverHonoxRoutes = async ({
  projectRoot,
  routesDir,
}: {
  projectRoot: string
  routesDir: string
}): Promise<HonoxRouteGraph> => {
  const absoluteProjectRoot = path.resolve(projectRoot)
  const absoluteRoutesDir = path.resolve(absoluteProjectRoot, routesDir)
  const routesDirRelativePath = normalizeSlashes(path.relative(absoluteProjectRoot, absoluteRoutesDir))
  const files = await walk(absoluteRoutesDir)

  const middlewareFiles: string[] = []
  const rendererFiles: string[] = []
  const errorFiles: string[] = []
  const notFoundFiles: string[] = []
  const candidateRouteFiles: string[] = []

  for (const absoluteFile of files) {
    const relativeToRoutes = normalizeSlashes(path.relative(absoluteRoutesDir, absoluteFile))

    if (isMiddlewareFile(relativeToRoutes)) {
      middlewareFiles.push(relativeToRoutes)
      continue
    }
    if (isRendererFile(relativeToRoutes)) {
      rendererFiles.push(relativeToRoutes)
      continue
    }
    if (isErrorFile(relativeToRoutes)) {
      errorFiles.push(relativeToRoutes)
      continue
    }
    if (isNotFoundFile(relativeToRoutes)) {
      notFoundFiles.push(relativeToRoutes)
      continue
    }
    if (!isRouteFile(relativeToRoutes)) {
      continue
    }

    candidateRouteFiles.push(relativeToRoutes)
  }

  const routes = candidateRouteFiles.map<GeneratedHonoxRoute>((routeFile) => {
    const directory = normalizeSlashes(path.dirname(routeFile))
    const inheritedMiddleware = middlewareFiles
      .filter((middlewareFile) => {
        const middlewareDir = normalizeSlashes(path.dirname(middlewareFile))
        return (
          middlewareDir === '.' ||
          directory === middlewareDir ||
          directory.startsWith(middlewareDir + '/')
        )
      })
      .sort((a, b) => {
        const directoryLengthDiff =
          normalizeSlashes(path.dirname(a)).length - normalizeSlashes(path.dirname(b)).length
        return directoryLengthDiff || a.localeCompare(b)
      })

    return {
      file: routeFile,
      directory,
      path: routeFileToPath(routeFile),
      inheritedMiddleware,
    }
  })

  routes.sort((a, b) => a.file.localeCompare(b.file))
  middlewareFiles.sort((a, b) => a.localeCompare(b))
  rendererFiles.sort((a, b) => a.localeCompare(b))
  errorFiles.sort((a, b) => a.localeCompare(b))
  notFoundFiles.sort((a, b) => a.localeCompare(b))

  return {
    projectRoot: absoluteProjectRoot,
    routesDir: absoluteRoutesDir,
    routesDirRelativePath,
    routes,
    middlewareFiles,
    rendererFiles,
    errorFiles,
    notFoundFiles,
  }
}
