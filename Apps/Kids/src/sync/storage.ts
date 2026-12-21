import AsyncStorage from '@react-native-async-storage/async-storage'
import { protectQueue } from './protectQueue'
import { webCipher, webQueueKey } from './webQueue'

export default protectQueue(AsyncStorage, webQueueKey, webCipher)
