import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { InstallPrompt } from './components/ui/InstallPrompt'
import './index.css'

registerSW({ onNeedRefresh() {}, onOfflineReady() {} })

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <InstallPrompt />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#15191B',
            color: '#FFFFFF',
            borderRadius: '3px',
            fontSize: '16px',
          },
          success: { iconTheme: { primary: '#2BE07F', secondary: '#15191B' } },
          error: { iconTheme: { primary: '#FF4B42', secondary: '#15191B' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
