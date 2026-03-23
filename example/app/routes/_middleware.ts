import { createFactory } from 'hono/factory'

type RootEnv = {
  Variables: {
    requestId: string
  }
}

const factory = createFactory<RootEnv>()

export default factory.createHandlers(async (c, next) => {
  c.set('requestId', crypto.randomUUID())
  await next()
})
