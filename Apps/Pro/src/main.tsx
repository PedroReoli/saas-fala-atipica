import { createRoot } from 'react-dom/client'
import '../../shared/web/base.css'
import '../../shared/web/workspace.css'
import { App } from './App'
document.body.className = 'fa-app'
createRoot(document.getElementById('root')!).render(<App />)
