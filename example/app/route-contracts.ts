import type { Route as UserRoute } from './routes/users/[id]/route-types/index'

export const validateUserPostHandle = (handler: UserRoute.PostHandle) => handler

export const exampleUserPostHandle = validateUserPostHandle((c) => {
  const id = c.req.param('id')
  const requestId = c.get('requestId')
  const userRole = c.get('userRole')
  return c.text(`${id}:${requestId}:${userRole}`, 201)
})
