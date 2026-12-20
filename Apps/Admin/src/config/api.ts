import { resolveEndpoints } from './endpoints'

export const { API_BASE_URL, SOCKET_URL } = resolveEndpoints(
  import.meta.env.VITE_API_BASE_URL,
  import.meta.env.DEV,
)
