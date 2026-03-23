import type { Route as IndexRoute } from './route-types/index'
import { createRoute } from 'honox/factory'

export default createRoute((c: IndexRoute.Context) => {
  console.log('requestId', c.get('requestId')) // Typed

  return c.render(
    <section>
      <h1>hono-typegen example</h1>
      <p>Open <code>/users/42</code> to see route-specific types.</p>
    </section>,
    {
      title: 'hono-typegen example',
    }
  )
})
