import { defineConfig } from 'vite'
import build from '@hono/vite-build/node'
import adapter from '@hono/vite-dev-server/node'
import honox from 'honox/vite'
import { honoxTypegen } from 'hono-typegen/honox'

export default defineConfig({
  plugins: [
    honox({
      devServer: {
        adapter,
      },
    }),
    honoxTypegen({
      projectRoot: '.',
      routesDir: 'app/routes',
      outDir: '.hono/types',
    }),
    build(),
  ],
})
