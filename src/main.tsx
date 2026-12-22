import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { db } from './db/db'
import { seedOnFirstRun } from './db/seed'
import seed from './assets/seed.json?raw'

// Ask the browser not to evict the local database under storage pressure.
void navigator.storage?.persist?.()

void seedOnFirstRun(db, seed).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
