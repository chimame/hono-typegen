import type {} from 'hono'

type LayoutProps = {
  title?: string
}

declare module 'hono' {
  interface ContextRenderer {
    (content: string | Promise<string>, props?: LayoutProps): Response | Promise<Response>
  }
}
