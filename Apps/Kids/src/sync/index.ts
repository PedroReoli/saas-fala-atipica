import AsyncStorage from '@react-native-async-storage/async-storage'
import { API_BASE_URL } from '../config/api'
import { createClient } from './client'

export { ApiError } from './client'
export type { Session, Attempt } from './client'
export const { login, logout, loadPending, enqueue, sync, history, syncProgress } = createClient(API_BASE_URL, AsyncStorage, fetch)
