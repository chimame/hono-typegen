import { createFactory } from 'hono/factory'

type UserEnv = {
  Variables: {
    userRole: 'admin' | 'member'
  }
}

const factory = createFactory<UserEnv>()

export default factory.createHandlers(async (c, next) => {
  c.set('userRole', 'admin')
  await next()
})
