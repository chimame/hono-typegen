import { jsxRenderer } from 'hono/jsx-renderer'

export default jsxRenderer(({ children, title }) => {
  return (
    <html lang='en'>
      <head>
        <meta charSet='utf-8' />
        <meta name='viewport' content='width=device-width, initial-scale=1' />
        <title>{title ?? 'hono-typegen example'}</title>
      </head>
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
})
