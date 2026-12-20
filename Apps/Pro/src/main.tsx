import { createRoot } from 'react-dom/client'
import '../../shared/web/base.css'
import './pro.css'
import { App } from './App'
document.body.className = 'fa-app'
createRoot(document.getElementById('root')!).render(<App />)
