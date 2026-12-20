import { createRoot } from 'react-dom/client'
import { App } from './App'
document.body.className = 'fa-app'
createRoot(document.getElementById('root')!).render(<App />)
