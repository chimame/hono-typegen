#!/usr/bin/env node
import { generateHonoxTypes, watchHonoxTypes } from './honox.js'

type ParsedArgs = {
  command: string
  projectRoot: string
  routesDir: string
  outDir: string
  packageName: string
  watch: boolean
  help?: boolean
}

const parseArgs = (argv: string[]): ParsedArgs => {
  const args: ParsedArgs = {
    command: 'honox',
    projectRoot: process.cwd(),
    routesDir: 'app/routes',
    outDir: '.hono/types',
    packageName: 'hono-typegen',
    watch: false,
  }

  const items = [...argv]
  if (items[0] && !items[0].startsWith('-')) {
    args.command = items.shift() ?? args.command
  }

  while (items.length > 0) {
    const current = items.shift()
    switch (current) {
      case '--project':
      case '--project-root':
        args.projectRoot = items.shift() ?? args.projectRoot
        break
      case '--routes':
      case '--routes-dir':
        args.routesDir = items.shift() ?? args.routesDir
        break
      case '--out':
      case '--out-dir':
        args.outDir = items.shift() ?? args.outDir
        break
      case '--package':
      case '--package-name':
        args.packageName = items.shift() ?? args.packageName
        break
      case '--watch':
        args.watch = true
        break
      case '--help':
      case '-h':
        args.help = true
        break
      default:
        throw new Error(`Unknown argument: ${current}`)
    }
  }

  return args
}

const printHelp = (): void => {
  console.log(`hono-typegen

Usage:
  hono-typegen honox [--project <dir>] [--routes <dir>] [--out <dir>] [--package <name>] [--watch]

Examples:
  hono-typegen honox --project ./my-app
  hono-typegen honox --project ./my-app --routes app/routes --out .hono/types --watch
`)
}

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    printHelp()
    return
  }

  if (args.command !== 'honox') {
    throw new Error(`Unsupported command: ${args.command}`)
  }

  if (args.watch) {
    const result = await watchHonoxTypes(args)
    console.log(`[hono-typegen] watching ${result.routeCount} route(s) -> ${result.outDir}`)
    return
  }

  const result = await generateHonoxTypes(args)
  console.log(
    `[hono-typegen] generated ${result.routeCount} route type file(s) in ${result.outDir}`
  )
}

main().catch((error: unknown) => {
  console.error('[hono-typegen] failed')
  console.error(error)
  process.exitCode = 1
})
