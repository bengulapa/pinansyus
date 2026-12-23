import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import './index.css'
import App from './App.tsx'
import { db } from './db/db'
import { seedOnFirstRun } from './db/seed'
import seed from './assets/seed.json?raw'
import { startTheme } from './ui/theme'

startTheme()

// Ask the browser not to evict the local database under storage pressure.
void navigator.storage?.persist?.()

void seedOnFirstRun(db, seed).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
