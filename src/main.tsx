import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import { ui } from './store'

document.documentElement.lang = ui.get().lang

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
createRoot(document.getElementById('root')!).render(<App />)
