import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import AuthGate from './auth/AuthGate.jsx'
import { ResumeProvider } from './context/ResumeProvider.jsx'
import SocialProvider from './social/SocialProvider.jsx'

const standalone = location.protocol === 'file:' || document.documentElement.hasAttribute('data-standalone')
const app = (
  <AuthGate>
    <SocialProvider>
      <ResumeProvider><App /></ResumeProvider>
    </SocialProvider>
  </AuthGate>
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {standalone ? <HashRouter>{app}</HashRouter> : <BrowserRouter>{app}</BrowserRouter>}
  </StrictMode>,
)
