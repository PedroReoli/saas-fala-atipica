import AsyncStorage from './storage'
import { API_BASE_URL } from '../config/api'
import { createClient } from './client'

export { ApiError } from './client'
export type { Session, Attempt } from './client'
export const { practice, difficulty, checkSettings, login, logout, loadPending, enqueue, sync, history, syncProgress, recommendations } = createClient(API_BASE_URL, AsyncStorage, fetch)
