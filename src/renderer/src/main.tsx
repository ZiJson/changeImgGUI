import './main.css'

const platform = window.electron?.process?.platform
if (platform) {
  document.documentElement.dataset.platform = platform
}

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import App from './App'
import { ErrorLog } from './components/ErrorLog'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
      <ErrorLog />
    </HashRouter>
  </StrictMode>
)
