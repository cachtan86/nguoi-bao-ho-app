import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource/momo-trust-sans/400.css'
import '@fontsource/momo-trust-sans/500.css'
import '@fontsource/momo-trust-sans/600.css'
import '@fontsource/momo-trust-sans/700.css'
import '@fontsource/momo-trust-display/400.css'
import '@fontsource/momo-signature/400.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// Service worker: push notifications while the app is closed (Web Push). No offline caching.
if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {})
