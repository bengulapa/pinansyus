import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { db } from './db/db'
import { seedIfEmpty } from './db/seed'
import seed from './assets/seed.json?raw'

void seedIfEmpty(db, seed).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
