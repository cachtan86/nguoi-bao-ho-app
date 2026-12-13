import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
// Be Vietnam Pro (OFL-1.1), brand guide 13/12: regular for body, medium for captions, bold for titles and buttons,
// extra-bold (800) for the display line; italic 800 stands in for the old signature face.
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/be-vietnam-pro/800.css'
import '@fontsource/be-vietnam-pro/800-italic.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// Service worker: push notifications while the app is closed (Web Push). No offline caching.
if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {})
