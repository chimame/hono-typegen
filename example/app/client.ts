import { hc } from 'hono/client'
import type { AppType } from '../.hono/types/app-contract'

const client = hc<AppType>('http://localhost:5173')

export const createUser = async (id: string): Promise<string> => {
  const response = await client.users[':id'].$post({
    param: {
      id,
    },
  })

  return response.text()
}
