import { registerRootComponent } from 'expo'

import App from './App'

if (typeof document !== 'undefined') {
  document.documentElement.lang = 'pt-BR'
  document.title = 'FalaAtípica · Tutors'
}

registerRootComponent(App)
