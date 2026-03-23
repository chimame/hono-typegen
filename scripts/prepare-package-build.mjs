import fs from 'node:fs/promises'
import path from 'node:path'

const workspaceRoot = path.resolve(import.meta.dirname, '..')
const packageRoot = path.join(workspaceRoot, 'packages', 'hono-typegen')

const sourceReadme = path.join(workspaceRoot, 'README.md')
const targetReadme = path.join(packageRoot, 'README.md')
const distDir = path.join(packageRoot, 'dist')

const content = await fs.readFile(sourceReadme, 'utf8')

await fs.rm(distDir, { recursive: true, force: true })
await fs.writeFile(targetReadme, content)
