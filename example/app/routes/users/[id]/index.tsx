import { createRoute } from 'honox/factory'
import type { Route } from './route-types/index'

const getRoute = createRoute as Route.GetCreateRoute
const postRoute = createRoute as Route.PostCreateRoute

export default getRoute((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  const _requestId = c.get('requestId')

  return c.render(
    <section>
      <h1>User {id}</h1>
      <dl>
        <dt>requestId</dt>
        <dd>{requestId}</dd>
        <dt>userRole</dt>
        <dd>{userRole}</dd>
      </dl>
      <p>Check this file for generated route type usage.</p>
      <p data-request-id={_requestId} />
    </section>,
    {
      title: `User ${id}`,
    }
  )
})

export const POST = postRoute((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.text(`${id}:${requestId}:${userRole}`, 201)
})
